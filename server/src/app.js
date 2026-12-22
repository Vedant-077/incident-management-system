import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { connectToMongoDB } from './config/db.js';

const app = express();
const defaultClientUrl = process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173';
const allowedOrigins = new Set((process.env.CLIENT_URL || defaultClientUrl).split(',').map((origin) => origin.trim()).filter(Boolean));

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin(origin, callback) { callback(null, !origin || allowedOrigins.has(origin)); }, methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Authorization', 'Content-Type'], maxAge: 600 }));
app.use(express.json({ limit: '32kb', strict: true }));
app.get('/', (req, res) => res.json({ message: 'IncidentHub API is running' }));
app.use(async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be set to a random value of at least 32 characters');
    }
    await connectToMongoDB();
    next();
  } catch (error) {
    error.status = 503;
    next(error);
  }
});
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
