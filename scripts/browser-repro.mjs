// Reproduction navigateur réel : même XHR que src/lib/upload.ts, depuis
// l'origine de production (service worker actif), en Chromium headless.
import { chromium } from 'playwright';

const SB = 'https://fkqvcrrhfffhizsvmlex.supabase.co';
const APP = 'https://monssif-classroom.vercel.app';
const UID = '11111111-2222-3333-4444-555555555555';
const ASSIGNMENT = '67a38e42-ce61-40a1-9f9b-3bbbadfc61d9';

const lines = [];
const log = (s) => { lines.push(s); console.log(s); };

// 1) Clé anon depuis le bundle de production (clé publique)
const html = await (await fetch(APP)).text();
const asset = html.match(/assets\/index-[^"]*\.js/)?.[0];
const bundle = await (await fetch(`${APP}/${asset}`)).text();
let anon = '';
for (const m of bundle.matchAll(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)) {
  try {
    const payload = JSON.parse(Buffer.from(m[0].split('.')[1], 'base64url').toString());
    if (payload.role === 'anon') { anon = m[0]; break; }
  } catch { /* continue */ }
}
log(anon ? 'ANON_OK' : 'ANON_FAILED');

// 2) Login compte test
const loginRes = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: { apikey: anon, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'test.upload@classroom.local', password: 'Test-Upload-2026!' }),
});
const loginBody = await loginRes.json();
const token = loginBody.access_token ?? '';
log(token ? 'LOGIN_OK' : `LOGIN_FAILED ${JSON.stringify(loginBody)}`);

// 3) Soumission de test
const subRes = await fetch(`${SB}/rest/v1/submissions?select=id`, {
  method: 'POST',
  headers: {
    apikey: anon, Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json', Prefer: 'return=representation',
  },
  body: JSON.stringify({ assignment_id: ASSIGNMENT, student_id: UID }),
});
const subBody = await subRes.json();
const subId = Array.isArray(subBody) && subBody[0]?.id ? subBody[0].id : '';
log(`SUBMISSION=${subId}`);

// 4) Navigateur : uploads XHR (copie de upload.ts) + variante fetch
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', (msg) => log(`CONSOLE ${msg.type()}: ${msg.text()}`));
page.on('pageerror', (err) => log(`PAGEERROR: ${err.message}`));
await page.goto(`${APP}/login`, { waitUntil: 'networkidle' }).catch(() => {});
await page.waitForTimeout(3000); // laisser le service worker s'installer
const swState = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'no-sw-api';
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? `registered active=${!!reg.active}` : 'not-registered';
});
log(`SERVICE_WORKER: ${swState}`);

const results = await page.evaluate(async ({ SB, token, anon, subId, UID }) => {
  const out = [];
  const sizes = [
    ['150KB', 153600],
    ['1MB', 1048576],
    ['5MB', 5242880],
    ['20MB', 20971520],
  ];
  function makePdf(n) {
    const head = '%PDF-1.4\n% test upload\n';
    const body = new Uint8Array(n);
    body.set(new TextEncoder().encode(head));
    body.fill(37, head.length);
    return new File([body], 'repro.pdf', { type: 'application/pdf' });
  }
  function xhrUpload(file, path) {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${SB}/storage/v1/object/submissions/${path.split('/').map(encodeURIComponent).join('/')}`, true);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('apikey', anon);
      xhr.setRequestHeader('X-Upsert', 'true');
      xhr.setRequestHeader('Cache-Control', '3600');
      let lastProgress = -1;
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) lastProgress = Math.round((e.loaded / e.total) * 100); };
      xhr.onload = () => resolve(`XHR status=${xhr.status} progress=${lastProgress} body=${xhr.responseText.slice(0, 200)}`);
      xhr.onerror = () => resolve(`XHR onerror progress=${lastProgress} status=${xhr.status}`);
      xhr.ontimeout = () => resolve('XHR ontimeout');
      xhr.timeout = 10 * 60 * 1000;
      xhr.send(file);
    });
  }
  for (const [label, bytes] of sizes) {
    const path = `${UID}/${subId}/${Date.now()}_browser_${label}.pdf`;
    const file = makePdf(bytes);
    const started = Date.now();
    const r = await xhrUpload(file, path);
    out.push(`${label} (${bytes}) ${r} in ${Date.now() - started}ms path=${path}`);
  }
  // Variante fetch, 5 Mo
  try {
    const file = makePdf(5242880);
    const path = `${UID}/${subId}/${Date.now()}_browser_fetch_5MB.pdf`;
    const res = await fetch(`${SB}/storage/v1/object/submissions/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, apikey: anon, 'X-Upsert': 'true', 'Cache-Control': '3600', 'Content-Type': 'application/pdf' },
      body: file,
    });
    out.push(`fetch 5MB status=${res.status} body=${(await res.text()).slice(0, 200)} path=${path}`);
  } catch (e) {
    out.push(`fetch 5MB THREW ${e && e.message}`);
  }
  return out;
}, { SB, token, anon, subId, UID });
results.forEach(log);
await browser.close();

// 5) Nettoyage : objets + soumission (la suppression d'objets exige des
// chemins ; on supprime la soumission, les objets de test sont listés
// dans les lignes path= ci-dessus et nettoyés par requête SQL dédiée).
if (subId) {
  const del = await fetch(`${SB}/rest/v1/submissions?id=eq.${subId}`, {
    method: 'DELETE',
    headers: { apikey: anon, Authorization: `Bearer ${token}` },
  });
  log(`DELETE_SUBMISSION HTTP=${del.status}`);
}

import { writeFileSync } from 'node:fs';
writeFileSync('browser-repro-results.txt', lines.join('\n') + '\n');
