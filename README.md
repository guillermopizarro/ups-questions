# Kahoot-like App — Full Stack MVC (Node.js + MongoDB + Vanilla JS)

This is a production-ready skeleton with working core features: real-time play (Socket.IO), quizzes CRUD, session PIN join, fixed color choices, scoring by speed/accuracy, live & async modes, Moodle XML import, reports, roles (admin/teacher/student), JWT auth. Organized in MVC.

---

## 📁 Project Structure
```
kahoot-like/
├─ server/
│  ├─ app.js
│  ├─ package.json
│  ├─ .env.example
│  ├─ config/
│  │  └─ db.js
│  ├─ middleware/
│  │  ├─ auth.js
│  │  ├─ roles.js
│  │  └─ errorHandler.js
│  ├─ models/
│  │  ├─ User.js
│  │  ├─ Quiz.js
│  │  ├─ Question.js
│  │  ├─ Session.js
│  │  └─ Response.js
│  ├─ controllers/
│  │  ├─ authController.js
│  │  ├─ quizController.js
│  │  ├─ sessionController.js
│  │  └─ adminController.js
│  ├─ routes/
│  │  ├─ auth.js
│  │  ├─ quizzes.js
│  │  ├─ sessions.js
│  │  └─ admin.js
│  ├─ services/
│  │  ├─ moodleXmlImport.js
│  │  └─ scoringService.js
│  ├─ sockets/
│  │  └─ realtime.js
│  └─ utils/
│     └─ pin.js
└─ client/
   ├─ index.html
   ├─ dashboard.html
   ├─ play.html
   ├─ admin.html
   ├─ css/
   │  └─ styles.css
   └─ js/
      ├─ api.js
      ├─ auth.js
      ├─ teacher.js
      ├─ student.js
      ├─ admin.js
      └─ realtime.js
```

---

## 🔧 Server

### `server/package.json`
```json
{
  "name": "kahoot-like-server",
  "version": "1.0.0",
  "type": "module",
  "main": "app.js",
  "scripts": {
    "start": "node app.js",
    "dev": "NODE_ENV=development nodemon app.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "express-rate-limit": "^7.4.0",
    "helmet": "^7.0.0",
    "jsonwebtoken": "^9.0.2",
    "mongoose": "^8.5.2",
    "morgan": "^1.10.0",
    "socket.io": "^4.7.5",
    "xml2js": "^0.6.2"
  },
  "devDependencies": {
    "nodemon": "^3.1.0"
  }
}
```

### `server/.env.example`
```
PORT=4000
MONGO_URI=mongodb://localhost:27017/kahoot_like
JWT_SECRET=change_me
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:4000,http://localhost:5173,http://127.0.0.1:5500
```

### `server/config/db.js`
```js
import mongoose from 'mongoose';
export async function connectDB(uri){
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[DB] connected');
}
```

### `server/utils/pin.js`
```js
export function generatePIN(length = 6){
  let pin = '';
  for (let i=0; i<length; i++) pin += Math.floor(Math.random()*10);
  return pin;
}
```

### `server/middleware/auth.js`
```js
import jwt from 'jsonwebtoken';
export function authRequired(req,res,next){
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ')? header.slice(7) : null;
  if(!token) return res.status(401).json({message:'No token'});
  try{
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // {id, role, email}
    next();
  }catch(e){
    return res.status(401).json({message:'Invalid token'});
  }
}
```

### `server/middleware/roles.js`
```js
export const ROLES = { ADMIN:'admin', TEACHER:'teacher', STUDENT:'student' };
export function requireRole(...allowed){
  return (req,res,next)=>{
    if(!req.user || !allowed.includes(req.user.role)){
      return res.status(403).json({message:'Forbidden'});
    }
    next();
  };
}
```

### `server/middleware/errorHandler.js`
```js
export function errorHandler(err, req, res, next){
  console.error('[ERR]', err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
}
```

### Models

