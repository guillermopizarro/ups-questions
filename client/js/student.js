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
