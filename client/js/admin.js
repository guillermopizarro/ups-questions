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