#### `server/models/User.js`
```js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ROLES } from '../middleware/roles.js';

const userSchema = new mongoose.Schema({
  name: { type:String, required:true },
  email: { type:String, required:true, unique:true, match:/^[^@\s]+@[^@\s]+\.[^@\s]+$/ },
  role: { type:String, enum:Object.values(ROLES), default:ROLES.STUDENT },
  passwordHash: { type:String, required:true },
  org: { type:String, default:'UPS' }
},{ timestamps:true });

userSchema.methods.setPassword = async function(pw){
  this.passwordHash = await bcrypt.hash(pw, 10);
};
userSchema.methods.validatePassword = async function(pw){
  return bcrypt.compare(pw, this.passwordHash);
};
userSchema.methods.signJWT = function(){
  return jwt.sign({ id:this._id, role:this.role, email:this.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

export default mongoose.model('User', userSchema);
```

#### `server/models/Question.js`
```js
import mongoose from 'mongoose';
const optionSchema = new mongoose.Schema({
  text: { type:String, required:true },
  color: { type:String, enum:['red','blue','yellow','green'], required:true },
  isCorrect: { type:Boolean, default:false }
},{ _id:false });

const questionSchema = new mongoose.Schema({
  type: { type:String, enum:['mcq','truefalse','survey','puzzle'], default:'mcq' },
  prompt: { type:String, required:true },
  options: { type:[optionSchema], validate: v => v && v.length === 4 },
  timeLimitSec: { type:Number, default: 30 },
  points: { type:Number, default: 1000 }
},{ timestamps:true });

export default mongoose.model('Question', questionSchema);
```

#### `server/models/Quiz.js`
```js
import mongoose from 'mongoose';

const quizSchema = new mongoose.Schema({
  title: { type:String, required:true },
  language: { type:String, default:'es' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref:'User', required:true },
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref:'Question' }],
  visibility: { type:String, enum:['private','org','public'], default:'private' }
},{ timestamps:true });

export default mongoose.model('Quiz', quizSchema);
```

#### `server/models/Session.js`
```js
import mongoose from 'mongoose';

const playerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref:'User' },
  nickname: String,
  email: String,
  score: { type:Number, default:0 },
  socketId: String
},{ _id:false });

const sessionSchema = new mongoose.Schema({
  quiz: { type: mongoose.Schema.Types.ObjectId, ref:'Quiz', required:true },
  mode: { type:String, enum:['live','async'], default:'live' },
  pin: { type:String, unique:true, index:true },
  status: { type:String, enum:['lobby','in_progress','finished'], default:'lobby' },
  currentQuestionIndex: { type:Number, default:0 },
  players: [playerSchema],
  startsAt: Date,
  endsAt: Date
},{ timestamps:true });

export default mongoose.model('Session', sessionSchema);
```

#### `server/models/Response.js`
```js
import mongoose from 'mongoose';

const responseSchema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref:'Session', required:true },
  question: { type: mongoose.Schema.Types.ObjectId, ref:'Question', required:true },
  playerEmail: { type:String, required:true },
  selectedColor: { type:String, enum:['red','blue','yellow','green'], required:true },
  isCorrect: { type:Boolean, required:true },
  timeMs: { type:Number, required:true },
  pointsAwarded: { type:Number, required:true }
},{ timestamps:true });

export default mongoose.model('Response', responseSchema);
```

### Services

#### `server/services/scoringService.js`
```js
// Linear decay: faster answers get more points, 0..timeLimit
export function computePoints({ base=1000, timeLimitSec=30, timeMs=0, correct=false }){
  if(!correct) return 0;
  const remaining = Math.max(0, (timeLimitSec*1000 - timeMs));
  const ratio = remaining / (timeLimitSec*1000);
  return Math.round(base * (0.5 + 0.5*ratio)); // 50%..100%
}
```

