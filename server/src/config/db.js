import mongoose from 'mongoose';
import User from '../models/User.js';
import Incident from '../models/Incident.js';

let connectionPromise;

mongoose.connection.on('disconnected', () => {
  connectionPromise = undefined;
});

export async function connectToMongoDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(uri)
      .then(async () => {
        await Promise.all([User.createIndexes(), Incident.createIndexes()]);
        console.info('Connected to MongoDB');
        return mongoose.connection;
      })
      .catch((error) => {
        connectionPromise = undefined;
        if (error.code === 18 || /authentication failed|bad auth/i.test(error.message)) {
          throw new Error('MongoDB rejected the login. Check the database user and password in MONGODB_URI; URL-encode special characters in the password.');
        }
        throw error;
      });
  }

  try {
    return await connectionPromise;
  } catch (error) {
    if (mongoose.connection.readyState !== 1) {
      connectionPromise = undefined;
    }
    throw error;
  }
}

export async function disconnectFromMongoDB() {
  await mongoose.disconnect();
}
