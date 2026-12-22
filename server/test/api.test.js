import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import supertest from 'supertest';

process.env.JWT_SECRET = 'api-test-secret-with-at-least-32-characters-long';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/api-test';

const [{ default: app }, { default: User }, { default: Incident }] = await Promise.all([
  import('../src/app.js'), import('../src/models/User.js'), import('../src/models/Incident.js'),
]);
const api = supertest(app);
const userA = '64b000000000000000000001';
const userB = '64b000000000000000000002';
const tokenFor = (id) => jwt.sign({ sub: id }, process.env.JWT_SECRET);

beforeEach((t) => {
  t.mock.method(mongoose, 'connect', async () => mongoose);
  t.mock.method(User, 'createIndexes', async () => []);
  t.mock.method(Incident, 'createIndexes', async () => []);
});

test('root health check returns the service message and CORS allows the configured origin', async () => {
  const health = await api.get('/');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { message: 'IncidentHub API is running' });

  const preflight = await api.options('/api/auth/login')
    .set('Origin', process.env.CLIENT_URL)
    .set('Access-Control-Request-Method', 'POST');
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers['access-control-allow-origin'], process.env.CLIENT_URL);
});

test('registration hashes passwords and login returns a JWT; invalid credentials are rejected', async (t) => {
  let storedUser;
  t.mock.method(User, 'exists', async () => false);
  t.mock.method(User, 'create', async (input) => {
    storedUser = { ...input, _id: userA };
    return { ...storedUser, name: input.name, email: input.email };
  });
  t.mock.method(User, 'findOne', () => ({ select: async () => storedUser }));

  const created = await api.post('/api/auth/register').send({ name: 'Taylor Doe', email: 'TAYLOR@example.com', password: 'test-password-123' });
  assert.equal(created.status, 201);
  assert.ok(created.body.token);
  assert.notEqual(storedUser.passwordHash, 'test-password-123');
  assert.equal(await bcrypt.compare('test-password-123', storedUser.passwordHash), true);

  const loggedIn = await api.post('/api/auth/login').send({ email: 'taylor@example.com', password: 'test-password-123' });
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.body.user.id, userA);

  const badLogin = await api.post('/api/auth/login').send({ email: 'taylor@example.com', password: 'incorrect' });
  assert.equal(badLogin.status, 401);
});

test('incident CRUD is authenticated, visible and updatable by all users, and deletable only by its creator', async (t) => {
  const createdIncident = {
    _id: '64b000000000000000000010', title: 'Primary database latency', description: 'Elevated p95', severity: 'critical',
    category: 'Database', assignedTo: 'Morgan', status: 'open', createdBy: userA,
    statusHistory: [{ status: 'open', changedBy: userA, changedAt: new Date('2026-01-01T00:00:00Z') }],
    createdAt: new Date(), updatedAt: new Date(),
  };
  t.mock.method(Incident, 'create', async (input) => ({ ...createdIncident, ...input }));
  let observedListQuery;
  t.mock.method(Incident, 'find', (query) => {
    observedListQuery = query;
    const queryChain = {
      select() { return this }, populate() { return this }, sort() { return this }, skip() { return this }, limit() { return this },
      then(resolve, reject) { return Promise.resolve([createdIncident]).then(resolve, reject) },
    };
    return queryChain;
  });
  t.mock.method(Incident, 'countDocuments', async (query) => {
    if (query.severity === 'critical') return 2;
    if (query.status === 'open') return 3;
    if (query.status === 'in_progress') return 1;
    if (query.status === 'resolved') return 3;
    return Object.keys(query).length ? 1 : 7;
  });
  const mutableIncident = {
    ...createdIncident,
    statusHistory: [...createdIncident.statusHistory],
    save: async () => {},
    deleteOne: async () => {},
  };
  t.mock.method(Incident, 'findById', async () => mutableIncident);

  const unauthorized = await api.get('/api/incidents');
  assert.equal(unauthorized.status, 401);

  const created = await api.post('/api/incidents').set('Authorization', `Bearer ${tokenFor(userA)}`).send({ title: 'Primary database latency', description: 'Elevated p95', severity: 'critical', category: 'Database', assignedTo: 'Morgan' });
  assert.equal(created.status, 201);
  assert.equal(created.body.incident.category, 'Database');
  assert.equal(created.body.incident.statusHistory[0].changedBy, userA);

  const invalid = await api.post('/api/incidents').set('Authorization', `Bearer ${tokenFor(userA)}`).send({ title: 'Bad category', category: 'Other' });
  assert.equal(invalid.status, 400);

  const listed = await api.get('/api/incidents?page=1&limit=1').set('Authorization', `Bearer ${tokenFor(userB)}`);
  assert.equal(listed.status, 200);
  assert.deepEqual(observedListQuery, {});
  assert.equal(listed.body.pagination.total, 7);
  assert.equal(listed.body.counts.all, 7);
  assert.equal(listed.body.counts.critical, 2);
  assert.equal(listed.body.incidents.length, 1);

  const legacyCategory = await api.get('/api/incidents?category=Application').set('Authorization', `Bearer ${tokenFor(userB)}`);
  assert.equal(legacyCategory.status, 200);
  assert.deepEqual(observedListQuery.$or, [{ category: 'Application' }, { category: { $exists: false } }]);

  const updated = await api.patch(`/api/incidents/${createdIncident._id}`).set('Authorization', `Bearer ${tokenFor(userB)}`).send({ title: 'Latency investigation', status: 'in_progress', severity: 'high', category: 'Database', description: 'Investigating connection pool' });
  assert.equal(updated.status, 200);
  assert.equal(mutableIncident.title, 'Latency investigation');
  assert.equal(mutableIncident.statusHistory.at(-1).changedBy, userB);
  assert.ok(mutableIncident.statusHistory.at(-1).changedAt instanceof Date);

  const forbiddenDelete = await api.delete(`/api/incidents/${createdIncident._id}`).set('Authorization', `Bearer ${tokenFor(userB)}`);
  assert.equal(forbiddenDelete.status, 403);
  const ownerDelete = await api.delete(`/api/incidents/${createdIncident._id}`).set('Authorization', `Bearer ${tokenFor(userA)}`);
  assert.equal(ownerDelete.status, 204);
});