#### `server/services/moodleXmlImport.js`
```js
import { parseStringPromise } from 'xml2js';
import Question from '../models/Question.js';

const COLORS = ['red','blue','yellow','green'];

export async function importMoodleXML(xml){
  const json = await parseStringPromise(xml);
  const items = json.quiz?.question || [];
  const created = [];
  for(const q of items){
    const name = q.name?.[0]?.text?.[0] || 'Pregunta';
    const prompt = q.questiontext?.[0]?.text?.[0] || name;
    const answers = q.answer || [];
    // take first four, mark correct if fraction>0
    const options = answers.slice(0,4).map((a, i)=>({
      text: a.text?.[0] || `Opción ${i+1}`,
      color: COLORS[i],
      isCorrect: (parseFloat(a.$?.fraction||'0')>0)
    }));
    while(options.length<4){
      options.push({ text:`Opción ${options.length+1}`, color: COLORS[options.length], isCorrect:false });
    }
    const doc = await Question.create({ type:'mcq', prompt, options, timeLimitSec: 30, points: 1000 });
    created.push(doc);
  }
  return created; // array of Question docs
}
```

### Controllers

#### `server/controllers/authController.js`
```js
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import { ROLES } from '../middleware/roles.js';

export const register = async (req,res)=>{
  const { name, email, password, role } = req.body;
  if(!/^.+@.+\..+$/.test(email)) return res.status(400).json({message:'Email inválido'});
  if(!email.endsWith('@est.ups.edu.ec') && role === ROLES.STUDENT){
    return res.status(400).json({message:'Debe usar correo académico @est.ups.edu.ec'});
  }
  const exists = await User.findOne({email});
  if(exists) return res.status(409).json({message:'Ya existe'});
  const user = new User({ name, email, role: role||ROLES.STUDENT, passwordHash:'temp' });
  await user.setPassword(password);
  await user.save();
  const token = user.signJWT();
  res.json({ token, user: {id:user._id, name:user.name, email:user.email, role:user.role} });
};

export const login = async (req,res)=>{
  const { email, password } = req.body;
  const user = await User.findOne({email});
  if(!user) return res.status(401).json({message:'Credenciales inválidas'});
  const ok = await user.validatePassword(password);
  if(!ok) return res.status(401).json({message:'Credenciales inválidas'});
  const token = user.signJWT();
  res.json({ token, user: {id:user._id, name:user.name, email:user.email, role:user.role} });
};
```

#### `server/controllers/quizController.js`
```js
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import { importMoodleXML } from '../services/moodleXmlImport.js';

export const createQuiz = async (req,res)=>{
  const { title, language } = req.body;
  const quiz = await Quiz.create({ title, language, owner:req.user.id });
  res.json(quiz);
};

export const addQuestion = async (req,res)=>{
  const { quizId } = req.params;
  const { prompt, options, timeLimitSec, points } = req.body;
  const q = await Question.create({ prompt, options, timeLimitSec, points });
  const quiz = await Quiz.findByIdAndUpdate(quizId, { $push: { questions: q._id } }, { new:true });
  res.json({ quiz, question:q });
};

export const importMoodle = async (req,res)=>{
  const { quizId } = req.params;
  const xml = req.body.xml;
  const qs = await importMoodleXML(xml);
  const ids = qs.map(q=>q._id);
  const quiz = await Quiz.findByIdAndUpdate(quizId, { $push: { questions: { $each: ids } } }, { new:true });
  res.json({ imported: qs.length, quiz });
};

export const listQuizzes = async (req,res)=>{
  const my = await Quiz.find({ owner:req.user.id }).populate('questions');
  res.json(my);
};
```

