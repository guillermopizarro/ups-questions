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