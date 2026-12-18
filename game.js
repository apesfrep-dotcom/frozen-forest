(() => {
'use strict';
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const work = $('#work'), props = $('#props'), cover = $('#cover');
const REDUCED = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- saving ---------- */
const KEY = 'frozen-forest-dig-1';
const fresh = () => ({ task: 0, words: [], finds: [], bonus: {}, done: false, voice: false, seed: Math.floor(Math.random() * 1e9), order: [], v: 2 });
let S = fresh();
try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw && Array.isArray(raw.words)) { if (!raw.v) { raw.order = raw.task >= 5 ? [3, 5, 4] : raw.task >= 3 ? [3] : []; if (raw.task >= 5) raw.task++; } S = Object.assign(fresh(), raw, { v: 2 }); } } catch (e) {} // older saves had no Colorado and no choice of digs
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------- shuffling: same child, same puzzle until they replay ---------- */
let rs = 1;
const seedFor = n => { rs = (S.seed ^ (n * 2654435761)) >>> 0 || 1; };
const rnd = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- sound ---------- */
let AC = null;
const ac = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
function tone(f, at = 0, len = .5, vol = .12, type = 'sine') {
  const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + .05);
}
let nbuf = null;
function scrape(vol = .1, len = .13, freq = 1500) {
  const a = ac(); if (!a) return;
  if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * .5, a.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  s.buffer = nbuf; f.type = 'bandpass'; f.frequency.value = freq * (.8 + Math.random() * .5); f.Q.value = .8;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random() * .3); s.stop(t + len);
}
const sfx = {
  tap: () => tone(520, 0, .09, .06, 'triangle'),
  find: () => { tone(523, 0, .5); tone(659, .09, .5); tone(784, .18, .8); },
  hmm: () => { tone(330, 0, .28, .09, 'triangle'); tone(277, .16, .4, .08, 'triangle'); },
  win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .9, .1)),
  radio: () => scrape(.035, .07, 2600)
};

/* ---------- read aloud (stand-in voice until recorded clips are made) ---------- */
let spoken = '', talkEnd = null;
// How long a line takes to read aloud, used for the progress bar and as a backup if the voice never says it is done.
const talkTime = text => 600 + text.replace(/<[^>]+>/g, '').split(/\s+/).length * 430;
function speak(text, force) {
  spoken = text; const was = talkEnd; talkEnd = null; if (was) was();
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  if (!force && !S.voice) return;
  const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ''));
  u.onend = u.onerror = () => { if (talkEnd && talkEnd.u === u) { const f = talkEnd; talkEnd = null; f(); } };
  const done = () => {}; done.u = u; talkEnd = done;
  u.rate = .93; u.lang = 'en-US';
  const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)US/i.test(v.lang));
  const v = vs.find(v => /natural|google us/i.test(v.name)) || vs[0]; if (v) u.voice = v;
  try { speechSynthesis.speak(u); } catch (e) { talkEnd = null; }
}
$('#btnSpeak').onclick = () => speak(spoken, true);
$('#btnVoice').onclick = () => { S.voice = !S.voice; save(); showVoice(); if (S.voice) speak(spoken); else { if (window.speechSynthesis) speechSynthesis.cancel(); const f = talkEnd; talkEnd = null; if (f) f(); } };
// While Base Camp is reading a line aloud, its button stays locked until the line is done.
// Teachers can add ?fast=1 to the address to turn the lock off.
const FAST = new URLSearchParams(location.search).has('fast');
function lockWhileTalking(btn, text) {
  if (FAST || !S.voice || !('speechSynthesis' in window) || !talkEnd) return;
  const ms = talkTime(text), u = talkEnd.u; let open = false;
  btn.classList.add('wait'); btn.style.setProperty('--talk', ms + 'ms'); btn.setAttribute('aria-disabled', 'true');
  const unlock = () => { if (open) return; open = true; clearTimeout(t); btn.classList.remove('wait'); btn.removeAttribute('aria-disabled'); };
  const t = setTimeout(unlock, ms * 1.5 + 1500);
  const prev = talkEnd, f = () => { unlock(); prev(); }; f.u = u; talkEnd = f;
}
const locked = b => b.classList.contains('wait');
function nudgeLocked(b) { if (!REDUCED) b.animate([{ transform: 'none' }, { transform: 'translateX(-.25em)' }, { transform: 'translateX(.25em)' }, { transform: 'none' }], 260); }
const showVoice = () => { $('#btnVoice').setAttribute('aria-pressed', S.voice); $('#btnVoice').textContent = S.voice ? 'Reading on' : 'Read to me'; };

/* ---------- pictures ---------- */
let bgOn = 'A', bgName = '';
function bg(name) {
  if (bgName === name) return; bgName = name;
  const nextId = bgOn === 'A' ? 'B' : 'A', n = $('#bg' + nextId), o = $('#bg' + bgOn);
  n.style.backgroundImage = `url(art/${name}.webp)`; n.classList.add('on'); o.classList.remove('on'); bgOn = nextId;
}
const fossilSrc = id => `art/f_${(FOSSILS[id] && FOSSILS[id].pic) || id}.webp`;
const liveSrc = id => `art/l_${id}.webp`;
const preload = list => list.forEach(src => { const i = new Image(); i.src = src; });

/* ---------- weather and dust ---------- */
const fx = $('#fx'), fc = fx.getContext('2d'); let parts = [], fxKind = '', lastT = 0;
function setFx(kind) {
  fxKind = kind; const n = REDUCED ? 0 : { snow: 90, bubbles: 34, motes: 38, seeds: 22, dust: 46 }[kind] || 0;
  parts = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: .35 + Math.random() * .65, p: Math.random() * 7 }));
}
function drawFx(t) {
  requestAnimationFrame(drawFx);
  if (document.hidden || t - lastT < 30) return; const dt = Math.min(.06, (t - lastT) / 1000); lastT = t;
  const w = 960, h = 540; if (fx.width !== w) { fx.width = w; fx.height = h; }
  fc.clearRect(0, 0, w, h); if (!$('#film').hidden) return;
  for (const p of parts) {
    p.p += dt; let r = 2 * p.z, a = .7, c = '255,255,255';
    if (fxKind === 'snow') { p.y += dt * .13 * p.z; p.x += dt * (.05 * p.z + Math.sin(p.p) * .012); r = 2.5 * p.z; a = .85; }
    else if (fxKind === 'bubbles') { p.y -= dt * .1 * p.z; p.x += Math.sin(p.p * 2) * dt * .014; r = 4 * p.z; a = .4; }
    else if (fxKind === 'motes') { p.y -= dt * .011; p.x += Math.sin(p.p * .7) * dt * .012; c = '255,226,150'; a = .28 + .28 * Math.sin(p.p * 1.4); r = 1.9 * p.z; }
    else if (fxKind === 'seeds') { p.x += dt * .07 * p.z; p.y += Math.sin(p.p * 1.2) * dt * .03; c = '255,248,214'; r = 1.8 * p.z; a = .65; }
    else if (fxKind === 'dust') { p.x += dt * .15 * p.z; p.y += Math.sin(p.p) * dt * .02; c = '240,198,150'; r = 1.9 * p.z; a = .4; }
    if (p.y > 1.02) p.y = -.02; if (p.y < -.02) p.y = 1.02; if (p.x > 1.02) p.x = -.02; if (p.x < -.02) p.x = 1.02;
    fc.beginPath(); fc.arc(p.x * w, p.y * h, Math.max(.4, r), 0, 7);
    if (fxKind === 'bubbles') { fc.strokeStyle = `rgba(${c},${a + .2})`; fc.lineWidth = 1.2; fc.stroke(); } else { fc.fillStyle = `rgba(${c},${Math.max(0, a)})`; fc.fill(); }
  }
}
requestAnimationFrame(drawFx);

/* ---------- screen helpers ---------- */
const TASKS = [
  ['First Look', 'Ellesmere Island, the Arctic'], ['See It or Claim It?', 'Ellesmere Island, the Arctic'],
  ['Practice Dig', 'The model quarry'], ['Kansas Expedition', 'Kansas, United States'],
  ['The Home Dig', 'Northern Colorado'], ['The Arizona Dig', 'Arizona, United States'], ['Mystery Fossils', 'The model quarry'],
  ['Back to the Arctic', 'Ellesmere Island, the Arctic']
];
// A small pin in the title bar that reminds kids where they are. Empty text hides it.
let placeText = '';
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor"/></svg>';
function setSub(t) { const e = $('#hudSub'); e.dataset.t = t; if (!placeText) { e.className = ''; e.textContent = t; return; } const part = (t.match(/part \d+ of \d+/) || [''])[0]; e.className = 'here'; e.innerHTML = `${PIN}<b>${placeText}</b>`; }
function place(t) { placeText = t || ''; setSub($('#hudSub').dataset.t || $('#hudSub').textContent); }
function clear() { work.replaceChildren(); props.replaceChildren(); props.className = ''; }
function hud(title, sub, n) {
  $('#hud').hidden = false; $('#hudTitle').textContent = title; setSub(sub);
  $('#pips').replaceChildren(...TASKS.map((t, i) => { const li = el('li', n == null ? (i < S.task ? 'done' : '') : i < n ? 'done' : i === n ? 'now' : ''); li.setAttribute('aria-label', t[0]); return li; }));
  $('#jcount').textContent = S.words.length; showVoice();
}
/* Base Camp speaks. With a button label it waits for the button; without one it just shows. */
let pending = null;
function say(text, label, who = 'Base Camp') {
  $('#radio').hidden = false; $('#radio p>b').textContent = who; $('#radioText').innerHTML = ' ' + text; speak(text); sfx.radio();
  const b = $('#btnNext'); b.hidden = !label; pending = null;
  if (!label) return Promise.resolve();
  b.textContent = label; b.classList.remove('wait'); lockWhileTalking(b, text);
  return new Promise(r => { pending = r; b.onclick = () => { if (pending !== r) return; if (locked(b)) { nudgeLocked(b); return; } pending = null; sfx.tap(); b.hidden = true; r(); }; });
}
let toastT;
function toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
function learn(...ids) {
  const nu = ids.filter(i => !S.words.includes(i)); if (!nu.length) return; S.words.push(...nu); save();
  $('#jcount').textContent = S.words.length; toast(nu.length === 1 ? `New word: ${WORDS[nu[0]][0]}` : `${nu.length} new words in your journal`);
}
const logFind = id => { if (!S.finds.includes(id)) { S.finds.push(id); save(); } };

