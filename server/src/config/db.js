import mongoose from 'mongoose';
import User from '../models/User.js';
import Incident from '../models/Incident.js';

export async function connectToMongoDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  try {
    await mongoose.connect(uri);
  } catch (error) {
    if (error.code === 18 || /authentication failed|bad auth/i.test(error.message)) {
      throw new Error('MongoDB rejected the login. Check the database user and password in MONGODB_URI; URL-encode special characters in the password.');
    }
    throw error;
  }
  await Promise.all([User.createIndexes(), Incident.createIndexes()]);
  console.info('Connected to MongoDB');
  return mongoose.connection;
}

export async function disconnectFromMongoDB() {
  await mongoose.disconnect();
}
