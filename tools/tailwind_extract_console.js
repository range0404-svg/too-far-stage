// Step 2 of tools/tailwind_css.js — paste into the browser console on http://localhost:8765 (internet needed once).
// Loads the Tailwind 3.4.17 runtime, shows it every class from exports/tw_tokens.json, saves the generated CSS
// to projects/tw_extract.json through the local server.
(async () => {
  const tokens = await (await fetch('/exports/tw_tokens.json', { cache: 'no-store' })).json();
  await new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'https://cdn.tailwindcss.com/3.4.17'; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  const holder = document.createElement('div');
  holder.style.display = 'none';
  for (let i = 0; i < tokens.length; i += 200) { const d = document.createElement('div'); d.className = tokens.slice(i, i + 200).join(' '); holder.appendChild(d); }
  document.body.appendChild(holder);
  const sheet = () => [...document.querySelectorAll('style')].find(s => s.textContent.includes('tailwindcss v'));
  let last = -1, stable = 0;
  for (let k = 0; k < 80 && stable < 4; k++) { await new Promise(r => setTimeout(r, 250)); const n = sheet()?.textContent.length || 0; if (n === last) stable++; else { stable = 0; last = n; } }
  const css = sheet().textContent;
  holder.remove();
  const res = await fetch('/api/projects/save?name=tw_extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ css }) });
  console.log('saved projects/tw_extract.json', (await res.json()).ok, css.length, 'chars — now run: node tools/tailwind_css.js write');
})();
