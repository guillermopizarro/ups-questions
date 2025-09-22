export function saveAuth({token,user}){ localStorage.setItem('auth', JSON.stringify({token,user})); }
export function getAuth(){ try{ return JSON.parse(localStorage.getItem('auth')||'null'); }catch{ return null; } }
export function clearAuth(){ localStorage.removeItem('auth'); }