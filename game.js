(() => {
'use strict';
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const work = $('#work'), props = $('#props'), cover = $('#cover');
const REDUCED = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- saving ---------- */
const KEY = 'frozen-forest-dig-1';
const fresh = () => ({ task: 0, words: [], finds: [], bonus: {}, done: false, voice: false, seed: Math.floor(Math.random() * 1e9) });
let S = fresh();
try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw && Array.isArray(raw.words)) S = Object.assign(fresh(), raw); } catch (e) {}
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
let spoken = '';
function speak(text, force) {
  spoken = text;
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  if (!force && !S.voice) return;
  const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ''));
  u.rate = .93; u.lang = 'en-US';
  const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)US/i.test(v.lang));
  const v = vs.find(v => /natural|google us/i.test(v.name)) || vs[0]; if (v) u.voice = v;
  speechSynthesis.speak(u);
}
$('#btnSpeak').onclick = () => speak(spoken, true);
$('#btnVoice').onclick = () => { S.voice = !S.voice; save(); showVoice(); if (S.voice) speak(spoken); else if (window.speechSynthesis) speechSynthesis.cancel(); };
const showVoice = () => { $('#btnVoice').setAttribute('aria-pressed', S.voice); $('#btnVoice').textContent = S.voice ? 'Reading on' : 'Read to me'; };

/* ---------- pictures ---------- */
let bgOn = 'A', bgName = '';
function bg(name) {
  if (bgName === name) return; bgName = name;
  const nextId = bgOn === 'A' ? 'B' : 'A', n = $('#bg' + nextId), o = $('#bg' + bgOn);
  n.style.backgroundImage = `url(art/${name}.webp)`; n.classList.add('on'); o.classList.remove('on'); bgOn = nextId;
}
const fossilSrc = id => `art/f_${id}.webp`;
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
  ['Practice Dig', 'The model quarry'], ['The Kansas Dig', 'Kansas, United States'],
  ['The Arizona Dig', 'Arizona, United States'], ['Mystery Fossils', 'The model quarry'],
  ['Back to the Arctic', 'Ellesmere Island, the Arctic']
];
function clear() { work.replaceChildren(); props.replaceChildren(); props.className = ''; }
function hud(title, sub, n) {
  $('#hud').hidden = false; $('#hudTitle').textContent = title; $('#hudSub').textContent = sub;
  $('#pips').replaceChildren(...TASKS.map((t, i) => { const li = el('li', n == null ? (i < S.task ? 'done' : '') : i < n ? 'done' : i === n ? 'now' : ''); li.setAttribute('aria-label', t[0]); return li; }));
  $('#jcount').textContent = S.words.length; showVoice();
}
/* Base Camp speaks. With a button label it waits for the button; without one it just shows. */
let pending = null;
function say(text, label) {
  $('#radio').hidden = false; $('#radioText').innerHTML = ' ' + text; speak(text); sfx.radio();
  const b = $('#btnNext'); b.hidden = !label; pending = null;
  if (!label) return Promise.resolve();
  b.textContent = label;
  return new Promise(r => { pending = r; b.onclick = () => { if (pending !== r) return; pending = null; sfx.tap(); b.hidden = true; r(); }; });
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
  if (S.voice) speak(`${f.name}. ${f.look.join('. ')}.`);
  return new Promise(r => { b.onclick = () => { sfx.tap(); card.remove(); r(); }; b.focus({ preventScroll: true }); });
}
function peek(id) { const f = FOSSILS[id]; return showFind(id, 'Got it'); }