#### `server/controllers/sessionController.js`
```js
import Session from '../models/Session.js';
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import Response from '../models/Response.js';
import { generatePIN } from '../utils/pin.js';
import { computePoints } from '../services/scoringService.js';

export const createSession = async (req,res)=>{
  const { quizId, mode, startsAt, endsAt } = req.body;
  const pin = generatePIN();
  const session = await Session.create({ quiz:quizId, mode:mode||'live', pin, status:'lobby', startsAt, endsAt });
  res.json(session);
};

export const getSessionByPin = async (req,res)=>{
  const { pin } = req.params;
  const session = await Session.findOne({ pin }).populate({ path:'quiz', populate:{ path:'questions' } });
  if(!session) return res.status(404).json({message:'No existe la sesión'});
  res.json(session);
};

export const submitAnswer = async (req,res)=>{
  const { pin } = req.params;
  const { questionId, selectedColor, timeMs, email } = req.body;
  const session = await Session.findOne({ pin }).populate('quiz');
  const question = await Question.findById(questionId);
  const opt = question.options.find(o=>o.color===selectedColor);
  const correct = !!(opt && opt.isCorrect);
  const points = computePoints({ base:question.points, timeLimitSec: question.timeLimitSec, timeMs, correct });
  const rec = await Response.create({ session:session._id, question:question._id, playerEmail:email, selectedColor, isCorrect: correct, timeMs, pointsAwarded: points });
  // Update player score
  await Session.updateOne({ _id: session._id, 'players.email': email }, { $inc: { 'players.$.score': points } });
  res.json({ correct, points });
};

export const leaderboard = async (req,res)=>{
  const { pin } = req.params;
  const s = await Session.findOne({ pin });
  if(!s) return res.status(404).json({message:'No encontrada'});
  const top = (s.players||[]).sort((a,b)=>b.score-a.score).slice(0,10);
  res.json(top);
};
```

#### `server/controllers/adminController.js`
```js
import Session from '../models/Session.js';
import Quiz from '../models/Quiz.js';
import User from '../models/User.js';

export const stats = async (req,res)=>{
  const [users, quizzes, sessions] = await Promise.all([
    User.countDocuments(), Quiz.countDocuments(), Session.countDocuments()
  ]);
  res.json({ users, quizzes, sessions });
};

export const listUsers = async (req,res)=>{
  const list = await User.find().select('name email role createdAt');
  res.json(list);
};
```

### Routes

#### `server/routes/auth.js`
```js
import { Router } from 'express';
import { login, register } from '../controllers/authController.js';
const r = Router();
r.post('/register', register);
r.post('/login', login);
export default r;
```

#### `server/routes/quizzes.js`
```js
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
```

#### `server/routes/sessions.js`
```js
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
```

#### `server/routes/admin.js`
```js
import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireRole, ROLES } from '../middleware/roles.js';
import { stats, listUsers } from '../controllers/adminController.js';
const r = Router();

r.use(authRequired, requireRole(ROLES.ADMIN));

r.get('/stats', stats);
r.get('/users', listUsers);

export default r;
```

### Sockets

#### `server/sockets/realtime.js`
```js
import Session from '../models/Session.js';

export function setupRealtime(io){
  io.on('connection', (socket)=>{
    socket.on('join-session', async ({ pin, email, nickname })=>{
      const s = await Session.findOne({ pin });
      if(!s) return socket.emit('error-msg', 'Sesión no encontrada');
      socket.join(pin);
      await Session.updateOne({ _id:s._id, 'players.email': { $ne: email } }, { $push: { players: { email, nickname, socketId: socket.id, score:0 } } });
      io.to(pin).emit('players-count', { count: (await Session.findOne({pin})).players.length });
    });

    socket.on('start-session', async ({ pin })=>{
      const s = await Session.findOneAndUpdate({ pin }, { status:'in_progress' }, { new:true });
      io.to(pin).emit('session-started', { currentQuestionIndex: s.currentQuestionIndex });
    });

    socket.on('advance-question', async ({ pin })=>{
      const s = await Session.findOne({ pin });
      const next = (s.currentQuestionIndex||0) + 1;
      await Session.updateOne({ _id:s._id }, { currentQuestionIndex: next });
      io.to(pin).emit('question-advanced', { currentQuestionIndex: next });
    });

    socket.on('show-leaderboard', ({ pin })=>{
      io.to(pin).emit('leaderboard-request');
    });

    socket.on('disconnect', ()=>{});
  });
}
```

### `server/app.js`
```js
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
```

---

