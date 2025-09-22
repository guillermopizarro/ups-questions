import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { createSession, getSessionByPin, submitAnswer, leaderboard } from '../controllers/sessionController.js';

const r = Router();

r.post('/', authRequired, requireRole(ROLES.TEACHER, ROLES.ADMIN), createSession);

r.get('/pin/:pin', getSessionByPin); // public for join
r.post('/pin/:pin/answer', submitAnswer); // student submits
r.get('/pin/:pin/leaderboard', leaderboard);

export default r;