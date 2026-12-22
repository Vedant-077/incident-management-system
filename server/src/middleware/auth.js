import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export function requireAuth(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Sign in to continue.' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof decoded.sub !== 'string' || !mongoose.isValidObjectId(decoded.sub)) return res.status(401).json({ message: 'Invalid session token.' });
    req.userId = decoded.sub;
    next();
  } catch {
    res.status(401).json({ message: 'Your session expired. Sign in again.' });
  }
}
