import Incident from '../models/Incident.js';

const fields = 'title description severity category assignedTo status createdBy statusHistory createdAt updatedAt';
const severities = ['low', 'medium', 'high', 'critical'];
const statuses = ['open', 'in_progress', 'resolved'];
const categories = ['Server', 'Database', 'Network', 'Application'];
const allowedFilters = new Set(['status', 'severity', 'category', 'page', 'limit']);
const allowedCreate = new Set(['title', 'description', 'severity', 'category', 'assignedTo']);
const allowedUpdate = new Set([...allowedCreate, 'status']);
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const unknownFields = (obj, allowed) => Object.keys(obj).filter((key) => !allowed.has(key));
const cleanString = (value) => typeof value === 'string' ? value.trim() : null;
const validId = (value) => /^[a-f\d]{24}$/i.test(value);

function normalizeIncidentInput(input, { partial = false } = {}) {
  if (!isPlainObject(input)) return { error: 'Request body must be a JSON object.' };
  const unknown = unknownFields(input, partial ? allowedUpdate : allowedCreate);
  if (unknown.length) return { error: `Unknown field: ${unknown[0]}.` };
  const result = {};
  if (!partial || Object.hasOwn(input, 'title')) {
    const title = cleanString(input.title);
    if (!title || title.length > 140) return { error: 'Title is required and must be at most 140 characters.' };
    result.title = title;
  }
  if (Object.hasOwn(input, 'description')) {
    if (typeof input.description !== 'string' || input.description.length > 3000) return { error: 'Description must be text up to 3000 characters.' };
    result.description = input.description.trim();
  } else if (!partial) result.description = '';
  if (Object.hasOwn(input, 'severity') || !partial) {
    const severity = input.severity ?? 'medium';
    if (!severities.includes(severity)) return { error: 'Severity must be low, medium, high, or critical.' };
    result.severity = severity;
  }
  if (Object.hasOwn(input, 'category') || !partial) {
    const category = input.category ?? 'Application';
    if (!categories.includes(category)) return { error: 'Category must be Server, Database, Network, or Application.' };
    result.category = category;
  }
  if (Object.hasOwn(input, 'assignedTo')) {
    if (typeof input.assignedTo !== 'string' || input.assignedTo.trim().length > 80) return { error: 'Assigned to must be text up to 80 characters.' };
    result.assignedTo = input.assignedTo.trim();
  } else if (!partial) result.assignedTo = '';
  if (Object.hasOwn(input, 'status')) {
    if (!statuses.includes(input.status)) return { error: 'Status must be open, in progress, or resolved.' };
    result.status = input.status;
  }
  return { value: result };
}

export async function listIncidents(req, res, next) {
  try {
    if (unknownFields(req.query, allowedFilters).length) return res.status(400).json({ message: 'Unsupported incident filter.' });
    const { status, severity, category } = req.query;
    if (status && !statuses.includes(status)) return res.status(400).json({ message: 'Invalid status filter.' });
    if (severity && !severities.includes(severity)) return res.status(400).json({ message: 'Invalid severity filter.' });
    if (category && !categories.includes(category)) return res.status(400).json({ message: 'Invalid category filter.' });
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) return res.status(400).json({ message: 'Page must be positive and limit must be between 1 and 100.' });

    const query = {};
    if (status) query.status = status;
    if (severity) query.severity = severity;
    if (category === 'Application') query.$or = [{ category: 'Application' }, { category: { $exists: false } }];
    else if (category) query.category = category;
    const [incidents, total, all, open, inProgress, resolved, critical] = await Promise.all([
      Incident.find(query).select(fields).populate('statusHistory.changedBy', 'name email').sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit),
      Incident.countDocuments(query), Incident.countDocuments({}), Incident.countDocuments({ status: 'open' }),
      Incident.countDocuments({ status: 'in_progress' }), Incident.countDocuments({ status: 'resolved' }),
      Incident.countDocuments({ severity: 'critical' }),
    ]);
    res.json({ incidents, pagination: { page, limit, total, pages: Math.ceil(total / limit) }, counts: { all, open, in_progress: inProgress, resolved, critical } });
  } catch (error) { next(error); }
}

export async function createIncident(req, res, next) {
  try {
    const parsed = normalizeIncidentInput(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const incident = await Incident.create({ ...parsed.value, createdBy: req.userId, statusHistory: [{ status: 'open', changedBy: req.userId }] });
    res.status(201).json({ incident });
  } catch (error) { next(error); }
}

export async function updateIncident(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid incident id.' });
    const parsed = normalizeIncidentInput(req.body, { partial: true });
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    if (!Object.keys(parsed.value).length) return res.status(400).json({ message: 'Provide at least one incident field to update.' });
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found.' });
    if (parsed.value.status && parsed.value.status !== incident.status) {
      incident.statusHistory.push({ status: parsed.value.status, changedBy: req.userId, changedAt: new Date() });
    }
    Object.assign(incident, parsed.value);
    await incident.save();
    res.json({ incident });
  } catch (error) { next(error); }
}

export async function deleteIncident(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid incident id.' });
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found.' });
    if (String(incident.createdBy) !== String(req.userId)) return res.status(403).json({ message: 'Only the incident creator can delete it.' });
    await incident.deleteOne();
    res.status(204).end();
  } catch (error) { next(error); }
}
