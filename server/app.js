import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import quizRoutes from './routes/quizzes.js';
import sessionRoutes from './routes/sessions.js';
import adminRoutes from './routes/admin.js';
import { errorHandler } from './middleware/errorHandler.js';
import { setupRealtime } from './sockets/realtime.js';

dotenv.config();
const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: (process.env.CORS_ORIGIN||'').split(',').filter(Boolean) } });
setupRealtime(io);

// Middleware
app.use(helmet());
app.use(cors({ origin: (origin, cb)=> cb(null, true), credentials:true }));
app.use(express.json({ limit:'1mb' }));
app.use(morgan('dev'));
app.use(rateLimit({ windowMs: 60*1000, max: 100 }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 4000;
connectDB(process.env.MONGO_URI).then(()=>{
server.listen(PORT, ()=> console.log(`[HTTP] http://localhost:${PORT}`));
});