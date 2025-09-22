import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { stats, listUsers } from '../controllers/adminController.js';

const r = Router();

r.use(authRequired, requireRole(ROLES.ADMIN));

r.get('/stats', stats);
r.get('/users', listUsers);

export default r;