/* ---------- films: real video, with moving pictures as the backup ---------- */
function drawStill(ctx, img, k, zoomFrom, zoomTo) {
  if (!img.complete || !img.naturalWidth) return; const W = ctx.canvas.width, H = ctx.canvas.height, z = zoomFrom + (zoomTo - zoomFrom) * k;
  const w = W * z, h = H * z; ctx.drawImage(img, (W - w) / 2, (H - h) * .45, w, h);
}
function film(file, len, caps, stills) {
  return new Promise(done => {
    const box = $('#film'), v = $('#filmV'), c = $('#filmC'), cap = $('#filmCap'), ctx = c.getContext('2d');
    c.width = 1280; c.height = 720; const imgs = stills.map(n => { const i = new Image(); i.src = `art/${n}.webp`; return i; });
    $('#radio').hidden = true; $('#hud').hidden = true; box.hidden = false; v.hidden = false; c.hidden = true; cap.textContent = '';
    let backup = false, t0 = 0, last = -1, over = false;
    const useBackup = () => { if (backup || over) return; backup = true; v.pause(); v.hidden = true; c.hidden = false; t0 = performance.now(); };
    const end = () => { if (over) return; over = true; clearTimeout(guard); v.pause(); v.onerror = null; v.removeAttribute('src'); v.load(); box.hidden = true; if (window.speechSynthesis) speechSynthesis.cancel(); done(); };
    const guard = setTimeout(useBackup, 7000);
    v.onplaying = () => clearTimeout(guard); v.onerror = useBackup; v.onended = end; $('#filmSkip').onclick = end;
    v.src = `video/${file}.mp4`; const p = v.play(); if (p) p.catch(e => { if (e.name !== 'AbortError') useBackup(); });
    (function tick() {
      if (over) return; const t = backup ? (performance.now() - t0) / 1000 : v.currentTime;
      if (backup) {
        const n = imgs.length, pos = Math.min(.9999, t / len) * n, i = Math.floor(pos), k = pos - i;
        ctx.globalAlpha = 1; drawStill(ctx, imgs[i], k, 1.02, 1.13);
        if (i + 1 < n && k > .6) { ctx.globalAlpha = (k - .6) / .4; drawStill(ctx, imgs[i + 1], 0, 1.02, 1.13); }
        if (t > len) return end();
      }
      let now = -1; caps.forEach((q, i) => { if (t >= q[0]) now = i; });
      if (now !== last) { last = now; if (now >= 0) { cap.textContent = caps[now][1]; speak(caps[now][1]); } }
      requestAnimationFrame(tick);
    })();
  });
}

/* ---------- looking closely at a fossil ---------- */
function showFind(id, label = 'Add to journal', word) {
  const f = FOSSILS[id]; sfx.find(); logFind(id);
  const card = el('div', 'find paper', `<div class="pic"><img src="${fossilSrc(id)}" alt="${f.name}"></div><div><h2>${f.name}</h2><small>What you can observe:</small><ul>${f.look.map(x => `<li>${x}</li>`).join('')}</ul></div>`);
  const b = el('button', 'go', label); card.lastChild.append(b); work.append(card);
  if (S.voice) { speak(`${f.name}. ${f.look.join('. ')}.`); lockWhileTalking(b, spoken); }
  return new Promise(r => { b.onclick = () => { if (locked(b)) return nudgeLocked(b); sfx.tap(); card.remove(); r(); }; b.focus({ preventScroll: true }); });
}
function peek(id) { const f = FOSSILS[id]; return showFind(id, 'Got it'); }

