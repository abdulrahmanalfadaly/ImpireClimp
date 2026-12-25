// The dashboard page: signing in, choosing the first password, and then the panel.
import { Panel, esc } from './panel.js';

const root = document.querySelector('#dash');
async function call(what, a = []) {
  let r; try { r = await fetch('/dashboard/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: what, a }) }); } catch { return { err: 'The city does not answer. Is it running on your computer?' }; }
  try { return await r.json(); } catch { return { err: 'The city on this computer is still the old one. Close its window with Enter, then double-click the start file again.' }; }
}
const PASS = '<label class="f"><span>Password</span><input name="pass" type="password" maxlength="200" autocomplete="PLACE" required></label>';
const NEW = `${PASS.replace('>Password<', '>Choose a password, at least 8 letters or numbers<').replace('PLACE', 'new-password')}${PASS.replace('>Password<', '>The same password again<').replace('PLACE', 'new-password').replace('"pass"', '"again"')}<p class="m">Use one you do not use anywhere else.</p>`;
const FORMS = {
  setup: (s) => [s.name ? 'Choose a new password' : 'Choose your password', `${s.name ? '' : 'This is the first time, so you pick your own name and password. '}Next time you sign in with this name and password, on any device on your Wi-Fi.`, `<label class="f"><span>Your name</span><input name="name" maxlength="24" autocomplete="username" value="${esc(s.name)}" required></label>${NEW}`, 'Open my dashboard', 'setup'],
  signin: () => ['Sign in', 'Only for the owner of the city, and people the owner chose.', `<label class="f"><span>Your name</span><input name="name" maxlength="24" autocomplete="username" required></label>${PASS.replace('PLACE', 'current-password')}`, 'Sign in', 'signin'],
  code: () => ['Use your code', 'Type the code you got from the owner, then choose your own password.', `<label class="f"><span>The code</span><input name="name" maxlength="12" autocomplete="off" autocapitalize="characters" required></label>${NEW}`, 'Open the dashboard', 'code'],
};
function gate(kind, s = {}, err = '') {
  root.className = 'adm'; if (kind === 'wait') { root.innerHTML = '<div class="door"><section class="box"><h1>City dashboard</h1><p>There is no password yet. Open this page on the computer that runs the city to choose one. After that you can sign in here.</p></section></div>'; return; }
  const [title, note, fields, go, what] = FORMS[kind](s); root.innerHTML = `<div class="door"><form class="box"><h1>City dashboard</h1><h2>${title}</h2><p class="m">${note}</p>${fields}<p class="oops" role="alert">${esc(err)}</p><button class="b gold">${go}</button>${kind === 'setup' ? '' : `<button type="button" class="text-b">${kind === 'signin' ? 'I have a code' : 'Back to sign in'}</button><p class="m">Forgot your password? On the computer that runs the city, double-click "Reset dashboard password".</p>`}</form></div>`;
  const f = root.querySelector('form'); const oops = f.querySelector('.oops'); f.querySelector('.text-b')?.addEventListener('click', () => gate(kind === 'signin' ? 'code' : 'signin')); f.elements.name.focus();
  f.onsubmit = async (e) => { e.preventDefault(); const v = (n) => f.elements[n]?.value; if (v('again') !== undefined && v('again') !== v('pass')) { oops.textContent = 'The two passwords are not the same.'; return; } const b = f.querySelector('.b'); b.disabled = true; oops.textContent = ''; const r = await call(what, [v('name'), v('pass')]); b.disabled = false; if (r.err) { oops.textContent = r.err; return; } open(r); };
}
function open(by) { root.replaceChildren(); const fresh = root.cloneNode(false); root.replaceWith(fresh); fresh.className = 'adm'; new Panel({ root: fresh, call, by: { ...by, dash: true }, onEnd: () => location.reload() }); }
const s = await call('state'); if (s.err) root.innerHTML = `<div class="door"><section class="box"><h1>City dashboard</h1><p>${esc(s.err)}</p></section></div>`; else if (s.need) gate(s.need, s); else open(s);