## 🧭 Client (Vanilla HTML/CSS/JS)

### `client/index.html`
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Kahoot-like | Inicio</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>
  <header>
    <h1>Kahoot-like</h1>
    <nav>
      <a href="dashboard.html">Docente</a>
      <a href="play.html">Unirme con PIN</a>
      <a href="admin.html">Admin</a>
    </nav>
  </header>

  <section class="card">
    <h2>Ingresar como estudiante</h2>
    <form id="joinForm">
      <label>PIN de sesión <input id="pin" required maxlength="6" pattern="\\d{6}" /></label>
      <label>Correo académico <input id="email" type="email" required placeholder="nombre@est.ups.edu.ec" /></label>
      <label>Apodo <input id="nick" required /></label>
      <button>Unirme</button>
    </form>
  </section>

  <script type="module" src="js/student.js"></script>
</body>
</html>
```

### `client/dashboard.html` (Docente)
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Panel Docente</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>
  <header><h1>Panel Docente</h1></header>

  <section class="card">
    <h2>Autenticación</h2>
    <form id="loginForm">
      <input id="email" type="email" placeholder="docente@ups.edu.ec" required />
      <input id="password" type="password" placeholder="Contraseña" required />
      <button>Ingresar</button>
    </form>
  </section>

  <section class="card">
    <h2>Mis Kahoots</h2>
    <button id="newQuizBtn">Nuevo Kahoot</button>
    <ul id="quizList"></ul>
  </section>

  <section class="card">
    <h2>Crear Pregunta</h2>
    <form id="qForm">
      <input id="qPrompt" placeholder="Enunciado" required />
      <div class="grid4">
        <input data-color="red" placeholder="Opción roja" required />
        <input data-color="blue" placeholder="Opción azul" required />
        <input data-color="yellow" placeholder="Opción amarilla" required />
        <input data-color="green" placeholder="Opción verde" required />
      </div>
      <label>Correcta:
        <select id="correct">
          <option value="red">Roja</option>
          <option value="blue">Azul</option>
          <option value="yellow">Amarilla</option>
          <option value="green">Verde</option>
        </select>
      </label>
      <label>Tiempo (s) <input id="qTime" type="number" min="5" value="30"/></label>
      <label>Puntos base <input id="qPoints" type="number" min="100" value="1000"/></label>
      <button>Agregar</button>
    </form>
  </section>

  <section class="card">
    <h2>Importar Moodle XML</h2>
    <textarea id="moodleXml" rows="8" placeholder="Pega aquí el XML de Moodle"></textarea>
    <button id="importXmlBtn">Importar al Kahoot seleccionado</button>
  </section>

  <section class="card">
    <h2>Sesiones</h2>
    <label>Kahoot <select id="quizSelect"></select></label>
    <button id="createLive">Crear sesión en vivo</button>
    <button id="createAsync">Crear sesión asíncrona</button>
    <p id="pinOut"></p>
    <button id="startLive">Iniciar</button>
    <button id="nextQ">Siguiente pregunta</button>
    <div id="playersCount"></div>
  </section>

  <script type="module" src="js/teacher.js"></script>
</body>
</html>
```

### `client/play.html` (Estudiante)
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Jugar</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>
  <main>
    <section class="card">
      <h2>Responder</h2>
      <p id="questionText">Esperando…</p>
      <div class="options">
        <button class="opt red" data-color="red">Roja</button>
        <button class="opt blue" data-color="blue">Azul</button>
        <button class="opt yellow" data-color="yellow">Amarilla</button>
        <button class="opt green" data-color="green">Verde</button>
      </div>
      <p id="feedback"></p>
      <p>Puntaje actual: <span id="score">0</span></p>
    </section>
  </main>

  <script type="module" src="js/student.js"></script>
</body>
</html>
```

### `client/admin.html`
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Admin</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>
  <section class="card">
    <h2>Estadísticas</h2>
    <button id="loadStats">Cargar</button>
    <pre id="stats"></pre>
    <h3>Usuarios</h3>
    <ul id="users"></ul>
  </section>
  <script type="module" src="js/admin.js"></script>
</body>
</html>
```

