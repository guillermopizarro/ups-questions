import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { createQuiz, addQuestion, importMoodle, listQuizzes } from '../controllers/quizController.js';

const r = Router();

r.use(authRequired, requireRole(ROLES.TEACHER, ROLES.ADMIN));

r.post('/', createQuiz);
r.get('/', listQuizzes);
r.post('/:quizId/questions', addQuestion);
r.post('/:quizId/import-moodle', importMoodle);

export default r;