/* ---------- digging with real tools ---------- */
const TOOL = {
  chisel: ['Chisel', '<svg viewBox="0 0 48 48"><path d="M9 6l8 3 10 14-6 5L8 17z" fill="#b9782f" stroke="#5c3713" stroke-width="1.6"/><path d="M22 28l6-5 5 4-5 6z" fill="#8b949a" stroke="#39434a" stroke-width="1.4"/><path d="M28 33l5-6 9 12-2 3z" fill="#d6dde1" stroke="#39434a" stroke-width="1.4"/></svg>'],
  brush: ['Brush', '<svg viewBox="0 0 48 48"><path d="M7 8c3-4 7-3 9 0l11 14-6 5L8 16c-2-3-3-5-1-8z" fill="#b9782f" stroke="#5c3713" stroke-width="1.6"/><path d="M20 28l8-7 5 5-8 7z" fill="#8b949a" stroke="#39434a" stroke-width="1.4"/><path d="M25 33l8-7c5 3 8 8 9 15-7 0-13-3-17-8z" fill="#e9d3a2" stroke="#7d6331" stroke-width="1.4"/><path d="M30 33l7 6M33 30l6 8M28 35l6 5" stroke="#7d6331" stroke-width="1"/></svg>']
};
// spots: [{id,x,y,w}] in % of the stage. Hard rock first needs the chisel. The dust under it needs the brush.
function dig(bgFile, spots, tags = []) {
  return new Promise(async done => {
    const img = new Image(); img.src = `art/${bgFile}.webp`; try { await img.decode(); } catch (e) {}
    await wait(REDUCED ? 100 : 1150);
    let left = spots.length, tool = 'chisel', told = -9999, cued = false;
    tags.forEach(t => { const d = el('div', 'tag', t.text); d.style.left = t.x + '%'; d.style.top = t.y + '%'; work.append(d); });
    const tray = el('div', 'tray'), btn = {};
    const pick = t => { tool = t; Object.keys(btn).forEach(k => btn[k].setAttribute('aria-pressed', k === t)); work.dataset.tool = t; };
    Object.keys(TOOL).forEach(k => { const b = btn[k] = el('button', 'toolb', TOOL[k][1] + `<span>${TOOL[k][0]}</span>`); b.onclick = () => { sfx.tap(); pick(k); }; tray.append(b); });
    work.append(tray); pick('chisel');
    const warn = (key, right) => { if (performance.now() - told < 2600) return; told = performance.now(); coach(key, btn[right]); };
    spots.forEach((s, n) => {
      const h = s.w * 16 / 9, b = el('button', 'spot rock'); b.style.cssText = `left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${h}%`; b.setAttribute('aria-label', `Dig spot ${n + 1}, hard rock`);
      const pic = new Image(); pic.src = fossilSrc(s.id); pic.alt = ''; pic.style.visibility = 'hidden';
      const N = 300, c = el('canvas'); c.width = c.height = N; const g = c.getContext('2d'), iw = img.naturalWidth || 1440, ih = img.naturalHeight || 810;
      const patch = el('canvas'); patch.width = patch.height = N; const pg = patch.getContext('2d');
      pg.beginPath(); for (let a = 0; a < 18; a++) { const t = a / 18 * 6.283, r = N * (.455 + .035 * Math.sin(a * 2.7 + n * 2)); pg.lineTo(N / 2 + Math.cos(t) * r, N / 2 + Math.sin(t) * r); } pg.closePath(); pg.clip();
      pg.drawImage(img, s.x / 100 * iw, s.y / 100 * ih, s.w / 100 * iw, h / 100 * ih, 0, 0, N, N);
      const hard = () => { g.drawImage(patch, 0, 0); g.save(); g.globalCompositeOperation = 'source-atop'; const q = g.createRadialGradient(N * .4, N * .34, N * .05, N / 2, N / 2, N * .5); q.addColorStop(0, '#ffffff3a'); q.addColorStop(.55, '#00000010'); q.addColorStop(1, '#0000008a'); g.fillStyle = q; g.fillRect(0, 0, N, N); g.restore(); };
      hard(); b.append(pic, c); work.append(b);
      let stage = 'rock', hp = 3, down = false, lx = 0, ly = 0, hits = new Set(), logged = false;
      const at = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * N, (e.clientY - q.top) / q.height * N]; };
      const strike = (x, y) => {
        scrape(.3, .09, 2600); tone(1300 + Math.random() * 300, 0, .12, .05, 'triangle'); hp--;
        g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#f6ead0cc'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); for (let k = 0; k < 5; k++) { let a = Math.random() * 6.283, px = x, py = y; g.beginPath(); g.moveTo(px, py); for (let m = 0; m < 6; m++) { a += (Math.random() - .5) * .9; px += Math.cos(a) * N * .11; py += Math.sin(a) * N * .11; g.lineTo(px, py); } g.lineJoin = 'round'; g.save(); g.translate(2.5, 2.5); g.strokeStyle = '#fff2d8c8'; g.lineWidth = 5.5 - k * .6; g.stroke(); g.restore(); g.strokeStyle = '#050403'; g.lineWidth = 5 - k * .6; g.stroke(); } g.restore();
        if (!REDUCED) b.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(2px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'none' }], 130);
        if (hp > 0) return;
        stage = 'dust'; down = false; sfx.tap(); b.classList.remove('rock'); b.classList.add('dust'); b.setAttribute('aria-label', `Dig spot ${n + 1}, dust`);
        if (!REDUCED) for (let k = 0; k < 7; k++) { const p = el('canvas', 'chunk'); p.width = p.height = N; const pc = p.getContext('2d'), a0 = k / 7 * 6.283, a1 = (k + 1) / 7 * 6.283; pc.beginPath(); pc.moveTo(N / 2, N / 2); pc.lineTo(N / 2 + Math.cos(a0) * N, N / 2 + Math.sin(a0) * N); pc.lineTo(N / 2 + Math.cos(a1) * N, N / 2 + Math.sin(a1) * N); pc.closePath(); pc.clip(); pc.drawImage(c, 0, 0); b.append(p); const m = (a0 + a1) / 2; p.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(m) * 34}%,${Math.sin(m) * 20 - 14}%) rotate(${(Math.random() - .5) * 50}deg)`, opacity: 1, offset: .4 }, { transform: `translate(${Math.cos(m) * 52}%,${90 + Math.random() * 40}%) rotate(${(Math.random() - .5) * 150}deg)`, opacity: 0 }], { duration: 720, easing: 'ease-in' }).onfinish = () => p.remove(); }
        g.clearRect(0, 0, N, N); g.drawImage(patch, 0, 0); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#cdb489b8'; g.fillRect(0, 0, N, N); for (let k = 0; k < 900; k++) { g.fillStyle = Math.random() < .5 ? '#6b553355' : '#f3e2bd66'; g.fillRect(Math.random() * N, Math.random() * N, 2 + Math.random() * 3, 2 + Math.random() * 3); } g.restore(); pic.style.visibility = ''; g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#00000022'; g.fillRect(0, 0, N, N);
        if (tool !== 'brush') { btn.brush.classList.add('nudge'); if (!cued) { cued = true; coach('rockOff'); } }
      };
      const sweep = (x, y, r = 42) => {
        const q = g.createRadialGradient(x, y, r * .35, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (Math.hypot((i + .5) * N / 8 - x, (j + .5) * N / 8 - y) < r * .95) hits.add(i * 8 + j);
        if (Math.random() < .45) scrape(.06, .16, 3200);
        if (hits.size > 36) { stage = 'open'; down = false; b.classList.remove('dust'); b.classList.add('open'); b.setAttribute('aria-label', FOSSILS[s.id].name); setTimeout(found, 450); }
      };
      const use = (x, y, first) => {
        if (stage === 'rock') { if (!first) return; if (tool === 'chisel') strike(x, y); else warn('brushRock', 'chisel'); }
        else if (stage === 'dust') { if (tool === 'brush') { btn.brush.classList.remove('nudge'); sweep(x, y, first ? 50 : 42); } else if (first) warn('chiselDust', 'brush'); }
      };
      b.onpointerdown = e => { if (stage === 'open') return; down = true; b.setPointerCapture(e.pointerId); [lx, ly] = at(e); use(lx, ly, true); };
      b.onpointermove = e => { if (!down || stage !== 'dust' || tool !== 'brush') return; const [x, y] = at(e), k = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / 16)); for (let i = 1; i <= k && stage === 'dust'; i++) sweep(lx + (x - lx) * i / k, ly + (y - ly) * i / k); lx = x; ly = y; };
      b.onpointerup = b.onpointercancel = () => { down = false; };
      b.onkeydown = e => { if (stage === 'open' || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); if (stage === 'dust' && tool === 'brush') for (let i = 0; i < 4 && stage === 'dust'; i++) sweep(N * (.18 + Math.random() * .64), N * (.18 + Math.random() * .64), 58); else use(N / 2, N / 2, true); };
      const found = async () => { await busyCard(); if (logged) return; logged = true; await showFind(s.id); b.classList.add('logged'); if (--left === 0) { tray.remove(); delete work.dataset.tool; done(); } };
      b.onclick = () => { if (logged && !work.querySelector('.find')) peek(s.id); };
    });
  });
}

/* ---------- tool coaching: new words each time, then just a nudge ---------- */
// The first slip gets the full reason. Later slips get shorter, different lines.
// After the lines run out, the right tool button just wiggles, with no talking.
const COACH = {
  brushRock: ['A brush cannot move hard rock. Which tool can?', 'That rock is too hard to sweep. Try the chisel.', 'Hard rock first. Chisel!', 'Brushes are for dust, not rock.'],
  chiselDust: ['Careful! You are close to the fossil now, and a chisel could crack it. Pick a gentler tool.', 'Whoa, easy! Only dust is left. Switch to the brush.', 'Brush time! The chisel is too strong now.', 'Gentle hands. Use the brush.'],
  rockOff: ['The hard rock is off! You are close to the fossil now, so be gentle.', 'Rock is off. Now sweep gently.', 'Nice! Dust time.', 'You broke through. Brush it clean.'],
  pickLab: ['The brush is too soft for that. Use the tiny pick on the bits of rock.', 'Those bits are stuck on tight. Grab the tiny pick.', 'Pick first, brush later.'],
  brushLab: ['Put the pick down now. It could scratch the fossil. What tool is softer?', 'Only dust is left. Switch to the soft brush.', 'Brush now, so the fossil stays smooth.']
};
const coached = {};
function coach(key, wiggle) {
  const n = coached[key] = (coached[key] || 0) + 1, lines = COACH[key];
  if (key === 'rockOff') { if (n <= lines.length) say(lines[n - 1]); return; }
  sfx.hmm(); if (wiggle && !REDUCED) wiggle.animate([{ transform: 'none' }, { transform: 'translateY(-.35em) scale(1.08)' }, { transform: 'none' }, { transform: 'translateY(-.2em) scale(1.04)' }, { transform: 'none' }], 650);
  if (n <= lines.length) say(lines[n - 1]);
}

/* ---------- plaster jacket: protect it for the trip ---------- */
async function jacket(id, label, wrongLabel, home = 'quarry') {
  clear(); bg(home); setFx('dust');
  const box = el('div', 'bench'), c = el('canvas'); c.width = 900; c.height = 600; const g = c.getContext('2d'); box.append(c); work.append(box);
  const pic = new Image(); pic.src = fossilSrc(id); try { await pic.decode(); } catch (e) {}
  const base = el('canvas'); base.width = 900; base.height = 600; const bgx = base.getContext('2d'), rock = new Image(); rock.src = `art/${home}.webp`; try { await rock.decode(); } catch (e) {}
  const fh = 330, fw = fh * pic.naturalWidth / pic.naturalHeight;
  bgx.save(); bgx.beginPath(); bgx.moveTo(300, 600); bgx.quadraticCurveTo(345, 470, 235, 405); bgx.quadraticCurveTo(450, 330, 665, 405); bgx.quadraticCurveTo(555, 470, 600, 600); bgx.closePath(); bgx.clip(); const rw = rock.naturalWidth, rh = rock.naturalHeight; bgx.drawImage(rock, rw * .2, rh * .3, rw * .35, rh * .25, 200, 320, 520, 290); const sh = bgx.createLinearGradient(230, 0, 670, 0); sh.addColorStop(0, '#0009'); sh.addColorStop(.4, '#0000'); sh.addColorStop(1, '#000a'); bgx.fillStyle = sh; bgx.fillRect(200, 300, 520, 300); bgx.restore();
  bgx.save(); bgx.shadowColor = '#000b'; bgx.shadowBlur = 22; bgx.shadowOffsetY = 8; bgx.drawImage(pic, 450 - fw / 2, 400 - fh + 35, fw, fh); bgx.restore(); g.drawImage(base, 0, 0);
  const steps = [['paper', 'Cover it with wet paper', 'Plaster would stick to the fossil and be very hard to get off. What soft thing should go on first?'], ['plaster', 'Wrap it in plaster strips', 'It is not protected yet. Bones and teeth can crack on a bumpy ride.'], ['flip', 'Label it and lift it out', 'It is not ready to move yet. What still needs to go on?']];
  await say('This one is big and easy to crack. Scientists dig around a fossil until it sits on a stand of rock. Then they wrap it, like a cast on a broken arm.', 'Let me try');
  const cover = async (kind, text) => {
    say(text); const cells = new Set(), need = [], L = 450 - fw / 2 - 18, T = 400 - fh + 18, CW = (fw + 36) / 7, CH = (fh + 22) / 6; for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) if (Math.hypot((i - 3) / 3.6, (j - 2.5) / 3.1) < 1) need.push(i * 6 + j);
    await new Promise(r => {
      let down = false; const at = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * 900, (e.clientY - q.top) / q.height * 600]; };
      const lay = (x, y) => {
        const i = Math.floor((x - L) / CW), j = Math.floor((y - T) / CH); if (i < 0 || j < 0 || i > 6 || j > 5) return;
        for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [-1, 0]]) { const a = i + di, b = j + dj, k = a * 6 + b; if (a < 0 || b < 0 || a > 6 || b > 5 || cells.has(k) || !need.includes(k)) continue; cells.add(k); const cx = L + (a + .5) * CW, cy = T + (b + .5) * CH; g.save(); g.translate(cx, cy); g.rotate((Math.random() - .5) * (kind === 'paper' ? .5 : .9)); g.shadowColor = '#0007'; g.shadowBlur = 7; g.shadowOffsetY = 2;
          if (kind === 'paper') {
            g.translate((Math.random() - .5) * 14, (Math.random() - .5) * 12); g.fillStyle = `hsl(${40 + Math.random() * 16} ${10 + Math.random() * 12}% ${84 + Math.random() * 11}%)`; g.globalAlpha = .9; g.beginPath(); const pts = 16; for (let q = 0; q < pts; q++) { const t = q / pts * 6.283, m = .72 + Math.random() * .42; g.lineTo(Math.cos(t) * CW * m, Math.sin(t) * CH * m); } g.closePath(); g.fill(); g.shadowColor = '#0000'; g.clip();
            for (let q = 0; q < 9; q++) { const a = Math.random() * 6.283, x0 = (Math.random() - .5) * CW * 1.4, y0 = (Math.random() - .5) * CH * 1.4; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(a) * 14, y0 + Math.sin(a) * 14, x0 + Math.cos(a + .6) * 34, y0 + Math.sin(a + .6) * 34); g.strokeStyle = q % 2 ? '#ffffffb0' : '#6b5f4a3a'; g.lineWidth = 1 + Math.random() * 2.2; g.stroke(); }
          } else {
            g.rotate((Math.random() - .5) * 1.1); const w = CW * (2.5 + Math.random() * .9), h = CH * (.62 + Math.random() * .22); g.fillStyle = `hsl(${34 + Math.random() * 10} ${14 + Math.random() * 12}% ${78 + Math.random() * 13}%)`; g.beginPath(); for (let q = 0; q <= 12; q++) g.lineTo(-w / 2 + w * q / 12, -h / 2 + (Math.random() - .5) * 7); for (let q = 0; q <= 5; q++) g.lineTo(w / 2 + (Math.random() - .5) * 12, -h / 2 + h * q / 5); for (let q = 12; q >= 0; q--) g.lineTo(-w / 2 + w * q / 12, h / 2 + (Math.random() - .5) * 7); for (let q = 5; q >= 0; q--) g.lineTo(-w / 2 + (Math.random() - .5) * 12, -h / 2 + h * q / 5); g.closePath(); g.fill(); g.shadowColor = '#0000'; g.clip();
            g.strokeStyle = '#7d6b4840'; g.lineWidth = 1.1; for (let q = -w / 2; q < w / 2; q += 5) { g.beginPath(); g.moveTo(q, -h); g.lineTo(q + (Math.random() - .5) * 3, h); g.stroke(); } for (let q = -h / 2; q < h / 2; q += 5) { g.beginPath(); g.moveTo(-w, q); g.lineTo(w, q + (Math.random() - .5) * 3); g.stroke(); }
            for (let q = 0; q < 5; q++) { g.fillStyle = '#fffdf3' + (q % 2 ? '70' : '48'); g.beginPath(); g.ellipse((Math.random() - .5) * w, (Math.random() - .5) * h, 12 + Math.random() * 26, 5 + Math.random() * 10, Math.random() * 3, 0, 7); g.fill(); }
          }
          g.restore(); scrape(.07, .14, kind === 'paper' ? 3600 : 900); }
        if (cells.size >= need.length * .86) { c.onpointerdown = c.onpointermove = c.onkeydown = null; need.forEach(() => {}); r(); }
      };
      c.tabIndex = 0; c.style.cursor = 'grab'; c.style.touchAction = 'none'; c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); lay(...at(e)); }; c.onpointermove = e => { if (down) lay(...at(e)); }; c.onpointerup = c.onpointercancel = () => { down = false; }; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const k = need.find(k => !cells.has(k)); if (k != null) lay(L + (Math.floor(k / 6) + .5) * CW, T + (k % 6 + .5) * CH); } };
    });
    c.style.cursor = ''; sfx.find();
  };
  for (let n = 0; n < 3; n++) {
    const list = el('div', 'nextstep paper', '<h2>What comes next?</h2>'); work.append(list); say(n ? 'Good. What is the next step?' : 'The fossil is out in the open now. What should you do first?');
    await new Promise(r => shuffle(steps).forEach(([k, t, why]) => { const at = steps.findIndex(q => q[0] === k), b = el('button', 'opt', t); if (at < n) { b.disabled = true; b.classList.add('yes'); } b.onclick = () => { if (at === n) { sfx.tap(); r(); } else { sfx.hmm(); say(n === 0 && k === 'plaster' ? steps[0][2] : n === 0 ? steps[1][2] : steps[2][2]); } }; list.append(b); }));
    list.remove();
    if (n === 0) await cover('paper', 'Rub across the fossil to press on the wet paper.');
    if (n === 1) await cover('plaster', 'Now lay strips of cloth soaked in plaster all the way across.');
  }
  const opt = el('div', 'nextstep paper', '<h2>Pick the most useful label</h2>'); work.append(opt); say('Someone in the lab may open this years from now. What will they need to know?');
  await new Promise(r => shuffle([[label, 1], [wrongLabel, 0]]).forEach(([t, ok]) => { const b = el('button', 'opt', t); b.onclick = () => { if (ok) { sfx.find(); b.classList.add('yes'); opt.querySelectorAll('button').forEach(x => { x.disabled = true; }); r(); } else { sfx.hmm(); b.disabled = true; b.classList.add('off'); say('That is fun to read, but it does not tell the lab where the fossil came from.'); } }; opt.append(b); }));
  opt.remove(); box.append(el('div', 'jlabel', label)); if (!REDUCED) c.animate([{ transform: 'none' }, { transform: 'translateY(-4%) rotate(-2deg)' }, { transform: 'none' }], 900); sfx.win();
  await say('Safe and sound. At the lab, we will open the jacket and clean the fossil.', 'Next');
}
const busyCard = async () => { while (work.querySelector('.find')) await wait(150); };

/* ---------- the claim scene: the world shows whatever you claim ---------- */
const SIZE = { ammonite: 18, baculite: 24, palmtree: 22, alligator: 37, turtle: 12, fern: 17, scaletree: 15, leafy: 24, conifer: 23, fish: 19, shark: 33, clam: 9, horse: 22, mammoth: 31 };
const PLACE = [[27, 76], [57, 71], [81, 78]];
const SWIM = { ammonite: [32, 52], baculite: [63, 36], fish: [29, 50], shark: [62, 40], clam: [77, 77] };
function livingScene(ids, hab, right) {
  props.replaceChildren(); props.className = 'in-' + hab;
  const seen = new Set(), things = [];
  ids.forEach(id => { const f = FOSSILS[id]; if (!seen.has(f.live)) { seen.add(f.live); if (!(hab === 'forest' && f.live === 'conifer')) things.push(f); } }); // the forest picture already has tall trees
  // plants stand at the back, animals in front
  const plant = f => f.kind === 'plant' || f.kind === 'tree';
  things.sort((a, b) => plant(b) - plant(a));
  const solo = things.length === 1 ? [[60, 78]] : things.length === 2 ? [[31, 73], [67, 76]] : things.length === 4 ? [[14, 69], [87, 70], [43, 79], [68, 80]] : PLACE;
  things.forEach((f, i) => {
    let [x, y] = solo[i], w = SIZE[f.live], act = 'breathe';
    if (plant(f)) act = hab === 'forest' || hab === 'grassland' ? 'sway' : hab === 'ocean' ? 'float' : 'wilt';
    else if (f.kind === 'swim' || f.kind === 'shell') { if (hab === 'ocean') { [x, y] = SWIM[f.live]; act = 'swim'; } else { act = 'flop'; } }
    else if (f.kind === 'clam') { if (hab === 'ocean') [x, y] = SWIM.clam; act = ''; }
    else if (hab === 'ocean') { act = 'float'; y -= 10; }
    else if (hab === 'polar') act = 'shiver';
    if (f.live === 'leafy' && hab === 'forest') { x = 14; y = 63; }
    const d = el('div', 'live ' + act + (['conifer', 'leafy', 'scaletree', 'palmtree'].includes(f.live) ? ' trunk' : ''), `<i><img src="${liveSrc(f.live)}" alt="${{ palmtree: 'palm tree', leafy: 'leafy tree', scaletree: 'scale tree' }[f.live] || f.live}"></i>`);
    d.style.cssText = `left:${x}%;top:${y}%;width:${w}%;animation-delay:${.5 + i * .18}s`; props.append(d);
  });
}
const leadKind = ids => { const k = ids.map(i => FOSSILS[i].kind); return k.includes('shell') ? 'shell' : k.includes('swim') ? 'swim' : k.includes('gator') ? 'gator' : k.includes('graze') ? 'graze' : 'tree'; };

async function claimScene({ ids, truth, home, key = truth, ask, title, scene, right }) {
  const off = new Set(); let tries = 0;
  const order = shuffle(Object.keys(HABITATS));
  for (;;) {
    clear(); bg(home); setFx(home === 'polar' ? 'snow' : 'dust');
    const shelf = el('div', 'shelf'); ids.forEach(id => { const c = el('button', 'chip', `<img src="${fossilSrc(id)}" alt="">${FOSSILS[id].name}`); c.onclick = () => { if (!work.querySelector('.find')) peek(id); }; shelf.append(c); });
    const row = el('div', 'row'); work.append(shelf, row);
    if (!tries) say(ask); else say(tries === 1 ? HINT[key](ids) : `${HINT[key](ids)} I took away some habitats that do not fit.`);
    const pick = await new Promise(r => order.forEach(h => {
      const b = el('button', 'hab', `<span>${HABITATS[h].name}</span>`); b.style.backgroundImage = `url(art/${h}.webp)`; b.disabled = off.has(h); b.onclick = () => { if (!work.querySelector('.find')) { sfx.tap(); r(h); } }; row.append(b);
    }));
    clear(); bg(pick === truth && scene ? scene : pick); setFx(HABITATS[pick].fx); if (pick !== truth || !scene) livingScene(ids, pick, pick === truth);
    work.append(el('div', 'banner', `${title || 'Your claim'}: ${HABITATS[pick].name.toLowerCase()}`));
    if (pick === truth) {
      $('#radio').hidden = true; await wait(1100); sfx.win(); learn(pick); await say(right || RIGHT[key], 'Show my evidence'); return tries;
    }
    tries++; off.add(pick); $('#radio').hidden = true; await wait(1300); sfx.hmm();
    if (tries === 2) { const rest = order.filter(h => h !== truth && !off.has(h)); rest.slice(1).forEach(h => off.add(h)); }
    await say(WRONG[leadKind(ids)][pick], 'Try another claim');
  }
}

async function evidence(key, truthName, ids) {
  const E = EVIDENCE[key], fit = E.good.filter(q => ids.includes(q[0])), good = fit[Math.floor(rnd() * fit.length)][1], all = shuffle([[good, null], ...E.bad]);
  const box = el('div', 'opts paper', `<h2>Which one is evidence for your claim?</h2>`); work.querySelectorAll('.banner').forEach(b => b.remove()); work.append(box);
  say(`You claim this was ${truthName}. All three of these are true, but only one is strong evidence.`);
  await new Promise(r => all.forEach(([t, why]) => { const b = el('button', 'opt', t); b.onclick = () => {
    if (why) { sfx.hmm(); b.disabled = true; b.classList.add('off'); say(why); return; }
    sfx.find(); b.classList.add('yes'); box.querySelectorAll('.opt').forEach(o => { o.disabled = true; }); learn('evidence'); r(); }; box.append(b); }));
}

/* ---------- a camera students steer ---------- */
// Every steerable picture uses a 2560 x 1440 map, whatever size the file is.
const FW = 2560, FH = 1440;
function steer({ src, small, total, word = 'Found', snow, paint, tap, hint, start }) {
  const cam = el('div', 'cam'), c = el('canvas'), ctx = c.getContext('2d'), pic = new Image(); pic.src = `art/${src}.webp`;
  c.tabIndex = 0; c.setAttribute('aria-label', 'Field camera. Use the arrow keys to look around, plus and minus to zoom, and Enter to tap the middle.');
  const ctl = el('div', 'ctl'), zo = el('button', 'sq', '&minus;'), zi = el('button', 'sq', '+'), zt = el('span', 'zoom'), left = el('div', 'left', `${word} 0 of ${total}`), map = el('div', 'map', '<i></i>');
  zo.setAttribute('aria-label', 'Zoom out'); zi.setAttribute('aria-label', 'Zoom in'); map.style.backgroundImage = `url(art/${small || src}.webp)`;
  const mini = el('div', 'zooms'); mini.append(zo, zt, zi); ctl.append(left, mini, map);
  const MIN = 1.25, MAX = 3.4, keys = new Set(), pts = new Map();
  let x = FW / 2, y = FH * .42, z = 1, tx = start[0], ty = start[1], tz = start[2], hold = null, misses = 0, quiet = performance.now(), lastT = quiet, moved = 0, pinch = 0, view = null, clock = 0;
  const api = { busy: false, cam, found(n, px, py) { left.textContent = `${word} ${n} of ${total}`; const d = el('b'); d.style.left = px / FW * 100 + '%'; d.style.top = py / FH * 100 + '%'; map.append(d); quiet = performance.now(); }, async glide(px, py, pz) { keys.clear(); hold = null; tx = px; ty = py; tz = pz; clamp(); await wait(REDUCED ? 150 : 950); }, zoom: () => tz, focus: () => c.focus({ preventScroll: true }), end() { cam.remove(); } };
  const pads = [['up', 0, -1, '▲', 'Look up'], ['down', 0, 1, '▼', 'Look down'], ['west', -1, 0, '◀', 'Look left'], ['east', 1, 0, '▶', 'Look right']].map(([k, dx, dy, s, name]) => { const b = el('button', 'pad ' + k, s); b.setAttribute('aria-label', name); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); hold = [dx, dy]; }; b.onpointerup = b.onpointercancel = () => { hold = null; }; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tx += dx * 260 / tz; ty += dy * 260 / tz; } }; return b; });
  cam.append(c, el('div', 'frame'), ...pads, ctl); work.append(cam);
  const flakes = Array.from({ length: REDUCED || !snow ? 0 : 70 }, () => [Math.random(), Math.random(), .35 + Math.random() * .65, Math.random() * 7]);
  function clamp() { tz = Math.min(MAX, Math.max(MIN, tz)); const w = FW / tz / 2, h = FH / tz / 2; tx = Math.min(FW - w, Math.max(w, tx)); ty = Math.min(FH - h, Math.max(h, ty)); }
  const zoomAt = (k, px = .5, py = .5) => { const old = tz; tz = Math.min(MAX, Math.max(MIN, tz * k)); tx += (px - .5) * FW * (1 / old - 1 / tz); ty += (py - .5) * FH * (1 / old - 1 / tz); clamp(); };
  zi.onclick = () => { if (!api.busy) { sfx.tap(); zoomAt(1.35); } }; zo.onclick = () => { if (!api.busy) { sfx.tap(); zoomAt(1 / 1.35); } };
  const place = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height]; };
  c.onpointerdown = e => { if (api.busy) return; c.setPointerCapture(e.pointerId); pts.set(e.pointerId, place(e)); if (pts.size === 1) moved = 0; else { moved = 1; const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } cam.classList.add('drag'); };
  c.onpointermove = e => {
    if (!pts.has(e.pointerId) || api.busy) return; const n = place(e), o = pts.get(e.pointerId); pts.set(e.pointerId, n);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > .01) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return; }
    const dx = n[0] - o[0], dy = n[1] - o[1]; moved += Math.hypot(dx, dy); tx -= dx * FW / tz; ty -= dy * FH / tz; clamp();
  };
  const look = (px, py) => {
    if (api.busy || !view) return; const ring = el('div', 'ring'); ring.style.left = px * 100 + '%'; ring.style.top = py * 100 + '%'; cam.append(ring); setTimeout(() => ring.remove(), 700);
    if (!tap(view[0] + px * view[2], view[1] + py * view[3], api)) { sfx.tap(); if (++misses % 4 === 0) { hint(); quiet = performance.now(); } }
  };
  c.onpointerup = c.onpointercancel = e => { if (!pts.has(e.pointerId)) return; const t = pts.size === 1 && moved < .012; pts.delete(e.pointerId); if (!pts.size) cam.classList.remove('drag'); if (t && e.type === 'pointerup') look(...place(e)); };
  c.addEventListener('wheel', e => { e.preventDefault(); if (!api.busy) zoomAt(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .0045), ...place(e)); }, { passive: false });
  const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const kd = e => { if (api.busy || $('#journal').open) return; if (dirs[e.key]) { keys.add(e.key); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoomAt(1.2); else if (e.key === '-') zoomAt(1 / 1.2); else if (e.key === 'Enter' && document.activeElement === c) look(.5, .5); };
  const ku = e => keys.delete(e.key); addEventListener('keydown', kd); addEventListener('keyup', ku);
  (function tick(now) {
    if (!cam.isConnected) { removeEventListener('keydown', kd); removeEventListener('keyup', ku); return; }
    const dt = Math.min(.05, Math.max(0, (now - lastT) / 1000)); lastT = now; clock += dt;
    if (!api.busy) { (hold ? [hold] : [...keys].map(k => dirs[k])).forEach(d => { tx += d[0] * dt * 1150 / tz; ty += d[1] * dt * 1150 / tz; }); clamp(); if (now - quiet > 45000) { hint(); quiet = now; } }
    const k = 1 - Math.exp(-dt * (pts.size ? 22 : 7)); x += (tx - x) * k; y += (ty - y) * k; z += (tz - z) * k;
    const q = c.getBoundingClientRect(), W = Math.min(2880, Math.round(q.width * Math.min(2, devicePixelRatio || 1))), H = Math.round(W * 9 / 16); if (W && c.width !== W) { c.width = W; c.height = H; }
    const vw = FW / z, vh = FH / z, sx = Math.min(FW - vw, Math.max(0, x - vw / 2)), sy = Math.min(FH - vh, Math.max(0, y - vh / 2));
    ctx.imageSmoothingQuality = 'high'; if (pic.naturalWidth) { const s = pic.naturalWidth / FW, t = pic.naturalHeight / FH; ctx.drawImage(pic, sx * s, sy * t, vw * s, vh * t, 0, 0, W, H); }
    if (paint) { ctx.save(); ctx.scale(W / vw, W / vw); ctx.translate(-sx, -sy); paint(ctx, clock); ctx.restore(); }
    ctx.fillStyle = '#ffffffd0'; for (const f of flakes) { f[3] += dt; f[1] = (f[1] + dt * .1 * f[2]) % 1; const px = ((f[0] + Math.sin(f[3]) * .006 - sx / FW * z * f[2] * .35) % 1 + 1) % 1, py = ((f[1] - sy / FH * z * f[2] * .35) % 1 + 1) % 1; ctx.beginPath(); ctx.arc(px * W, py * H, W * .0019 * f[2] * Math.sqrt(z), 0, 7); ctx.fill(); }
    zt.textContent = z.toFixed(1) + '×'; map.firstChild.style.cssText = `left:${sx / FW * 100}%;top:${sy / FH * 100}%;width:${vw / FW * 100}%;height:${vh / FH * 100}%`;
    view = [sx, sy, vw, vh]; requestAnimationFrame(tick);
  })(performance.now());
  return api;
}

// Prospecting in the Arctic. x and y mark the middle of each fossil, r is how close a tap must be.
const FIELD = [{ id: 'jaw', x: 1105, y: 1055, r: 130 }, { id: 'stump', x: 1760, y: 910, r: 150 }, { id: 'leaf', x: 1905, y: 1195, r: 115 }, { id: 'shell', x: 300, y: 1095, r: 115 }];
const FIELD_HINT = { jaw: 'Try near the river bank. Look for a row of little points.', stump: 'Look for something tall that does not match the round rocks.', leaf: 'Check the flat grey rocks. One has a pattern on it.', shell: 'Look across the river, on the pebbles. Find a shape made of many flat plates.' };
function fieldCamera() {
  return new Promise(done => {
    const got = new Set();
    steer({ src: 'field', small: 'field_s', total: FIELD.length, snow: true, start: [FW * .47, FH * .62, 1.7], hint: () => { const f = FIELD.find(f => !got.has(f.id)); if (f) say(FIELD_HINT[f.id]); },
      tap(wx, wy, api) {
        const hit = FIELD.find(f => Math.hypot(wx - f.x, wy - f.y) < f.r); if (!hit) return false;
        if (got.has(hit.id)) { toast('You already found that one'); return true; }
        (async () => { api.busy = true; got.add(hit.id); api.found(got.size, hit.x, hit.y); const back = api.zoom(); await api.glide(hit.x, hit.y, 3.1); await showFind(hit.id); learn('observe', 'fossil'); if (got.size === FIELD.length) return done(); await api.glide(hit.x, hit.y, Math.min(back, 2.2)); api.busy = false; api.focus(); })(); return true;
      } });
  });
}

// Prospecting: broken bits roll downhill or wash down a river, so follow them back to where they came from.
const ARIZONA = { src: 'desert', bit: 'wood', trail: [[470, 1150], [900, 1060], [1290, 950], [1610, 830]], source: [1880, 700], start: [560, 1060, 1.8], lost: ['Look at the sand for a small brown piece with wood lines in it.', 'Pieces roll downhill. Look a little higher up and to the right for the next one.', 'The pieces stop near the bottom of the rocks. Look for a lump that sparkles.'], first: 'A broken piece of stone wood! Rain washes pieces downhill. So which way should you look for the rest?', more: 'Another one. Keep following them up the slope.', all: 'The trail of pieces stops here! That means the rest is close. Tap the place they came from.', wait: 'Interesting lump! First mark all the loose pieces, so none of them get lost.', end: 'You found the source, just like a real fossil hunter. Time to dig.' };
function followTrail(o = ARIZONA) {
  const TRAIL = o.trail, SOURCE = o.source;
  return new Promise(async done => {
    const wood = new Image(); wood.src = fossilSrc(o.bit); try { await wood.decode(); } catch (e) {}
    const bits = TRAIL.map((p, i) => { const c = el('canvas'); c.width = c.height = 120; const g = c.getContext('2d'), a = i * 1.7; g.translate(60, 60); g.rotate(a); g.beginPath(); [[-46, -14], [-18, -34], [30, -24], [48, 6], [14, 30], [-32, 22]].forEach(([x, y]) => g.lineTo(x * (.85 + (i % 3) * .1), y)); g.closePath(); g.clip(); const n = wood.naturalWidth || 560, m = wood.naturalHeight || 560, z = Math.min(n, m) * .4; g.drawImage(wood, n * (.02 + i * .05), m * .28, z, z, -60, -60, 120, 120); g.fillStyle = '#3a1f0c40'; g.fillRect(-60, -60, 120, 120); return c; });
    const got = new Set(); let ready = false;
    steer({ src: o.src, total: TRAIL.length + 1, word: 'Trail', start: o.start,
      hint: () => say(o.lost[ready ? 2 : got.size ? 1 : 0]),
      paint(g, t) {
        TRAIL.forEach(([x, y], i) => { const s = (92 - i * 9) * (o.size || 1); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x + 3, y + s * .2, s * .42, s * .14, 0, 0, 7); g.fill(); g.drawImage(bits[i], x - s / 2, y - s / 2 * .72, s, s * .72); if (got.has(i)) { g.strokeStyle = '#f2b33d'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, s * .62, 0, 7); g.stroke(); } });
        const [x, y] = SOURCE; g.save(); g.translate(x, y); g.rotate(-.12); g.fillStyle = '#3a1d1070'; g.beginPath(); g.ellipse(-4, 15, 70, 10, 0, 0, 7); g.fill(); g.save(); g.beginPath(); g.moveTo(-62, 15); for (let q = 0; q <= 12; q++) { const a = Math.PI + q / 12 * Math.PI; g.lineTo(Math.cos(a) * (61 + (q % 3) * 2), 10 + Math.sin(a) * (44 + (q % 2) * 3)); } g.lineTo(62, 15); g.lineTo(34, 11); g.lineTo(8, 16); g.lineTo(-26, 12); g.closePath(); g.clip(); const n = wood.naturalWidth || 560, m = wood.naturalHeight || 560; g.drawImage(wood, n * .06, m * .2, n * .88, m * .55, -66, -38, 132, 62); g.fillStyle = '#3a1f0c55'; g.fillRect(-70, -40, 140, 70); g.restore(); g.restore();
        if (ready) { const k = .5 + .5 * Math.sin(t * 3.2); g.strokeStyle = `rgba(255,214,120,${.5 + k * .5})`; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 92 + k * 10, 0, 7); g.stroke(); }
      },
      tap(wx, wy, api) {
        const i = TRAIL.findIndex(([x, y]) => Math.hypot(wx - x, wy - y) < 90);
        if (i >= 0) { if (got.has(i)) { toast('You already marked that piece'); return true; } got.add(i); sfx.find(); api.found(got.size, ...TRAIL[i]); ready = got.size === TRAIL.length;
          say(ready ? o.all : got.size === 1 ? o.first : o.more); return true; }
        if (Math.hypot(wx - SOURCE[0], wy - SOURCE[1]) < 130) { if (!ready) { say(o.wait); return true; } (async () => { api.busy = true; api.found(got.size + 1, ...SOURCE); sfx.win(); await api.glide(...SOURCE, 3.2); await say(o.end, 'Get my tools'); done(); })(); return true; }
        return false;
      } });
  });
}

/* ---------- the long expeditions live in kansas.js and colorado.js ---------- */
let usedStep = false;
function expedition(make, n) {
  const q = new URLSearchParams(location.search), from = !usedStep && +q.get('task') === n && +q.get('step'); usedStep = true;
  return make({ el, say, clear, bg, setFx, work, shuffle, wait, sfx, scrape, save, state: () => S, dig, jacket, claimScene, livingScene, showFind, followTrail, fossilSrc, sheet, pressed, cover, learn, toast, REDUCED, FOSSILS, HABITATS, TOOL, DIGW, coach, place, speak, preload, reseed: seedFor, sub: setSub })(from ? from - 1 : null);
}

/* ---------- the eight story tasks ---------- */
const run = [
  async function firstLook() {
    bg('polar'); setFx('snow');
    await say('Welcome to Ellesmere Island. It is so cold here that no trees can grow. But our team keeps finding strange things in the rocks.', 'What things?');
    await say('You tell me! Scientists start by walking slowly and searching the ground. Steer the field camera and tap anything that looks like it came from a living thing. There are four.', 'Start searching');
    say('Drag the picture to look around. Zoom in to <b>observe</b> something up close, then tap it.');
    await fieldCamera(); clear(); setFx('snow');
    await say('Pointed teeth, a shell, a leaf, and a tree stump, all turned to stone. Those are <b>fossils</b>. But this place is covered in snow! Something does not add up.', 'Next');
  },
  async function seeOrClaim() {
    bg('polar'); setFx('snow');
    await say('Scientists keep two things apart. What you can <b>observe</b> is right in front of you. A <b>claim</b> is an idea about it. Let’s sort some notes.', 'Ready');
    learn('claim');
    const see = shuffle(SEE_OR_CLAIM.filter(q => q[1] === 'see')).slice(0, 3), cl = shuffle(SEE_OR_CLAIM.filter(q => q[1] === 'claim')).slice(0, 3), set = shuffle([...see, ...cl]);
    for (let i = 0; i < set.length; i++) {
      const [text, kind, why] = set[i]; clear(); setFx('snow');
      const box = el('div', 'opts paper', `<div class="count">Note ${i + 1} of ${set.length}</div><div class="bigsay">${text}</div>`), bins = el('div', 'bins'); box.append(bins); work.append(box);
      say(text);
      await new Promise(r => [['see', 'I can observe it'], ['claim', 'It is a claim']].forEach(([k, label]) => { const b = el('button', '', label); b.onclick = () => {
        if (k === kind) { sfx.find(); bins.querySelectorAll('button').forEach(x => { x.disabled = true; }); b.style.background = 'var(--moss)'; say(kind === 'see' ? 'Yes. You can check that with your own eyes.' : 'Yes. That is an idea, so it needs proof.', 'Next').then(r); }
        else { sfx.hmm(); say(why); } }; bins.append(b); }));
    }
    clear(); await say('You have a good eye. Before we make a claim about this frozen place, let’s train at some other dig sites.', 'To the quarry');
  },
  async function practiceDig() {
    bg('quarry'); setFx('dust'); const pair = shuffle(Object.keys(GROUPS)).slice(0, 2);
    await say('This is a <b>quarry</b>, a deep pit where rock is dug out. This one is only a <b>model</b>. I hid the fossils so you can practice with real tools.', 'Show me the tools');
    learn('quarry', 'model');
    for (let n = 0; n < 2; n++) {
      const hab = pair[n], ids = shuffle(GROUPS[hab]).slice(0, 2); clear(); bg('quarry'); setFx('dust');
      const y = n ? 30 : 60;
      say(n ? 'Now dig in the layer above it. Chisel first, then brush.' : 'Start with the bottom layer. Tap with the <b>chisel</b> to break hard rock. When you get close to the fossil, switch to the <b>brush</b>.');
      await dig('quarry', ids.map((id, k) => ({ id, x: (k ? 65 : 29) - DIGW[id] / 2, y: y + (12 - DIGW[id]) * 8 / 9, w: DIGW[id] })), [{ text: n ? 'Layer 2' : 'Layer 1', x: 3, y: y + 8 }]);
      learn('trait', 'habitat');
      await claimScene({ ids, truth: hab, home: 'quarry', ask: n ? 'Use the <b>traits</b> again. What was this <b>habitat</b> like?' : 'Look at each fossil’s <b>traits</b>. What <b>habitat</b> did these living things need? Make a claim, and we will see how it looks.' });
      await evidence(hab, phrase(hab), ids); await say(n ? 'Two layers, two habitats, one place. You are ready for a real dig.' : 'That is how it works: a claim, then evidence.', n ? 'Choose a dig' : 'Next layer');
    }
  },
  async function kansas() { return expedition(kansasExpedition, 4); },
  async function colorado() { return expedition(coloradoExpedition, 5); },
  async function arizona() {
    bg('desert'); setFx('dust');
    await say('This is the Painted Desert in Arizona. It is hot, dry, and dusty. A hiker says the rocks here look like firewood.', 'Firewood?');
    learn('desert'); clear(); say('Search the ground for small broken pieces. Drag to look around, then tap what you find.');
    await followTrail(); clear(); bg('ground'); say('Kneel down and look closely at the ground. Chisel away the hard rock, then brush off the dust.');
    await dig('ground', [{ id: 'wood', x: 21, y: 27, w: 19 }, { id: 'fern', x: 60, y: 42, w: 10.5 }]);
    await claimScene({ ids: ['wood', 'fern'], truth: 'forest', home: 'ground', ask: 'Here is a log made of stone, and a fern. What was this place like when they were alive?' });
    await evidence('forest', 'a forest', ['wood']);
    await say('This dry desert was a green, rainy forest more than 200 million years ago. Places can change that much.', 'Next');
  },
  async function mystery() {
    bg('quarry'); setFx('dust');
    await say('Uh-oh. A box of fossils fell over and the labels came off. They all came from our model quarry.', 'I can fix it');
    await sortFossils(5); clear(); await say('Every fossil is back where it belongs, and you did it with traits. Now it is time to go back to the Arctic.', 'Back to the snow');
  },
  async function finale() {
    bg('polar'); setFx('snow');
    await say('We are back on Ellesmere Island. You found these four fossils in the frozen ground. You know how to use them now.', 'Make a claim');
    const ids = ['jaw', 'shell', 'leaf', 'stump'];
    learn('polar');
    await claimScene({ ids, truth: 'forest', home: 'polar', key: 'ellesmere', ask: 'It is a <b>polar habitat</b> today. What was it when these things were alive?', title: 'Your claim' });
    clear(); bg('forest'); await buildProof(); clear(); $('#radio').hidden = true;
    await film('thaw', 16, [[0, 'This is the frozen island today.'], [4.2, 'Now go back about 50 million years.'], [8.6, 'The ice is gone. Tall trees fill the valley.'], [12.2, 'The frozen land was once a forest.']], ['polar', 'forest', 'forest']);
    S.done = true; save();
  }
];
const phrase = h => ({ ocean: 'an ocean', forest: 'a forest', grassland: 'a grassland' })[h];

async function sortFossils(n) {
  const habs = shuffle(['ocean', 'forest', 'grassland']);
  const pool = shuffle([...MYSTERY.ocean, ...MYSTERY.forest, ...MYSTERY.grassland]); let set = [];
  habs.forEach(h => set.push(pool.find(id => MYSTERY[h].includes(id)))); set = shuffle([...set, ...pool.filter(i => !set.includes(i)).slice(0, n - 3)]);
  const pos = ['0 0', '0 47%', '0 84%'];
  for (let i = 0; i < set.length; i++) {
    clear(); bg('quarry'); const id = set[i], f = FOSSILS[id]; let miss = 0;
    const card = el('div', 'mystery paper', `<div class="count">Mystery fossil ${i + 1} of ${set.length}</div><div class="pic"><img src="${fossilSrc(id)}" alt="${f.name}"></div><h2>${f.name}</h2><p>${f.look.join('. ')}.</p>`);
    const wall = el('div', 'wall'); work.append(card, wall); say(i ? 'Which layer does this one belong in?' : 'Match its traits to a layer. Each layer shows fossils we already know.');
    await new Promise(r => habs.forEach((h, k) => {
      const b = el('button', 'layer', `<b>${HABITATS[h].name} layer</b>${GROUPS[h].slice(0, 2).map(x => `<img src="${fossilSrc(x)}" alt="${FOSSILS[x].name}">`).join('')}`);
      b.style.backgroundImage = 'url(art/quarry.webp)'; b.style.backgroundSize = '130% 330%'; b.style.backgroundPosition = pos[k];
      b.onclick = () => {
        if (MYSTERY[h].includes(id)) { sfx.find(); logFind(id); wall.querySelectorAll('button').forEach(x => { x.disabled = true; }); b.style.boxShadow = 'inset 0 0 0 .25em var(--sun)'; say(`It fits with the ${HABITATS[h].name.toLowerCase()} fossils.`, i === set.length - 1 ? 'Done' : 'Next fossil').then(r); }
        else { sfx.hmm(); miss++; say(miss === 1 ? `Check its traits again. ${MYSTERY_HINT[id]}` : `It does not match the ${HABITATS[h].name.toLowerCase()} fossils. ${MYSTERY_HINT[id]}`); if (miss > 1) b.disabled = true; }
      }; wall.append(b);
    }));
  }
}

async function buildProof() {
  const good = ['The stone stump still has roots in the ground', 'A leaf left its print in the rock', 'The jaw is from an animal that needs warm weather'];
  const bad = [['There is snow there today', 'That tells us about today. We need something from the past.'], ['The fossils are hard to reach', 'That is true, but it does not tell us about the old habitat.']];
  const all = shuffle([...shuffle(good).slice(0, 3).map(t => [t, null]), ...bad]), chosen = new Set();
  const box = el('div', 'opts paper', '<h2>I claim this frozen land was once a forest. My evidence is:</h2>'); box.classList.add('tight'); work.append(box);
  say('Pick the <b>two</b> strongest pieces of evidence for your report.'); learn('evidence');
  await new Promise(r => all.forEach(([t, why]) => { const b = el('button', 'opt', t); b.onclick = () => {
    if (why) { sfx.hmm(); b.disabled = true; b.classList.add('off'); say(why); return; }
    b.classList.add('yes'); b.disabled = true; chosen.add(t); sfx.find();
    if (chosen.size === 2) { box.querySelectorAll('.opt').forEach(o => { o.disabled = true; }); S.proof = [...chosen]; save(); r(); } else say('Strong choice. Now pick one more.'); }; box.append(b); }));
  await say('That is a claim with evidence behind it. Now let’s turn back time and see it.', 'Turn back time');
}

/* ---------- bonus tasks ---------- */
const BONUS = [
  ['words', 'Word Trail', 'Match 8 words to their meanings.', async () => {
    const ids = shuffle(Object.keys(WORDS)).slice(0, 8); bg('desert'); setFx('dust');
    for (let i = 0; i < ids.length; i++) {
      clear(); const id = ids[i], [w, d] = WORDS[id], opts = shuffle([id, ...shuffle(Object.keys(WORDS).filter(k => k !== id)).slice(0, 2)]);
      const box = el('div', 'opts paper', `<div class="count">Word ${i + 1} of ${ids.length}</div><h2>${d}</h2>`); work.append(box); say('Which word means this?'); spoken = d; if (S.voice) speak(d);
      await new Promise(r => opts.forEach(o => { const b = el('button', 'opt', WORDS[o][0]); b.onclick = () => { if (o === id) { sfx.find(); b.classList.add('yes'); box.querySelectorAll('.opt').forEach(x => { x.disabled = true; }); setTimeout(r, 750); } else { sfx.hmm(); b.disabled = true; b.classList.add('off'); say(`<b>${WORDS[o][0]}</b> means something else: ${WORDS[o][1].charAt(0).toLowerCase() + WORDS[o][1].slice(1)} Read the meaning on the card again.`); } }; box.append(b); }));
    }
  }],
  ['sort', 'Lost Labels', 'Sort 7 more mystery fossils.', async () => { bg('quarry'); setFx('dust'); await sortFossils(7); }],
  ['check', 'Check the Claim', 'Find the fossil that shows a claim is wrong.', async () => {
    const set = shuffle(CHECK_CLAIMS).slice(0, 4);
    for (let i = 0; i < set.length; i++) {
      const q = set[i]; clear(); bg(q.hab); setFx(HABITATS[q.hab].fx);
      work.append(el('div', 'banner', `“${q.claim}”`)); const shelf = el('div', 'shelf'); shelf.style.top = '29%'; work.append(shelf); say('Another team made this claim. Tap the fossil that shows it cannot be right.');
      await new Promise(r => shuffle(q.items).forEach(id => { const c = el('button', 'chip', `<img src="${fossilSrc(id)}" alt="">${FOSSILS[id].name}`); c.style.width = '13em'; c.querySelector('img').style.height = '9em'; c.onclick = () => { if (id === q.pick) { sfx.find(); shelf.querySelectorAll('button').forEach(x => { x.disabled = true; }); c.style.borderColor = 'var(--sun)'; say(q.why, i === set.length - 1 ? 'Done' : 'Next claim').then(r); } else { sfx.hmm(); say(q.hint); } }; shelf.append(c); }));
    }
  }]
];

/* ---------- menus ---------- */
function sheet(html) { cover.replaceChildren(); const s = el('div', 'sheet'), d = el('div', 'paper', html); s.append(d); cover.append(s); return d; }
const pressed = (root, sel) => new Promise(r => root.querySelectorAll(sel).forEach(b => { if (b.classList.contains('go')) lockWhileTalking(b, spoken); b.addEventListener('click', () => { if (locked(b)) return nudgeLocked(b); sfx.tap(); r(b.dataset.go); }); }));

// The middle three parts (3 Kansas, 4 Colorado, 5 Arizona) can be done in almost any order. S.order remembers the choice.
const STATES = { wy: [[45, -111.05], [45, -104.05], [41, -104.05], [41, -111.05]], ut: [[42, -114.05], [42, -111.05], [41, -111.05], [41, -109.05], [37, -109.05], [37, -114.05]], nm: [[37, -109.05], [37, -103], [32, -103.06], [32, -106.62], [31.78, -106.53], [31.78, -108.2], [31.33, -108.2], [31.33, -109.05]], ne: [[43, -104.05], [43, -98.5], [42.5, -96.5], [41, -95.9], [40, -95.3], [40, -102.05], [41, -102.05], [41, -104.05]], ok: [[37, -103], [37, -94.43], [35.4, -94.43], [33.64, -94.48], [33.9, -97], [34.2, -99.2], [34.56, -100], [36.5, -100], [36.5, -103]], 4: [[41, -109.05], [41, -102.05], [37, -102.05], [37, -109.05]], 3: [[40, -102.05], [40, -95.3], [39.1, -94.61], [37, -94.62], [37, -102.05]], 5: [[37, -114.05], [37, -109.05], [31.33, -109.05], [31.33, -111.07], [32.49, -114.81], [32.72, -114.72], [34.3, -114.14], [35, -114.63], [36.1, -114.75], [36.2, -114.05]] };
const DIGS = { 3: ['Kansas', 38.4, -98.4, 'grassland', 'One wall, three lost worlds'], 4: ['Colorado', 39.1, -105.6, 'river', 'You are the lead scientist'], 5: ['Arizona', 34.6, -111.7, 'desert', 'Stone logs in the desert'] };
async function chooseDig() {
  clear(); bg('quarry'); setFx(''); hud('Choose a Dig', 'United States', S.task); const X = lo => (lo + 117.5) / 26.5 * 1600, Y = la => (42.6 - la) / 12.2 * 900;
  const shape = k => 'M' + STATES[k].map(([la, lo]) => `${X(lo).toFixed(0)} ${Y(la).toFixed(0)}`).join('L') + 'Z', been = S.order, open = k => k !== 4 || been.includes(3);
  const box = el('div', 'cmap usa', `<svg viewBox="0 0 1600 900" aria-hidden="true"><rect width="1600" height="900" fill="#cfc7a4"/>${Object.keys(STATES).map(k => `<path d="${shape(k)}" fill="${been.includes(+k) ? '#9db58c' : DIGS[k] ? '#f0dfa8' : '#dcd5b6'}" stroke="#8a7f5f" stroke-width="${DIGS[k] ? 6 : 3}" stroke-linejoin="round"/>`).join('')}</svg>`); work.append(box);
  say(been.length === 0 ? 'You are ready for real digs. You get to choose where to go first!' : been.length === 1 ? 'Your work is saved. Where do you want to dig next?' : 'One more dig, and then we go back to the Arctic.');
  return new Promise(r => {
    Object.keys(DIGS).map(Number).forEach(k => { const [n, la, lo, pic, line] = DIGS[k], done = been.includes(k), b = el('button', 'digcard' + (done ? ' done' : open(k) ? '' : ' shut'), `<img src="art/${pic}.webp" alt=""><b>${n}</b><span>${done ? 'Finished!' : open(k) ? line : 'Opens after Kansas'}</span>`); b.style.left = X(lo) / 16 + '%'; b.style.top = Y(la) / 9 + '%'; b.disabled = done; b.onclick = () => { if (!open(k)) { sfx.hmm(); say('You will compare Colorado with Kansas, so finish the Kansas dig first.'); return; } sfx.find(); r(k); }; box.append(b); });
    if (been.length) { const q = el('button', 'quiet stopbtn', 'Stop for today'); q.onclick = () => { sfx.tap(); r('stop'); }; box.append(q); }
  });
}
async function realPage() {
  $('#radio').hidden = true; clear(); bg('forest'); setFx('motes');
  const li = a => a.map(x => `<li>${x}</li>`).join('');
  const d = sheet(`<h2>What’s real?</h2><div class="two"><div><h3>This is true</h3><ul>${li(REAL.true)}</ul></div><div><h3>We made this up</h3><ul>${li(REAL.made)}</ul></div></div><p class="wonder"><b>Wonder about this:</b> ${REAL.wonder}</p><div class="acts"><button class="go" data-go="x">Finish the dig</button><button class="quiet" data-say>Read to me</button></div>`);
  d.classList.add('wide'); d.querySelector('[data-say]').onclick = () => speak(`These things are true. ${REAL.true.join(' ')} We made these things up. ${REAL.made.join(' ')} Wonder about this. ${REAL.wonder}`, true);
  await pressed(d, '[data-go]'); cover.replaceChildren();
}
async function finish() {
  for (;;) {
    $('#radio').hidden = true; $('#hud').hidden = true; clear(); bg('forest'); setFx('motes');
    const d = sheet(`<h2>You finished The Dig!</h2><p>You proved that a frozen island was once a forest. You know ${S.words.length} of ${Object.keys(WORDS).length} words and logged ${S.finds.length} fossils.</p><div class="bonus">${BONUS.map((b, i) => `<button data-go="b${i}"><b>${b[1]}</b>${b[2]}${S.bonus[b[0]] ? '<span class="got">Finished. Play again?</span>' : ''}</button>`).join('')}</div><div class="acts"><button class="go" data-go="journal">Open my journal</button><button class="quiet" data-go="real">What’s real?</button><button class="quiet" data-go="again">Play again with new puzzles</button></div>`);
    const g = await pressed(d, '[data-go]');
    if (g === 'journal') { openJournal(); await new Promise(r => $('#journal').addEventListener('close', r, { once: true })); continue; }
    cover.replaceChildren();
    if (g === 'real') { await realPage(); continue; }
    if (g === 'again') { const keep = { voice: S.voice, words: S.words, finds: S.finds, bonus: S.bonus }; S = Object.assign(fresh(), keep); save(); return play(0); }
    const b = BONUS[+g[1]]; seedFor(Date.now() % 1e6); hud(b[1], 'Bonus'); await b[3](); S.bonus[b[0]] = true; save(); sfx.win();
  }
}

function openJournal() {
  const j = $('#journal'); if (j.open) return; if (window.speechSynthesis) speechSynthesis.cancel();
  j.innerHTML = `<header><h2>Field journal</h2><button class="quiet" id="jPrint">Print</button><button class="go" id="jClose">Close</button></header><div class="words"></div>${S.finds.length ? '<h3>Fossils you logged</h3><div class="notes"></div>' : ''}`;
  Object.keys(WORDS).forEach(id => { const [w, d] = WORDS[id], has = S.words.includes(id), b = el('button', 'w' + (has ? '' : ' no'), has ? `<b>${w}</b>${d}` : '<b>?</b>Not found yet'); if (has) b.onclick = () => speak(`${w}. ${d}`, true); else b.disabled = true; j.querySelector('.words').append(b); });
  if (S.finds.length) S.finds.forEach(id => j.querySelector('.notes').append(el('figure', '', `<img src="${fossilSrc(id)}" alt=""><figcaption>${FOSSILS[id].name}</figcaption>`)));
  REPORTS.forEach(([place, slot, rows]) => { const reps = reportsFor(slot, rows); if (!reps.length) return; j.append(el('h3', '', `My ${place} reports`)); reps.forEach(r => j.append(el('div', 'rep', `<b>I claim the ${r.layer} was once ${r.was}.</b> My evidence: ${r.ev.map(low1).join(', and ')}. This fits because ${low1(r.why)}.`))); if (S[slot].own) j.append(el('div', 'rep', `<b>In my own words:</b> Northern Colorado was not always a grassland. I know because ${safe(S[slot].own)}`)); });
  j.querySelector('#jClose').onclick = () => j.close(); j.querySelector('#jPrint').onclick = printJournal; j.showModal();
}
$('#btnJournal').onclick = () => { sfx.tap(); openJournal(); };
const low1 = t => t.charAt(0).toLowerCase() + t.slice(1);
const safe = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const REPORTS = [['Kansas', 'k', [['low', 'bottom layer', 'a forest'], ['mid', 'middle layer', 'an ocean'], ['top', 'top layer', 'a grassland']]], ['Colorado', 'c', [['sea', 'shale near Loveland', 'an ocean'], ['road', 'road cut near Brighton', 'a forest'], ['river', 'riverbank near Milliken', 'a grassland']]]];
const reportsFor = (slot, rows) => rows.filter(q => S[slot] && S[slot].claims && S[slot].claims[q[0]]).map(q => ({ layer: q[1], was: q[2], ...S[slot].claims[q[0]] }));
function printJournal() {
  const lines = n => '<div class="line"></div>'.repeat(n);
  $('#print').innerHTML = `<h1>Mystery in the Ice: Field Journal</h1><div class="name"><span>Name ______________________________</span><span>Date ______________</span></div><table><tr><th>Word</th><th>What it means</th><th class="draw">Draw it or use it</th></tr>${Object.values(WORDS).map(([w, d]) => `<tr><td><b>${w}</b></td><td>${d}</td><td></td></tr>`).join('')}</table><div class="brk"></div><h1>My report</h1><div class="name"><span>Name ______________________________</span><span>Date ______________</span></div><h2>My claim: What was Ellesmere Island like long ago?</h2>${lines(3)}<h2>My evidence: Which fossils help show this?</h2>${lines(6)}<h2>How the evidence fits my claim</h2>${lines(6)}`;
  REPORTS.forEach(([place, slot, rows]) => { const reps = reportsFor(slot, rows); if (reps.length) $('#print').insertAdjacentHTML('beforeend', `<div class="brk"></div><h1>My ${place} reports</h1><div class="name"><span>Name ______________________________</span><span>Date ______________</span></div>${reps.map(r => `<h2>The ${r.layer}</h2><p><b>My claim:</b> This ${slot === 'k' ? 'layer' : 'place'} was once ${r.was}.</p><p><b>My evidence:</b> ${r.ev.join('. ')}.</p><p><b>It fits because:</b> ${low1(r.why)}.</p>`).join('')}${slot === 'c' ? `<h2>In my own words</h2><p>Northern Colorado was not always a grassland. I know because ${S.c.own ? safe(S.c.own) : ''}</p>${S.c.own ? '' : lines(3)}` : ''}<h2>How did ${place} change? Draw all three habitats in order, oldest first.</h2><table class="three"><tr><td></td><td></td><td></td></tr></table>`); });
  window.print();
}

/* ---------- running the game ---------- */
async function play(from) {
  for (let n = from; n < run.length; n++) {
    S.task = n; save(); clear(); cover.replaceChildren(); let k = n;
    if (n >= 3 && n <= 5) { if (!S.order[n - 3]) { const pick = await chooseDig(); if (pick === 'stop') return title(); S.order[n - 3] = pick; save(); } k = S.order[n - 3]; clear(); }
    seedFor(k + 1); place(''); hud(TASKS[k][0], TASKS[k][1], n); if (await run[k]() === 'stop') return title();
  }
  S.task = run.length; save(); await realPage(); await finish();
}
async function title() {
  place('');
  clear(); $('#hud').hidden = true; $('#radio').hidden = true; bg('polar'); setFx('snow'); spoken = '';
  const going = S.task > 0 && !S.done;
  cover.replaceChildren(); const t = el('div', 'title', `<h1>Mystery in the Ice</h1><p class="sub">Chapter 1: The Dig. Strange things are turning up in the frozen Arctic, and they should not be there.</p><div class="acts">${S.done ? '<button class="go" data-go="end">Back to my dig</button>' : going ? `<button class="go" data-go="on">Keep digging</button>` : '<button class="go" data-go="new">Start the dig</button>'}${going ? '<button class="quiet" data-go="new">Start over</button>' : ''}<button class="quiet" id="tVoice"></button></div>`);
  cover.append(t); const tv = t.querySelector('#tVoice'), show = () => { tv.textContent = S.voice ? 'Read to me: on' : 'Read to me: off'; tv.setAttribute('aria-pressed', S.voice); }; show(); tv.onclick = () => { S.voice = !S.voice; save(); show(); if (S.voice) speak('I will read to you.'); };
  const g = await pressed(t, '[data-go]'); ac();
  if (g === 'end') { cover.replaceChildren(); return finish(); }
  if (g === 'new') { const v = S.voice; S = fresh(); S.voice = v; save(); cover.replaceChildren(); await film('open', 20, [[.6, 'Far up in the Arctic, the ground stays frozen.'], [5.4, 'No trees grow here. No alligators swim here.'], [10.2, 'But something is hiding in these rocks.'], [14.8, 'Your team needs you to find out what happened.']], ['polar', 'polar']); return play(0); }
  return play(Math.min(S.task, run.length - 1));
}

preload(['polar', 'forest', 'quarry', 'ocean', 'grassland', 'desert', 'field', 'ground'].map(n => `art/${n}.webp`));
preload(Object.keys(FOSSILS).map(fossilSrc)); preload(Object.keys(SIZE).map(liveSrc));
// Teachers: add ?task=1 to ?task=8 to the address to open any part (4 Kansas, 5 Colorado, 6 Arizona), or ?task=end for the last page.
// Inside Kansas, add &step=1 to &step=15 as well (example: ?task=4&step=6 opens the lab). Colorado is ?task=5 with &step=1 to &step=12.
const jump = new URLSearchParams(location.search).get('task');
if (jump === 'end') { S.done = true; S.task = run.length; finish(); } else if (jump >= 1 && jump <= 8) { if (jump > 3) S.order = [3, 4, 5]; play(+jump - 1); } else title();
})();