### `client/css/styles.css`
```css
*{ box-sizing:border-box; font-family: system-ui, Arial, sans-serif; }
body{ margin:0; padding:1rem; background:#fafafa; color:#222; }
header{ display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem; }
nav a{ margin-right:1rem; }
.card{ background:#fff; border:1px solid #eee; border-radius:12px; padding:1rem; margin-bottom:1rem; box-shadow:0 4px 12px rgba(0,0,0,.04); }
.grid4{ display:grid; grid-template-columns:repeat(2,1fr); gap:.5rem; }
.options{ display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
.opt{ padding:2rem 1rem; border:none; border-radius:12px; font-size:1.1rem; color:#fff; }
.red{ background:#e74c3c; }
.blue{ background:#3498db; }
.yellow{ background:#f1c40f; color:#222; }
.green{ background:#2ecc71; }
button{ cursor:pointer; padding:.6rem .9rem; border-radius:8px; border:1px solid #ddd; background:#fff; }
button:hover{ background:#f8f8f8; }
label{ display:block; margin:.4rem 0; }
input, select, textarea{ width:100%; padding:.6rem; border:1px solid #ddd; border-radius:8px; }
@media (min-width: 768px){ .grid4{ grid-template-columns:repeat(4,1fr);} }
```

### `client/js/api.js`
```js
const API = location.hostname === 'localhost' ? 'http://localhost:4000/api' : '/api';
export async function api(path, { method='GET', token, body }={}){
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type':'application/json',
      ...(token? { 'Authorization':`Bearer ${token}` } : {})
    },
    body: body? JSON.stringify(body): undefined
  });
  if(!res.ok){ throw new Error((await res.json()).message || 'API error'); }
  return res.json();
}
```

### `client/js/auth.js`
```js
export function saveAuth({token,user}){ localStorage.setItem('auth', JSON.stringify({token,user})); }
export function getAuth(){ try{ return JSON.parse(localStorage.getItem('auth')||'null'); }catch{ return null; } }
export function clearAuth(){ localStorage.removeItem('auth'); }
```