/* ---------- digging ---------- */
// spots: [{id,x,y,w}] in % of the stage. The rock on top is a copy of the background that rubs away.
function dig(bgFile, spots, tags = []) {
  return new Promise(async done => {
    const img = new Image(); img.src = `art/${bgFile}.webp`; try { await img.decode(); } catch (e) {}
    await wait(REDUCED ? 100 : 1150);
    let left = spots.length;
    tags.forEach(t => { const d = el('div', 'tag', t.text); d.style.left = t.x + '%'; d.style.top = t.y + '%'; work.append(d); });
    spots.forEach((s, n) => {
      const h = s.w * 16 / 9, b = el('button', 'spot'); b.style.cssText = `left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${h}%`; b.setAttribute('aria-label', `Dig spot ${n + 1}`);
      const pic = new Image(); pic.src = fossilSrc(s.id); pic.alt = ''; pic.style.visibility = 'hidden';
      const c = el('canvas'); c.width = c.height = 240; const g = c.getContext('2d');
      const iw = img.naturalWidth || 1440, ih = img.naturalHeight || 810;
      g.save(); g.beginPath(); g.arc(120, 120, 117, 0, 7); g.clip();
      g.drawImage(img, s.x / 100 * iw, s.y / 100 * ih, s.w / 100 * iw, h / 100 * ih, 0, 0, 240, 240);
      g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, 240, 240); g.restore(); g.globalCompositeOperation = 'destination-out';
      b.append(pic, c); work.append(b);
      let open = false, down = false, lx = 0, ly = 0, hits = new Set();
      const brush = (x, y, r = 34) => {
        if (pic.style.visibility) pic.style.visibility = '';
        const q = g.createRadialGradient(x, y, r * .4, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (Math.hypot(i * 30 + 15 - x, j * 30 + 15 - y) < r * .95) hits.add(i * 8 + j);
        if (Math.random() < .5) scrape();
        if (!open && hits.size > 34) { open = true; down = false; b.classList.add('open'); b.setAttribute('aria-label', FOSSILS[s.id].name); setTimeout(found, 450); }
      };
      const at = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * 240, (e.clientY - q.top) / q.height * 240]; };
      b.onpointerdown = e => { if (open) return; down = true; b.setPointerCapture(e.pointerId); [lx, ly] = at(e); brush(lx, ly, 44); };
      b.onpointermove = e => { if (!down || open) return; const [x, y] = at(e), d = Math.hypot(x - lx, y - ly), k = Math.max(1, Math.ceil(d / 14)); for (let i = 1; i <= k; i++) brush(lx + (x - lx) * i / k, ly + (y - ly) * i / k); lx = x; ly = y; };
      b.onpointerup = b.onpointercancel = () => { down = false; };
      b.onkeydown = e => { if (open || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); for (let i = 0; i < 4; i++) brush(40 + Math.random() * 160, 40 + Math.random() * 160, 46); };
      let logged = false;
      const found = async () => { await busyCard(); if (logged) return; logged = true; await showFind(s.id); b.classList.add('logged'); if (--left === 0) done(); };
      b.onclick = () => { if (logged && !work.querySelector('.find')) peek(s.id); };
    });
  });
}
const busyCard = async () => { while (work.querySelector('.find')) await wait(150); };

/* ---------- the claim scene: the world shows whatever you claim ---------- */
const SIZE = { alligator: 37, turtle: 12, fern: 17, leafy: 24, conifer: 23, fish: 19, shark: 33, clam: 9, horse: 22, mammoth: 31 };
const PLACE = [[27, 76], [57, 71], [81, 78]];
const SWIM = { fish: [29, 50], shark: [62, 40], clam: [77, 77] };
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
    else if (f.kind === 'swim') { if (hab === 'ocean') { [x, y] = SWIM[f.live]; act = 'swim'; } else { act = 'flop'; } }
    else if (f.kind === 'clam') { if (hab === 'ocean') [x, y] = SWIM.clam; act = ''; }
    else if (hab === 'ocean') { act = 'float'; y -= 10; }
    else if (hab === 'polar') act = 'shiver';
    if (f.live === 'leafy' && hab === 'forest') { x = 14; y = 63; }
    const d = el('div', 'live ' + act + (f.live === 'conifer' || f.live === 'leafy' ? ' trunk' : ''), `<i><img src="${liveSrc(f.live)}" alt="${f.live === 'leafy' ? 'leafy tree' : f.live}"></i>`);
    d.style.cssText = `left:${x}%;top:${y}%;width:${w}%;animation-delay:${.5 + i * .18}s`; props.append(d);
  });
}
const leadKind = ids => { const k = ids.map(i => FOSSILS[i].kind); return k.includes('swim') ? 'swim' : k.includes('gator') ? 'gator' : k.includes('graze') ? 'graze' : 'tree'; };

