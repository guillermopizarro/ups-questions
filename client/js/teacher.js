
import { api } from './api.js';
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