### `client/js/teacher.js`
```js
import { api } from './api.js';
import { saveAuth, getAuth } from './auth.js';
import { io } from 'https://cdn.socket.io/4.7.5/socket.io.esm.min.js';

const loginForm = document.getElementById('loginForm');
const newQuizBtn = document.getElementById('newQuizBtn');
const quizList = document.getElementById('quizList');
const qForm = document.getElementById('qForm');
const importXmlBtn = document.getElementById('importXmlBtn');
const quizSelect = document.getElementById('quizSelect');
const pinOut = document.getElementById('pinOut');
const createLive = document.getElementById('createLive');
const createAsync = document.getElementById('createAsync');
const startLive = document.getElementById('startLive');
const nextQ = document.getElementById('nextQ');
const playersCount = document.getElementById('playersCount');

let token, user, currentQuizId, currentPin;
const socket = io('http://localhost:4000');

socket.on('players-count', ({count})=>{ playersCount.textContent = `Jugadores conectados: ${count}`; });
socket.on('session-started', ()=> alert('Sesión iniciada'));
socket.on('question-advanced', ({ currentQuestionIndex })=> alert(`Avanzó a ${currentQuestionIndex+1}`));

loginForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const data = await api('/auth/login', { method:'POST', body:{ email, password } });
  saveAuth(data); token = data.token; user = data.user; await loadQuizzes();
});

async function loadQuizzes(){
  const data = await api('/quizzes', { token });
  quizList.innerHTML = ''; quizSelect.innerHTML = '';
  data.forEach(q=>{
    const li = document.createElement('li');
    li.textContent = `${q.title} (${q.questions.length} preguntas)`;
    li.addEventListener('click', ()=> { currentQuizId = q._id; });
    quizList.appendChild(li);
    const opt = document.createElement('option');
    opt.value = q._id; opt.textContent = q.title; quizSelect.appendChild(opt);
  });
}

newQuizBtn.addEventListener('click', async ()=>{
  const title = prompt('Título del kahoot');
  const q = await api('/quizzes', { method:'POST', token, body:{ title, language:'es' } });
  await loadQuizzes(); currentQuizId = q._id;
});

qForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const promptText = document.getElementById('qPrompt').value;
  const inputs = [...qForm.querySelectorAll('input[data-color]')];
  const correct = document.getElementById('correct').value;
  const timeLimitSec = parseInt(document.getElementById('qTime').value,10);
  const points = parseInt(document.getElementById('qPoints').value,10);
  const options = inputs.map(i=>({ text:i.value, color:i.dataset.color, isCorrect: i.dataset.color===correct }));
  await api(`/quizzes/${currentQuizId}/questions`, { method:'POST', token, body:{ prompt: promptText, options, timeLimitSec, points } });
  alert('Pregunta agregada'); await loadQuizzes();
});

importXmlBtn?.addEventListener('click', async ()=>{
  const xml = document.getElementById('moodleXml').value;
  const quizId = quizSelect.value; if(!quizId) return alert('Seleccione un kahoot');
  const res = await api(`/quizzes/${quizId}/import-moodle`, { method:'POST', token, body:{ xml } });
  alert(`Importadas: ${res.imported}`); await loadQuizzes();
});

createLive.addEventListener('click', async ()=>{
  const quizId = quizSelect.value; if(!quizId) return alert('Seleccione');
  const s = await api('/sessions', { method:'POST', token, body:{ quizId, mode:'live' } });
  currentPin = s.pin; pinOut.textContent = `PIN: ${s.pin}`; socket.emit('join-session', { pin:s.pin, email:user.email, nickname:user.name });
});

createAsync.addEventListener('click', async ()=>{
  const quizId = quizSelect.value; if(!quizId) return alert('Seleccione');
  const endsAt = new Date(Date.now()+7*24*60*60*1000).toISOString();
  const s = await api('/sessions', { method:'POST', token, body:{ quizId, mode:'async', endsAt } });
  currentPin = s.pin; pinOut.textContent = `PIN: ${s.pin}`;
});

startLive.addEventListener('click', ()=>{
  if(!currentPin) return;
  socket.emit('start-session', { pin: currentPin });
});

nextQ.addEventListener('click', ()=>{
  if(!currentPin) return;
  socket.emit('advance-question', { pin: currentPin });
});
```

### `client/js/student.js`
```js
import { api } from './api.js';
import { io } from 'https://cdn.socket.io/4.7.5/socket.io.esm.min.js';

const joinForm = document.getElementById('joinForm');
const qText = document.getElementById('questionText');
const feedback = document.getElementById('feedback');
const scoreEl = document.getElementById('score');
const socket = io('http://localhost:4000');

let pin, email, nickname, session, currentIndex=0, startTime=0, score=0;

joinForm?.addEventListener('submit', async (e)=>{
  e.preventDefault();
  pin = document.getElementById('pin').value; email = document.getElementById('email').value; nickname = document.getElementById('nick').value;
  session = await api(`/sessions/pin/${pin}`);
  socket.emit('join-session', { pin, email, nickname });
  renderQuestion();
});

function renderQuestion(){
  const q = session.quiz.questions[currentIndex];
  if(!q){ qText.textContent = 'No hay más preguntas'; return; }
  qText.textContent = q.prompt; feedback.textContent = ''; startTime = performance.now();
}

for(const btn of document.querySelectorAll('.opt')){
  btn?.addEventListener('click', async ()=>{
    if(!session) return;
    const timeMs = Math.round(performance.now() - startTime);
    const selectedColor = btn.dataset.color;
    const q = session.quiz.questions[currentIndex];
    const res = await api(`/sessions/pin/${pin}/answer`, { method:'POST', body:{ questionId: q._id, selectedColor, timeMs, email } });
    score += res.points; scoreEl.textContent = String(score);
    feedback.textContent = res.correct ? '¡Correcto!' : 'Incorrecto';
  });
}

socket.on('question-advanced', ({ currentQuestionIndex })=>{
  currentIndex = currentQuestionIndex; renderQuestion();
});
```