async function claimScene({ ids, truth, home, key = truth, ask, title }) {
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
    clear(); bg(pick); setFx(HABITATS[pick].fx); livingScene(ids, pick, pick === truth);
    work.append(el('div', 'banner', `${title || 'Your claim'}: ${HABITATS[pick].name.toLowerCase()}`));
    if (pick === truth) {
      $('#radio').hidden = true; await wait(1100); sfx.win(); learn(pick); await say(RIGHT[key], 'Show my evidence'); return tries;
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

/* ---------- field camera ---------- */
// Camera path over the 2560x1440 field picture. The video is filmed on this same path.
const PATH = [[0, 1280, 700], [4, 1280, 720], [7, 560, 640], [10, 420, 720], [14, 1000, 720], [18, 1280, 560], [21, 700, 420], [24, 640, 360]];
const CAMLEN = 24;
const camAt = t => { let i = 0; while (i < PATH.length - 2 && t > PATH[i + 1][0]) i++; const a = PATH[i], b = PATH[i + 1]; let k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); k = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const FIELD = [{ id: 'jaw', x: 1105, y: 1065, r: 150 }, { id: 'stump', x: 1790, y: 960, r: 160 }, { id: 'leaf', x: 2130, y: 1110, r: 130 }, { id: 'shell', x: 800, y: 1165, r: 130 }];
function fieldCamera() {
  return new Promise(done => {
    const cam = el('div', 'cam'), v = el('video'), c = el('canvas'); c.width = 1280; c.height = 720; c.hidden = true; v.playsInline = true; v.muted = true; v.loop = true; v.preload = 'auto';
    const ctl = el('div', 'ctl'), play = el('button', 'go', 'Pause'), bar = el('input'), left = el('div', 'left', `Found 0 of ${FIELD.length}`);
    bar.type = 'range'; bar.min = 0; bar.max = CAMLEN; bar.step = .05; bar.value = 0; bar.setAttribute('aria-label', 'Move through the film');
    ctl.append(play, bar, left); cam.append(v, c, el('div', 'frame'), ctl); work.append(cam);
    let t = 0, playing = true, backup = false, lastT = performance.now(), busy = false, misses = 0; const got = new Set();
    const still = new Image(); still.src = 'art/field.webp'; const ctx = c.getContext('2d');
    const useBackup = () => { if (backup) return; backup = true; v.hidden = true; c.hidden = false; };
    const guard = setTimeout(useBackup, 7000); v.onplaying = () => clearTimeout(guard); v.onerror = useBackup;
    v.src = 'video/field.mp4'; const go = () => { const p = v.play(); if (p) p.catch(e => { if (e.name !== 'AbortError') useBackup(); }); }; go();
    const setPlay = on => { playing = on; play.textContent = on ? 'Pause' : 'Play'; if (!backup) { if (on) go(); else v.pause(); } };
    play.onclick = () => { if (!busy) { sfx.tap(); setPlay(!playing); } };
    bar.oninput = () => { if (busy) return; setPlay(false); t = +bar.value; if (!backup) v.currentTime = Math.min(t, (v.duration || CAMLEN) - .05); };
    (function tick(now) {
      if (!cam.isConnected) { v.pause(); v.removeAttribute('src'); v.load(); return; }
      const dt = Math.max(0, (now || lastT) - lastT) / 1000; lastT = now || lastT;
      if (backup) { if (playing) t = (t + dt) % CAMLEN; const [x, y] = camAt(t); if (still.naturalWidth) { const q = still.naturalWidth / 2560; ctx.drawImage(still, x * q, y * q, 1280 * q, 720 * q, 0, 0, 1280, 720); } }
      else if (playing) t = v.currentTime;
      if (playing && document.activeElement !== bar) bar.value = t;
      requestAnimationFrame(tick);
    })(performance.now());
    const look = async e => {
      if (busy) return; const q = cam.getBoundingClientRect(), px = (e.clientX - q.left) / q.width * 1280, py = (e.clientY - q.top) / q.height * 720, [cx, cy] = camAt(backup ? t : v.currentTime);
      const ring = el('div', 'ring'); ring.style.left = px / 12.8 + '%'; ring.style.top = py / 7.2 + '%'; cam.append(ring); setTimeout(() => ring.remove(), 700);
      const hit = FIELD.find(f => Math.hypot(cx + px - f.x, cy + py - f.y) < f.r);
      if (!hit) { sfx.tap(); if (++misses % 4 === 0) { const f = FIELD.find(f => !got.has(f.id)); say({ jaw: 'Try near the river bank. Look for a row of little points.', stump: 'Look for something tall that does not match the round rocks.', leaf: 'Check the flat grey rocks. One has a pattern on it.', shell: 'Look low on the ground for a shape made of many flat plates.' }[f.id]); } return; }
      if (got.has(hit.id)) { toast('You already found that one'); return; }
      busy = true; setPlay(false); got.add(hit.id); left.textContent = `Found ${got.size} of ${FIELD.length}`;
      await showFind(hit.id); learn('observe', 'fossil'); busy = false;
      if (got.size === FIELD.length) { clearTimeout(guard); done(); } else setPlay(true);
    };
    v.onclick = look; c.onclick = look;
  });
}

/* ---------- the seven story tasks ---------- */
const run = [
  async function firstLook() {
    bg('polar'); setFx('snow');
    await say('Welcome to Ellesmere Island. It is so cold here that no trees can grow. But our team keeps finding strange things in the rocks.', 'What things?');
    await say('You tell me! Watch the field camera. Pause it, then tap anything that looks like it came from a living thing. There are four.', 'Start the camera');
    say('Pause the film when you spot something. Then tap it to <b>observe</b> it up close.');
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
    await say('This is a <b>quarry</b>, a deep pit where rock is dug out. This one is only a <b>model</b>. I hid the fossils so you can practice.', 'Let me dig');
    learn('quarry', 'model');
    for (let n = 0; n < 2; n++) {
      const hab = pair[n], ids = shuffle(GROUPS[hab]).slice(0, 2); clear(); bg('quarry'); setFx('dust');
      const y = n ? 31 : 57;
      say(n ? 'Now dig in the layer above it. Rub each circle to clear the rock away.' : 'Start with the bottom layer. Rub each circle to clear the rock away.');
      await dig('quarry', [{ id: ids[0], x: 23, y, w: 13 }, { id: ids[1], x: 59, y, w: 13 }], [{ text: n ? 'Layer 2' : 'Layer 1', x: 3, y: y + 8 }]);
      learn('trait', 'habitat');
      await claimScene({ ids, truth: hab, home: 'quarry', ask: n ? 'Use the <b>traits</b> again. What was this <b>habitat</b> like?' : 'Look at each fossil’s <b>traits</b>. What <b>habitat</b> did these living things need? Make a claim, and we will see how it looks.' });
      await evidence(hab, phrase(hab), ids); await say(n ? 'Two layers, two habitats, one place. You are ready for a real dig.' : 'That is how it works: a claim, then evidence.', n ? 'Go to Kansas' : 'Next layer');
    }
  },
  async function kansas() {
    bg('grassland'); setFx('seeds');
    await say('This is Kansas today. It is mostly grass and farms, and the nearest ocean is very far away. Let’s see what is under the ground.', 'Dig down');
    clear(); bg('quarry'); setFx('dust'); say('Dig in the deep layer. What was here first?');
    await dig('quarry', [{ id: 'fish', x: 17, y: 57, w: 13 }, { id: 'shark', x: 43, y: 57, w: 13 }, { id: 'clam', x: 69, y: 57, w: 13 }], [{ text: 'Deep layer', x: 2, y: 65 }]);
    await claimScene({ ids: ['fish', 'shark', 'clam'], truth: 'ocean', home: 'quarry', ask: 'Three fossils from deep under Kansas. What habitat was this?' });
    await evidence('ocean', 'an ocean', ['fish', 'clam']);
    await say('An ocean in the middle of Kansas! That was more than 66 million years ago. Now dig in the layer above it.', 'Keep digging');
    clear(); bg('quarry'); setFx('dust'); say('Dig in the upper layer. Rub each circle to clear the rock.');
    await dig('quarry', [{ id: 'horsejaw', x: 17, y: 31, w: 13 }, { id: 'mammoth', x: 43, y: 31, w: 13 }, { id: 'hoof', x: 69, y: 31, w: 13 }], [{ text: 'Upper layer', x: 2, y: 39 }]);
    await claimScene({ ids: ['horsejaw', 'mammoth', 'hoof'], truth: 'grassland', home: 'quarry', ask: 'These are from the upper layer. Did the habitat change?' });
    await evidence('grassland', 'a grassland', ['horsejaw', 'mammoth']);
    clear(); bg('quarry');
    const box = el('div', 'opts paper', '<h2>Which layer formed first?</h2>'); work.append(box); say('New layers pile up on top of old ones, like dirty clothes in a basket. So which layer came first?');
    await new Promise(r => shuffle([['The deep layer, with the fish', 1], ['The upper layer, with the mammoth', 0]]).forEach(([t, ok]) => { const b = el('button', 'opt', t); b.onclick = () => { if (ok) { sfx.find(); b.classList.add('yes'); box.querySelectorAll('.opt').forEach(o => { o.disabled = true; }); r(); } else { sfx.hmm(); b.disabled = true; b.classList.add('off'); say('Think about the basket. Which clothes went in first: the ones on top, or the ones at the bottom?'); } }; box.append(b); }));
    await say('Right. The ocean came first. Later it was grassland, and it still is today.', 'Back to camp');
  },
  async function arizona() {
    bg('desert'); setFx('dust');
    await say('This is the Painted Desert in Arizona. It is hot, dry, and dusty. A hiker says the rocks here look like firewood.', 'Firewood?');
    learn('desert'); clear(); say('Clear the rock away and find out.');
    await dig('desert', [{ id: 'wood', x: 24, y: 49, w: 15 }, { id: 'fern', x: 60, y: 47, w: 15 }]);
    await claimScene({ ids: ['wood', 'fern'], truth: 'forest', home: 'desert', ask: 'Here is a log made of stone, and a fern. What was this place like when they were alive?' });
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
const pressed = (root, sel) => new Promise(r => root.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => { sfx.tap(); r(b.dataset.go); })));

async function camp() {
  $('#radio').hidden = true; clear(); bg('grassland');
  const d = sheet(`<h2>Halfway camp</h2><p>You have found ${S.words.length} words and ${S.finds.length} fossils. Your work is saved on this Chromebook, so this is a good place to stop for today.</p><p>Next time: a desert full of stone logs, and the truth about the Arctic.</p><div class="acts"><button class="go" data-go="on">Keep going</button><button class="quiet" data-go="stop">Stop for today</button></div>`);
  speak('Halfway camp. Your work is saved. You can stop here, or keep going.');
  const g = await pressed(d, '[data-go]'); cover.replaceChildren(); return g;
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
  j.querySelector('#jClose').onclick = () => j.close(); j.querySelector('#jPrint').onclick = printJournal; j.showModal();
}
$('#btnJournal').onclick = () => { sfx.tap(); openJournal(); };
function printJournal() {
  const lines = n => '<div class="line"></div>'.repeat(n);
  $('#print').innerHTML = `<h1>Mystery in the Ice: Field Journal</h1><div class="name"><span>Name ______________________________</span><span>Date ______________</span></div><table><tr><th>Word</th><th>What it means</th><th class="draw">Draw it or use it</th></tr>${Object.values(WORDS).map(([w, d]) => `<tr><td><b>${w}</b></td><td>${d}</td><td></td></tr>`).join('')}</table><div class="brk"></div><h1>My report</h1><div class="name"><span>Name ______________________________</span><span>Date ______________</span></div><h2>My claim: What was Ellesmere Island like long ago?</h2>${lines(3)}<h2>My evidence: Which fossils help show this?</h2>${lines(6)}<h2>How the evidence fits my claim</h2>${lines(6)}`;
  window.print();
}

/* ---------- running the game ---------- */
async function play(from) {
  for (let n = from; n < run.length; n++) {
    S.task = n; save(); clear(); cover.replaceChildren(); seedFor(n + 1);
    if (n === 4 && from !== 4) { if (await camp() === 'stop') return title(); }
    hud(TASKS[n][0], TASKS[n][1], n); await run[n]();
  }
  S.task = run.length; save(); await realPage(); await finish();
}
async function title() {
  clear(); $('#hud').hidden = true; $('#radio').hidden = true; bg('polar'); setFx('snow'); spoken = '';
  const going = S.task > 0 && !S.done;
  cover.replaceChildren(); const t = el('div', 'title', `<h1>Mystery in the Ice</h1><p class="sub">Chapter 1: The Dig. Strange things are turning up in the frozen Arctic, and they should not be there.</p><div class="acts">${S.done ? '<button class="go" data-go="end">Back to my dig</button>' : going ? `<button class="go" data-go="on">Keep digging</button>` : '<button class="go" data-go="new">Start the dig</button>'}${going ? '<button class="quiet" data-go="new">Start over</button>' : ''}<button class="quiet" id="tVoice"></button></div>`);
  cover.append(t); const tv = t.querySelector('#tVoice'), show = () => { tv.textContent = S.voice ? 'Read to me: on' : 'Read to me: off'; tv.setAttribute('aria-pressed', S.voice); }; show(); tv.onclick = () => { S.voice = !S.voice; save(); show(); if (S.voice) speak('I will read to you.'); };
  const g = await pressed(t, '[data-go]'); ac();
  if (g === 'end') { cover.replaceChildren(); return finish(); }
  if (g === 'new') { const v = S.voice; S = fresh(); S.voice = v; save(); cover.replaceChildren(); await film('open', 20, [[.6, 'Far up in the Arctic, the ground stays frozen.'], [5.4, 'No trees grow here. No alligators swim here.'], [10.2, 'But something is hiding in these rocks.'], [14.8, 'Your team needs you to find out what happened.']], ['polar', 'polar']); return play(0); }
  return play(Math.min(S.task, run.length - 1));
}

preload(['polar', 'forest', 'quarry', 'ocean', 'grassland', 'desert', 'field'].map(n => `art/${n}.webp`));
preload(Object.keys(FOSSILS).map(fossilSrc)); preload(Object.keys(SIZE).map(liveSrc));
// Teachers: add ?task=1 to ?task=7 to the address to open any part, or ?task=end for the last page.
const jump = new URLSearchParams(location.search).get('task');
if (jump === 'end') { S.done = true; S.task = run.length; finish(); } else if (jump >= 1 && jump <= 7) play(+jump - 1); else title();
})();
