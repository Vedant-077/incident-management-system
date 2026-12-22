import { Router } from 'express';
import { login, register } from '../controllers/authController.js';
import { rateLimit } from 'express-rate-limit';

const router = Router();
router.post('/register', register);
router.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many login attempts. Try again in 15 minutes.' } }), login);
export default router;
