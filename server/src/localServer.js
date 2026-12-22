import 'dotenv/config';
import app from './app.js';
import { connectToMongoDB } from './config/db.js';

const port = Number(process.env.PORT) || 5000;

try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters');
  }
  await connectToMongoDB();
  app.listen(port, () => console.info(`Server listening on port ${port}`));
} catch (error) {
  console.error('Failed to start server:', error.message);
  process.exit(1);
}