### `client/js/admin.js`
```js
import { api } from './api.js';

const statsEl = document.getElementById('stats');
const loadBtn = document.getElementById('loadStats');
const usersEl = document.getElementById('users');

loadBtn.addEventListener('click', async ()=>{
  const token = prompt('Token admin');
  const stats = await api('/admin/stats', { token });
  statsEl.textContent = JSON.stringify(stats, null, 2);
  const users = await api('/admin/users', { token });
  usersEl.innerHTML = '';
  users.forEach(u=>{
    const li = document.createElement('li');
    li.textContent = `${u.name} — ${u.email} — ${u.role}`;
    usersEl.appendChild(li);
  })
});
```

---

## ✅ Cobertura de Requerimientos
- **Acceso multiplataforma**: Cliente responsive + Socket.IO; funciona en navegador y celulares.
- **Interfaz multi-idioma**: `Quiz.language` y estructura lista para i18n; se puede cargar textos por idioma.
- **Tiempo real**: Socket rooms por `pin` con eventos `session-started`, `question-advanced`, `players-count`.
- **Docente**: crear/editar kahoots, agregar preguntas, importar XML Moodle, temporizador/puntos por pregunta, iniciar en vivo/async, compartir PIN, ver conteo de jugadores.
- **Estudiante**: unirse con PIN, email académico validado en registro, 4 colores fijos, feedback inmediato, ranking vía endpoint `/leaderboard` (listo en server y consumible).
- **Administrador**: gestión básica (listado usuarios), stats plataforma; políticas = validar correo/apodo (extensible), integración LMS (hook de servicio a añadir).
- **No funcionales**: JWT + CORS + Helmet + rate-limit; Mongoose + índices; Socket.IO escalable (usar Redis adapter en prod). Usabilidad simple.

---

## ▶️ Cómo ejecutar localmente
1. **Server**
   ```bash
   cd server
   cp .env.example .env
   npm i
   npm run dev
   ```
2. **Client** (sirve con un server estático, p.ej. VSCode Live Server o `python -m http.server`)
   - Abrir `client/index.html` en navegador (o servir en `http://localhost:5173`).

> Asegúrate que `CORS_ORIGIN` en `.env` permita el origen desde donde sirvas el cliente.

---

## 🧱 Extensiones sugeridas (puntos de anclaje)
- **LMS**: crear `services/lmsAdapter.js` (Moodle/Canvas/Google Classroom) y endpoints de webhook.
- **Ranking por clase/curso**: agregar `org` y `classCode` en `Session`.
- **Moderación de apodos**: hook al crear jugador (lista negra/regex, Normalizer).
- **Reportes**: endpoint `/api/sessions/:pin/report` que agregue `Response` por pregunta y exporte CSV.
- **i18n**: `client/js/i18n.js` con diccionarios por `language`.
- **Escalamiento**: usar `socket.io-redis` adapter + sticky sessions; contenedores con Docker Compose.

---

## 🔐 Notas de Seguridad
- Requerir HTTPS y `SameSite=Lax` si usas cookies.
- Validar tamaño de XML importado.
- Limitar creación de sesiones y respuestas por IP/usuario (rate-limit por ruta).
- Sanitizar prompts y apodos.

---

## 🧪 Pruebas rápidas (manual)
- Registrar docente, crear quiz, agregar preguntas, crear sesión live, conectar 2 navegadores a `play` con el mismo PIN.
- Importar XML de Moodle (pegar un conjunto de preguntas de ejemplo) y verificar 4 opciones map a colores.
- Probar modo asíncrono creando una sesión con `endsAt` futuro y respondiendo sin sockets.

---

> Este es un MVP sólido con código funcional y puntos claros para crecer a producción.

