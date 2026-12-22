import { Router } from 'express';
import { createIncident, deleteIncident, listIncidents, updateIncident } from '../controllers/incidentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', listIncidents);
router.post('/', createIncident);
router.patch('/:id', updateIncident);
router.delete('/:id', deleteIncident);
export default router;
