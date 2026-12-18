// The Kansas expedition: dig three layers, work in the lab, build a case, answer a teammate, make a timeline.
// game.js hands over its tools as G. Progress is kept in state().k, so a child can stop after any part.
window.kansasExpedition = G => {
  'use strict';
  const { el, say, clear, bg, setFx, work, shuffle, wait, sfx, scrape, preload, save, state, dig, jacket, claimScene, livingScene, showFind, fossilSrc, sheet, pressed, cover, learn, REDUCED, sub } = G;

  const LAYERS = {
    top: { name: 'Top layer', bg: 'k_top', ids: ['horsejaw', 'mammoth', 'hoof'], truth: 'grassland', phrase: 'a grassland', age: 'Thousands of years ago' },
    mid: { name: 'Middle layer', bg: 'k_mid', ids: ['fish', 'shark', 'clam'], truth: 'ocean', phrase: 'an ocean', age: 'About 80 million years ago' },
    low: { name: 'Bottom layer', scene: 'swamp', bg: 'k_low', ids: ['fern', 'bark', 'kstump'], truth: 'forest', phrase: 'a forest', age: 'About 300 million years ago' }
  };
  const ORDER = ['low', 'mid', 'top'];

  // Notes kids collect. good: it helps show the habitat. Otherwise why says what to look for instead.
  const NOTES = {
    fish_fins: ['fish', 'Fins on its back and belly', true], fish_tail: ['fish', 'A wide tail', true], fish_tan: ['fish', 'The rock around it is tan', false, 'Rock color is true, but it does not tell you how the animal lived.'],
    jaw_flat: ['horsejaw', 'The teeth are flat on top', true], jaw_tall: ['horsejaw', 'Hard ridges run across each tooth', true], jaw_brown: ['horsejaw', 'The bone is dark brown', false, 'Bones turn brown in many kinds of rock. Look for something about what it ate.'],
    fern_leaf: ['fern', 'Rows of tiny leaflets', true], fern_stem: ['fern', 'A long center stem, like ferns today', true], fern_chip: ['fern', 'The slab has a bumpy edge', false, 'That tells you how the rock broke. Look for something about the plant.'],
    shark: ['shark', 'A sharp tooth from a shark', true], clam: ['clam', 'A shell from an animal that lives in water', true],
    mammoth: ['mammoth', 'A huge, flat tooth for grinding', true], hoof: ['hoof', 'A hard hoof for open ground', true],
    bark: ['bark', 'A pattern from the bark of a tree', true], kstump: ['kstump', 'A tree stump with spreading roots', true]
  };
  const layerOf = id => ORDER.find(l => LAYERS[l].ids.includes(id));
  let slot = 'k'; // colorado.js keeps its progress in a slot of its own
  const K = () => { const s = state(); if (!s[slot]) s[slot] = { step: 0, dug: [], map: {}, notes: [], guess: null, claims: {} }; return s[slot]; };
  const note = (...ids) => { const k = K(); ids.forEach(i => { if (!k.notes.includes(i)) k.notes.push(i); }); save(); };
  const low = s => s.charAt(0).toLowerCase() + s.slice(1);

  /* ---------- helpers ---------- */
  // One question, several answers. Each answer is [text, isRight, coaching].
  function ask(title, answers, cls = '') {
    const box = el('div', 'opts paper ' + cls, `<h2>${title}</h2>`); work.append(box);
    return new Promise(r => answers.forEach(([t, ok, why]) => { const b = el('button', 'opt', t); b.onclick = () => {
      if (!ok) { sfx.hmm(); b.disabled = true; b.classList.add('off'); say(why); return; }
      sfx.find(); b.classList.add('yes'); box.querySelectorAll('.opt').forEach(o => { o.disabled = true; }); setTimeout(() => { r(t); }, 350); }; box.append(b); })).then(t => { box.remove(); return t; });
  }
  function wallPicker(title, choose, done = []) {
    const box = el('div', 'kwall paper', `<h2>${title}</h2>`), wall = el('div', 'kw'); box.append(wall); work.append(box);
    return new Promise(r => ['top', 'mid', 'low'].forEach((l, i) => { const b = el('button', 'kl', `<span>${LAYERS[l].name}${done.includes(l) ? ' (done)' : ''}</span>`); b.style.backgroundPosition = `50% ${i * 50}%`; b.disabled = done.includes(l); b.onclick = () => { sfx.tap(); box.remove(); r(l); }; wall.append(b); if (done.includes(l)) LAYERS[l].ids.forEach(id => { b.append(Object.assign(new Image(), { src: fossilSrc(id), alt: '' })); }); }));
  }

  /* ---------- field grid: four columns by three rows, map card on the right ---------- */
  const GX = 17, GY = 22.4, G0 = 14.5, COLS = 'ABCD';
  function spotsFor(ids) {
    const cells = shuffle(Array.from({ length: 12 }, (_, i) => i)), used = [];
    cells.forEach(c => { if (used.length < ids.length && !used.some(u => u % 4 === c % 4)) used.push(c); });
    return ids.map((id, n) => { const w = G.DIGW[id] || 12; return { id, cell: used[n], x: (used[n] % 4 + .5) * GX - w / 2, y: G0 + (Math.floor(used[n] / 4) + .5) * GY - w * 8 / 9, w }; });
  }
  const cellName = c => COLS[c % 4] + (Math.floor(c / 4) + 1);
  async function mapLayer(spots, brief) {
    const net = el('div', 'strings'); for (let i = 1; i <= 4; i++) { const v = el('i', 'v'); v.style.cssText = `left:${i * GX}%;top:${G0}%;height:${GY * 3}%;bottom:auto`; net.append(v); } for (let i = 0; i <= 3; i++) { const h = el('i', 'h'); h.style.cssText = `top:${G0 + i * GY}%;left:0;right:auto;width:${GX * 4}%`; net.append(h); }
    [...COLS].forEach((c, i) => { const t = el('span', '', c); t.style.left = (i + .5) * GX + '%'; net.append(t); }); [1, 2, 3].forEach(r => { const t = el('span', 'rn', r); t.style.top = G0 + (r - .5) * GY + '%'; net.append(t); }); work.append(net);
    const pics = {}; spots.forEach(s => { const d = el('div', 'spot open still'); d.style.cssText = `left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.w * 16 / 9}%`; d.append(Object.assign(new Image(), { src: fossilSrc(s.id), alt: G.FOSSILS[s.id].name })); pics[s.id] = d; work.append(d); });
    const card = el('div', 'kmap paper', '<h2>Site map</h2>'), grid = el('div', 'cells four'); card.append(grid); work.append(card);
    const cells = Array.from({ length: 12 }, (_, i) => { const b = el('button', 'cell', `<span>${cellName(i)}</span>`); b.setAttribute('aria-label', 'Square ' + cellName(i)); grid.append(b); return b; });
    for (let n = 0; n < spots.length; n++) {
      const s = spots[n]; Object.values(pics).forEach(p => p.classList.remove('logged')); pics[s.id].classList.add('logged');
      say(n ? `Now map the glowing fossil: ${low(G.FOSSILS[s.id].name)}.` : brief || K().dug.length ? 'Map time. Find the letter and the number for the glowing fossil.' : 'Before a fossil moves, scientists record exactly where it was. Find the letter at the top and the number on the side. Which square is the glowing fossil in?');
      await new Promise(r => cells.forEach((b, i) => { b.onclick = () => { if (b.querySelector('img')) return; if (i === s.cell) { sfx.find(); const fl = el('div', 'flash'); work.append(fl); setTimeout(() => fl.remove(), 400); b.append(Object.assign(new Image(), { src: fossilSrc(s.id), alt: '' })); K().map[s.id] = cellName(i); save(); r(); } else { sfx.hmm(); say(i % 4 !== s.cell % 4 ? 'Check the letter at the top of that column. Which two strings is the fossil between?' : 'Right letter! Now check the number on the side.'); } }; }));
    }
    await say('Mapped! Now we will always know which fossils were found together, and in which layer.', 'Next');
  }

  /* ---------- splitting shale: some rock opens like a book ---------- */
  async function splitSlabs(spots) {
    let left = spots.length; await wait(REDUCED ? 100 : 1150);
    const img = new Image(); img.src = 'art/k_low.webp'; try { await img.decode(); } catch (e) {}
    await new Promise(done => spots.forEach((s, n) => {
      const W = 17, H = 25, x = s.x + s.w / 2 - W / 2, y = s.y + s.w * 8 / 9 - H / 2, box = el('div', 'slab'); box.style.cssText = `left:${x}%;top:${y}%;width:${W}%;height:${H}%`;
      const pic = el('button', 'under', `<img src="${fossilSrc(s.id)}" alt="">`); pic.tabIndex = -1; box.append(pic);
      const halves = [0, 1].map(k => { const c = el('canvas', 'half h' + k); c.width = 400; c.height = 320; const g = c.getContext('2d'); g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(6 + i / 16 * 388, 160 + Math.sin(i * 1.9 + n) * 6); if (k) { g.lineTo(390, 306); g.lineTo(12, 312); } else { g.lineTo(394, 14); g.lineTo(8, 10); } g.closePath(); g.clip(); g.drawImage(img, (x / 100) * img.naturalWidth, (y / 100) * img.naturalHeight, (W / 100) * img.naturalWidth, (H / 100) * img.naturalHeight, 0, 0, 400, 320); g.fillStyle = k ? '#00000026' : '#ffffff2e'; g.fillRect(0, 0, 400, 320); g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(6 + i / 16 * 388, 160 + Math.sin(i * 1.9 + n) * 6); g.strokeStyle = k ? '#ffffff66' : '#000c'; g.lineWidth = k ? 7 : 10; g.stroke(); g.strokeStyle = '#ffffff40'; g.lineWidth = 5; g.strokeRect(k ? 12 : 8, k ? 160 : 12, 384, k ? 148 : 160); box.append(c); return c; });
      const marks = [0, 1, 2, 3].map(i => { const b = el('button', 'mark'); b.style.left = 11 + i * 26 + '%'; b.setAttribute('aria-label', `Slab ${n + 1}, tap point ${i + 1}`); b.onclick = () => { if (b.disabled) return; b.disabled = true; scrape(.3, .09, 2600); sfx.tap(); if (!REDUCED) box.animate([{ transform: 'none' }, { transform: 'translate(1px,-2px)' }, { transform: 'none' }], 120); if (marks.every(m => m.disabled)) open(); }; box.append(b); return b; });
      async function open() {
        scrape(.35, .4, 900); marks.forEach(m => m.remove()); halves[0].style.transform = 'translateY(-64%) rotate(-5deg)'; halves[1].style.transform = 'translateY(64%) rotate(4deg)'; halves.forEach(h => { h.style.opacity = 0; }); box.classList.add('open');
        await wait(REDUCED ? 100 : 800); while (work.querySelector('.find')) await wait(150); await showFind(s.id); if (--left === 0) done();
      }
      work.append(box);
    }));
    work.querySelectorAll('.slab').forEach(b => b.remove());
  }

  /* ---------- collecting every broken piece ---------- */
  async function bagPieces() {
    clear(); bg('k_mid'); const P = await cutPieces('fish', 5); let got = 0; const tag = el('div', 'tag', `Pieces bagged: 0 of ${P.length}`); tag.style.cssText = 'left:2%;top:14%;font-size:1.1em'; work.append(tag);
    say('Oh no, the fish slab cracked when we lifted it! Scientists save every single piece. Find them all and put them in the bag.');
    const spots = shuffle([[10, 30], [30, 56], [47, 24], [63, 50], [80, 28], [86, 60], [20, 66], [52, 68]]);
    await new Promise(done => P.forEach((p, i) => { const b = el('button', 'bit'), c = p.canvas; b.style.cssText = `left:${spots[i][0]}%;top:${spots[i][1]}%;width:${p.w * 15}%`; b.style.transform = `rotate(${(i * 67) % 360}deg)`; b.setAttribute('aria-label', 'Piece of rock'); b.append(c); b.onclick = () => { if (b.disabled) return; b.disabled = true; sfx.find(); b.classList.add('bagged'); tag.textContent = `Pieces bagged: ${++got} of ${P.length}`; setTimeout(() => b.remove(), 450); if (got === P.length) setTimeout(done, 500); }; work.append(b); }));
    await say('You got every piece. We will put the fish back together in the lab.', 'Next');
  }

  // Cut a fossil picture into jagged pieces that share edges. Positions are fractions of the whole picture.
  async function cutPieces(id, seed, nx = 4, ny = 2) {
    const img = new Image(); img.src = fossilSrc(id); try { await img.decode(); } catch (e) {}
    const W = img.naturalWidth, H = img.naturalHeight; let s = seed * 9973; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const pt = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pt.push([(i + (i && i < nx ? (r() - .5) * .34 : 0)) / nx, (j + (j && j < ny ? (r() - .5) * .3 : 0)) / ny]);
    const mids = {}; const edge = (a, b) => { const k = Math.min(a, b) + '_' + Math.max(a, b); if (!mids[k]) { const A = pt[Math.min(a, b)], B = pt[Math.max(a, b)], onEdge = (A[0] === B[0] && (A[0] === 0 || A[0] === 1)) || (A[1] === B[1] && (A[1] === 0 || A[1] === 1)); mids[k] = [.28, .52, .77].map(t => [A[0] + (B[0] - A[0]) * t + (onEdge ? 0 : (r() - .5) * .055), A[1] + (B[1] - A[1]) * t + (onEdge ? 0 : (r() - .5) * .08)]); } return a < b ? mids[k] : mids[k].slice().reverse(); };
    const out = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, q = [a, a + 1, a + nx + 2, a + nx + 1], poly = []; q.forEach((v, k) => { poly.push(pt[v], ...edge(v, q[(k + 1) % 4])); });
      const x0 = Math.max(0, Math.min(...poly.map(p => p[0]))), x1 = Math.min(1, Math.max(...poly.map(p => p[0]))), y0 = Math.max(0, Math.min(...poly.map(p => p[1]))), y1 = Math.min(1, Math.max(...poly.map(p => p[1])));
      const c = el('canvas'); c.width = Math.ceil((x1 - x0) * W); c.height = Math.ceil((y1 - y0) * H); const g = c.getContext('2d'); g.beginPath(); poly.forEach(p => g.lineTo((p[0] - x0) * W, (p[1] - y0) * H)); g.closePath(); g.save(); g.clip(); g.drawImage(img, -x0 * W, -y0 * H); g.restore(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = '#2b1d0e88'; g.lineWidth = 3; g.stroke();
      out.push({ canvas: c, x: x0, y: y0, w: x1 - x0, h: y1 - y0, ratio: W / H });
    }
    return out;
  }

  /* ---------- digging one layer ---------- */
  const DIG = {
    async top() {
      const L = LAYERS.top, spots = spotsFor(L.ids); say('Still in Kansas, at the top of the wall. This layer is sandy. Chisel first, then brush when you get close.'); await dig(L.bg, spots); clear(); bg(L.bg); await mapLayer(spots);
      await jacket('mammoth', `Kansas, top layer, square ${K().map.mammoth}`, 'Big cool tooth! Wow!', L.bg); note('mammoth', 'hoof');
    },
    async mid() {
      const L = LAYERS.mid, spots = spotsFor(L.ids); say('Same spot in Kansas, in the middle of the wall. This layer is chalk. It is soft, so it breaks easily. Chisel first, then brush.'); await dig(L.bg, spots); clear(); bg(L.bg); await mapLayer(spots); await bagPieces(); note('shark', 'clam');
    },
    async low() {
      const L = LAYERS.low, spots = spotsFor(L.ids); say('Same spot in Kansas, at the bottom of the wall. This rock is shale, made of thin sheets, so it opens like a book. Tap along each crack.'); await splitSlabs(spots.slice(0, 2));
      clear(); bg(L.bg); say('There is one more lump in this layer. Use your tools on it.'); await dig(L.bg, spots.slice(2)); clear(); bg(L.bg); await mapLayer(spots); note('bark', 'kstump');
    }
  };

  /* ---------- the lab ---------- */
  function bench() { clear(); bg('lab'); setFx(''); G.place('The lab · fossils from Kansas'); }
  async function openJacket() {
    bench(); await say('Welcome to the lab. All nine of your Kansas fossils are here. First, let’s open the plaster jacket.', 'Open it');
    bench(); const box = el('div', 'jk'); box.innerHTML = `<img class="in" src="${fossilSrc('mammoth')}" alt="Huge flat tooth"><img class="pl a" src="art/jacket.webp" alt="Plaster jacket"><img class="pl b" src="art/jacket.webp" alt=""><div class="jtag">Kansas, top layer, ${K().map.mammoth || 'C2'}</div>`; work.append(box);
    say('Cut only the plaster, not the fossil. Drag the saw slowly along the dotted line, from left to right.');
    const N = 11, dots = Array.from({ length: N }, (_, i) => { const d = el('button', 'dot'); d.style.left = 9 + i * 8.2 + '%'; d.style.top = 52 + Math.sin(i * .62) * 5 + '%'; d.setAttribute('aria-label', `Cut point ${i + 1}`); box.append(d); return d; }); let next = 0;
    await new Promise(r => {
      const hit = i => { if (i !== next) return; dots[i].classList.add('cut'); next++; scrape(.16, .12, 1700); if (next === N) r(); };
      dots.forEach((d, i) => { d.onclick = () => hit(i); }); let down = false, warned = 0;
      const move = e => { if (!down) return; for (let i = next; i < Math.min(N, next + 2); i++) { const q = dots[i].getBoundingClientRect(); if (Math.hypot(e.clientX - q.x - q.width / 2, e.clientY - q.y - q.height / 2) < q.width * 1.1) { while (next <= i) hit(next); break; } } const b = box.getBoundingClientRect(), f = (e.clientY - b.y) / b.height; if (next && next < N && (f < .3 || f > .74) && performance.now() - warned > 3000) { warned = performance.now(); sfx.hmm(); say('Careful! Stay on the dotted line so the saw does not slip.'); } };
      box.onpointerdown = e => { down = true; move(e); }; box.onpointermove = move; box.onpointerup = box.onpointercancel = box.onpointerleave = () => { down = false; };
    });
    dots.forEach(d => d.remove()); sfx.win(); box.classList.add('opened'); await wait(REDUCED ? 100 : 1000);
    await say(`It made the trip without a crack! The label says top layer, square ${K().map.mammoth || 'C2'}. That is why labels matter.`, 'Next');
  }
  async function cleanFossil(id) {
    bench(); const f = new Image(); f.src = fossilSrc(id); const rock = new Image(); rock.src = 'art/k_top.webp'; try { await f.decode(); await rock.decode(); } catch (e) {}
    const W = 1800, H = Math.round(1800 * f.naturalHeight / f.naturalWidth), box = el('div', 'clean'); box.style.aspectRatio = `${W}/${H}`; box.style.width = `min(52%, ${58 * 9 / 16 * W / H}%)`; const c = el('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; box.append(Object.assign(new Image(), { src: fossilSrc(id), alt: G.FOSSILS[id].name }), c); work.append(box);
    g.drawImage(f, 0, 0, W, H); g.globalCompositeOperation = 'source-in'; g.drawImage(rock, 0, 0, rock.naturalWidth * .5, rock.naturalWidth * .5 * H / W, 0, 0, W, H); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#c9ad7c66'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
    const px = el('canvas'); px.width = 60; px.height = 40; const pg = px.getContext('2d'); pg.drawImage(f, 0, 0, 60, 40); let A; try { A = pg.getImageData(0, 0, 60, 40).data; } catch (e) { A = null; } const solid = (u, v) => !A || A[(Math.min(39, Math.floor(v * 40)) * 60 + Math.min(59, Math.floor(u * 60))) * 4 + 3] > 120;
    const at = []; for (let t = 0; t < 900 && at.length < 9; t++) { const u = .08 + Math.random() * .84, v = .1 + Math.random() * .8; if (solid(u, v) && at.every(q => Math.hypot(q[0] - u, (q[1] - v) * H / W) > .13)) at.push([u, v]); }
    let tool = 'pick', bits = at.length, told = 0; const warn = (k, b) => { if (performance.now() - told > 2500) { told = performance.now(); G.coach(k, btn[b]); } };
    const tray = el('div', 'tray'), btn = {}; [['pick', 'Tiny pick', '<svg viewBox="0 0 48 48"><path d="M8 40L30 18l3 3L11 43z" fill="#8b949a" stroke="#39434a" stroke-width="1.5"/><path d="M30 18l8-11 2 2-7 12z" fill="#d6dde1" stroke="#39434a" stroke-width="1.5"/></svg>'], ['brush', 'Soft brush', G.TOOL.brush[1]]].forEach(([k, n, svg]) => { const b = btn[k] = el('button', 'toolb', svg + `<span>${n}</span>`); b.onclick = () => { sfx.tap(); pick(k); }; tray.append(b); }); const pick = k => { tool = k; Object.keys(btn).forEach(q => btn[q].setAttribute('aria-pressed', q === k)); box.dataset.tool = k; }; work.append(tray); pick('pick');
    say('There are still bits of rock stuck on. Use the tiny pick to flick off each bit. It takes a gentle hand.');
    await new Promise(r => at.forEach(([u, v], i) => { const b = el('button', 'crumb'), k = el('canvas'); k.width = k.height = 90; const q = k.getContext('2d'); q.beginPath(); for (let a = 0; a < 9; a++) q.lineTo(45 + Math.cos(a * .7) * (30 + (a * 7 + i * 5) % 14), 45 + Math.sin(a * .7) * (26 + (a * 5 + i * 3) % 14)); q.closePath(); q.clip(); q.drawImage(rock, 200 + i * 90, 200 + i * 50, 170, 170, 0, 0, 90, 90); q.fillStyle = '#00000026'; q.fillRect(0, 50, 90, 40); b.append(k); b.style.left = u * 100 + '%'; b.style.top = v * 100 + '%'; b.setAttribute('aria-label', 'Bit of rock'); let hp = 2; b.onclick = e => { e.stopPropagation(); if (tool !== 'pick') return warn('pickLab', 'pick'); scrape(.14, .07, 3300); if (--hp) { b.style.transform = 'translate(-50%,-50%) rotate(14deg) scale(.9)'; return; } b.disabled = true; b.classList.add('off'); setTimeout(() => b.remove(), 400); if (--bits === 0) r(); }; box.append(b); }));
    btn.brush.classList.add('nudge'); say('All the bits are off. Now sweep away the last dust.');
    await new Promise(r => {
      const hits = new Set(), need = new Set(); for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if (solid((i + .5) / 12, (j + .5) / 8)) need.add(i * 8 + j); let down = false;
      const go = e => { if (!down) return; if (tool !== 'brush') return warn('brushLab', 'brush'); btn.brush.classList.remove('nudge'); const q = c.getBoundingClientRect(), x = (e.clientX - q.x) / q.width, y = (e.clientY - q.y) / q.height, R = 156, gr = g.createRadialGradient(x * W, y * H, R * .3, x * W, y * H, R); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.beginPath(); g.arc(x * W, y * H, R, 0, 7); g.fill(); if (Math.random() < .3) scrape(.05, .16, 3200); need.forEach(k => { const u = (Math.floor(k / 8) + .5) / 12, v = (k % 8 + .5) / 8; if (Math.hypot((u - x) * W, (v - y) * H) < R * .95) hits.add(k); }); if (hits.size > need.size * .88) { box.onpointermove = null; box.onpointerdown = null; r(); } };
      box.onpointerdown = e => { down = true; box.setPointerCapture(e.pointerId); go(e); }; box.onpointermove = go; box.onpointerup = box.onpointercancel = () => { down = false; }; box.tabIndex = 0; box.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && tool === 'brush' && e.target === box) { e.preventDefault(); box.onpointerdown = box.onpointermove = null; r(); } };
    });
    c.style.opacity = 0; sfx.find(); await say('Look how clean it is! Now we can see every detail.', 'Next');
  }
  async function puzzle(o = { id: 'fish', seed: 5, start: 'Time to fix the fish. Drag each piece to where it fits. Look at the edges and the lines of the bones.', miss: 'Not quite. Do the bone lines match the pieces around it?', end: 'The fish is whole again! Real scientists use special glue to hold pieces together.' }) {
    bench(); const P = await cutPieces(o.id, o.seed, o.nx, o.ny), board = el('div', 'board'); board.style.aspectRatio = P[0].ratio; board.style.width = `min(46%, ${64 * 9 / 16 * P[0].ratio}%)`; work.append(board); say(o.start);
    let placed = 0, sel = null; const home = shuffle([[54, 13], [69, 13], [84, 13], [54, 31], [69, 31], [84, 31], [61, 46], [77, 46]]);
    await new Promise(done => {
      P.forEach((p, i) => {
        const b = el('button', 'pz'); b.append(p.canvas); b.setAttribute('aria-label', 'Fossil piece ' + (i + 1)); b.style.width = p.w * 50 * .92 + '%'; b.style.left = home[i][0] + '%'; b.style.top = home[i][1] + '%'; work.append(b);
        const target = () => { const w = work.getBoundingClientRect(), q = board.getBoundingClientRect(); return [(q.x - w.x + p.x * q.width) / w.width * 100, (q.y - w.y + p.y * q.height) / w.height * 100, p.w * q.width / w.width * 100]; };
        const snap = () => { const [x, y, w] = target(); b.style.left = x + '%'; b.style.top = y + '%'; b.style.width = w + '%'; b.disabled = true; b.classList.add('set'); b.classList.remove('sel'); sel = null; sfx.find(); if (++placed === P.length) setTimeout(done, 500); };
        let off = null, moved = 0; b.style.width = target()[2] + '%';
        b.onpointerdown = e => { if (b.disabled) return; b.setPointerCapture(e.pointerId); const q = b.getBoundingClientRect(); off = [e.clientX - q.x, e.clientY - q.y]; moved = 0; b.classList.add('lift'); };
        b.onpointermove = e => { if (!off) return; const w = work.getBoundingClientRect(); moved++; b.style.left = (e.clientX - off[0] - w.x) / w.width * 100 + '%'; b.style.top = (e.clientY - off[1] - w.y) / w.height * 100 + '%'; };
        b.onpointerup = b.onpointercancel = () => { if (!off) return; off = null; b.classList.remove('lift'); const [x, y] = target(), dx = parseFloat(b.style.left) - x, dy = (parseFloat(b.style.top) - y) * 9 / 16; if (moved > 2) { if (Math.hypot(dx, dy) < 3.4) snap(); else { const w = work.getBoundingClientRect(), q = board.getBoundingClientRect(), cx = b.getBoundingClientRect(); if (cx.x + cx.width / 2 > q.x && cx.x + cx.width / 2 < q.right && cx.y + cx.height / 2 > q.y && cx.y + cx.height / 2 < q.bottom) { sfx.tap(); say(o.miss); } } } };
        b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!b.disabled) snap(); } };
      });
    });
    board.classList.add('whole'); sfx.win(); await say(o.end, 'Next');
  }
  // Spots to find under the magnifier, as fractions of the picture.
  const LENS = {
    fish: [['fish_fins', .45, .3], ['fish_tail', .89, .5], ['fish_tan', .12, .85]],
    horsejaw: [['jaw_flat', .44, .55], ['jaw_tall', .62, .62], ['jaw_brown', .84, .62]],
    fern: [['fern_leaf', .36, .52], ['fern_stem', .49, .9], ['fern_chip', .93, .86]]
  };
  async function magnify(id, first) {
    bench(); const box = el('div', 'lensbox'), img = new Image(); img.src = fossilSrc(id); try { await img.decode(); } catch (e) {} const R = img.naturalWidth / img.naturalHeight; box.style.aspectRatio = R; box.style.width = `min(52%, ${62 * 9 / 16 * R}%)`; box.append(img); img.alt = G.FOSSILS[id].name;
    const lens = el('div', 'lens'), big = new Image(); big.src = img.src; big.alt = ''; lens.append(big); box.append(lens); const pad = el('div', 'notes2 paper', `<h2>${G.FOSSILS[id].name}</h2><p class="ct">Details found: 0 of 3</p>`); work.append(box, pad);
    say(first ? 'Move the magnifier over the fossil. When you see a sparkle, tap it to write down what you <b>observe</b>.' : `Now study the ${low(G.FOSSILS[id].name)}. Find three details.`);
    let got = 0; const spots = LENS[id].map(([k, u, v]) => { const d = el('button', 'sp'); d.style.left = u * 100 + '%'; d.style.top = v * 100 + '%'; d.setAttribute('aria-label', 'Detail to look at'); box.append(d); return { k, u, v, d }; });
    const place = (u, v) => { const q = box.getBoundingClientRect(), s = lens.offsetWidth, Z = 2.1; lens.style.left = u * 100 + '%'; lens.style.top = v * 100 + '%'; big.style.width = q.width * Z + 'px'; big.style.left = s / 2 - u * q.width * Z + 'px'; big.style.top = s / 2 - v * q.height * Z + 'px'; spots.forEach(p => p.d.classList.toggle('near', Math.hypot((p.u - u) * q.width, (p.v - v) * q.height) < s * .42)); };
    box.onpointermove = box.onpointerdown = e => { const q = box.getBoundingClientRect(); place(Math.min(1, Math.max(0, (e.clientX - q.x) / q.width)), Math.min(1, Math.max(0, (e.clientY - q.y) / q.height))); }; place(.5, .12);
    await new Promise(r => spots.forEach(p => { p.d.onfocus = () => place(p.u, p.v); p.d.onclick = () => { if (p.d.disabled || !p.d.classList.contains('near')) return; p.d.disabled = true; p.d.classList.add('got'); sfx.find(); note(p.k); pad.append(el('p', 'hand', NOTES[p.k][1])); pad.querySelector('.ct').textContent = `Details found: ${++got} of 3`; G.speak(NOTES[p.k][1]); if (got === 3) setTimeout(r, 600); }; }));
    await say('Good eye. Those notes are going in your journal, so you can use them as evidence.', 'Next');
  }

  /* ---------- building a case ---------- */
  const WHY = {
    low: ['Ferns and tall trees need shade, rain, and deep soil', ['Plants are lighter than animals', 'That may be true, but it does not explain where these plants could grow.'], ['Old rocks are found underground', 'That is true for every fossil. What did these plants need to grow?']],
    mid: ['Fins and tails push an animal through water', ['Some fish are very colorful', 'We cannot see color in this fossil. What are fins and tails for?'], ['Chalk is a soft kind of rock', 'That is about the rock. What are fins and tails for?']],
    top: ['Flat teeth are made for grinding up grass', ['Mammoths were bigger than horses', 'True, but size does not tell us where they found food.'], ['Bones are hard and strong', 'That is true of bones from any habitat. What are flat teeth for?']]
  };
  async function buildCase(l, D = { LAYERS, NOTES, WHY, layerOf, thing: 'layer', start: 'Build your report from your own notes. Choose <b>two</b> notes that help prove your claim.' }) {
    const { LAYERS, NOTES, WHY, layerOf } = D, L = LAYERS[l]; let slips = 0; clear(); bg(L.scene || L.truth); setFx(''); const pool = Object.keys(NOTES).every(n => K().notes.includes(n)) ? K().notes : Object.keys(NOTES), mine = pool.filter(n => layerOf(NOTES[n][0]) === l), others = shuffle(pool.filter(n => layerOf(NOTES[n][0]) !== l && NOTES[n][2])).slice(0, 2), good = shuffle(mine.filter(n => NOTES[n][2])).slice(0, 3), weak = mine.filter(n => !NOTES[n][2]);
    document.querySelector('#toast').classList.remove('on'); const page = el('div', 'case paper', `<h2>My report: Kansas, ${low(L.name)}</h2><p>I <b>claim</b> this ${D.thing} was once <b>${L.phrase}</b>.</p><p>My <b>evidence</b> is:</p><div class="slot"></div><div class="slot"></div><p class="because">This fits because:</p><div class="slot why"></div>`), tray = el('div', 'cards'); work.append(page, tray);
    say(D.start); const slots = page.querySelectorAll('.slot'), ev = [];
    await new Promise(r => shuffle([...good, ...weak, ...others]).forEach(n => { const [id, text, ok, why] = NOTES[n], b = el('button', 'ncard', `<img src="${fossilSrc(id)}" alt=""><span>${text}</span>`); b.onclick = () => {
      if (D.light && !slips && (layerOf(id) !== l || !ok)) { slips++; sfx.hmm(); say('Hmm. Check that note. Is it from this place, and does it tell you about the habitat?'); return; }
      if (layerOf(id) !== l) { sfx.hmm(); b.disabled = true; say(`Check your map. That fossil came from the ${low(LAYERS[layerOf(id)].name)}, not this one.`); return; }
      if (!ok) { sfx.hmm(); b.disabled = true; say(why); return; }
      sfx.find(); slots[ev.length].textContent = text; slots[ev.length].classList.add('full'); ev.push(text); b.disabled = true; b.classList.add('used'); if (ev.length === 2) r(); else say('That is strong evidence. Choose one more.'); }; tray.append(b); }));
    tray.replaceChildren(); say('Now explain it. How does your evidence fit the claim?'); const W = WHY[l];
    await new Promise(r => shuffle([[W[0], null], W[1], W[2]]).forEach(([t, why]) => { const b = el('button', 'opt', t); b.onclick = () => { if (why) { sfx.hmm(); b.disabled = true; b.classList.add('off'); say(why); return; } sfx.win(); slots[2].textContent = t; slots[2].classList.add('full'); r(); }; tray.append(b); }));
    tray.replaceChildren(); K().claims[l] = { ev, why: W[0] }; save(); learn('evidence'); await say('A claim, two pieces of evidence, and a reason. That is a real science report.', 'Next');
  }

  /* ---------- a teammate disagrees ---------- */
  async function disagree() {
    G.place('Kansas · team talk');
    clear(); bg('grassland'); setFx('seeds'); await say('I read your reports, but I do not agree yet. Scientists ask each other hard questions. Can you change my mind?', 'Let’s hear it', 'Sam');
    clear(); say('Kansas is grassland now. I think it was always grassland. Which fossil would prove me wrong?', null, 'Sam');
    const shelf = el('div', 'shelf'); shelf.style.top = '24%'; work.append(shelf);
    const pick = await new Promise(r => shuffle([['fish', 1], ['kstump', 1], ['horsejaw', 0], ['mammoth', 0]]).forEach(([id, ok]) => { const c = el('button', 'chip', `<img src="${fossilSrc(id)}" alt="">${G.FOSSILS[id].name}`); c.onclick = () => { if (ok) { sfx.find(); r(id); } else { sfx.hmm(); c.disabled = true; c.style.opacity = .4; say('That animal ate grass, so it fits my idea. Show me one that could not live in a grassland.', null, 'Sam'); } }; shelf.append(c); }));
    shelf.remove(); await say(pick === 'fish' ? 'A fish? Hmm. A fish could not live in dry grass. But maybe a bird dropped it there!' : 'A big stump with roots? Hmm. That takes a lot of trees. But what about the fish? Maybe a bird just dropped it there!', 'Answer Sam', 'Sam');
    const m = K().map; say('Look at your site map. What is the best answer to Sam?');
    await ask('What will you tell Sam?', shuffle([[`We found a fish, a shark tooth, and a sea shell in the same layer${m.fish ? ` (${m.fish}, ${m.shark}, ${m.clam})` : ''}`, 1], ['Birds do not like to eat fish with lots of bones', 0, 'Lots of birds eat fish. Use what you found in the ground.'], ['The fish is too old for a bird to have dropped it', 0, 'Birds are very old too, so a bird could have dropped it back then. What else was in that layer?']]));
    await say('Three sea animals, all in one layer. A bird did not do that! OK, but maybe the ocean and the grassland were here at the same time.', 'Answer Sam', 'Sam');
    say('Think about the wall. Where was each fossil?');
    await ask('What will you tell Sam?', shuffle([['They were in different layers, and the deeper layer formed first', 1], ['Oceans and grasslands can look the same from far away', 0, 'They are very different habitats. Think about where you dug.'], ['The mammoth could swim out into the ocean to the fish', 0, 'Then they would be in the same layer. Were they?']]));
    sfx.win(); await say('You changed my mind! Good evidence can do that. I agree with your reports now.', 'Thanks, Sam', 'Sam');
  }

  /* ---------- timeline ---------- */
  async function timeline() {
    G.place('Kansas · then and now');
    clear(); bg('kwallwide'); setFx('dust'); const box = el('div', 'tl paper', '<h2>Put Kansas in order, from oldest to newest</h2><div class="line"></div><div class="pool"></div>'), line = box.querySelector('.line'), pool = box.querySelector('.pool'); work.append(box);
    for (let i = 0; i < 3; i++) line.append(el('div', 'ts', `<small>${['Oldest', 'Next', 'Newest fossils'][i]}</small>`)); line.append(el('div', 'ts full', '<small>Today</small><img src="art/grassland.webp" alt=""><b>Grass and farms</b>')); let n = 0;
    say('New layers pile up on top of old ones, like dirty clothes in a basket. Tap the cards in order, oldest first.');
    await new Promise(r => shuffle(ORDER).forEach(l => { const L = LAYERS[l], b = el('button', 'tc', `<img src="art/${L.truth}.webp" alt=""><b>${G.HABITATS[L.truth].name}</b><span>${L.name}</span>`); b.onclick = () => { if (ORDER[n] === l) { sfx.find(); const s = line.children[n]; s.classList.add('full'); s.append(Object.assign(new Image(), { src: `art/${L.truth}.webp`, alt: '' }), el('b', '', G.HABITATS[L.truth].name), el('span', '', L.age)); b.remove(); if (++n === 3) r(); } else { sfx.hmm(); say(n ? 'Think about the basket. Of the layers that are left, which one is deeper?' : 'Think about the basket. Which clothes went in first: the ones on top, or the ones at the bottom?'); } }; pool.append(b); }));
    const g = K().guess; await say(g === 'low' ? 'At the start, you predicted that the bottom layer was the oldest. You were right!' : `At the start, you predicted the ${low(LAYERS[g || 'top'].name)} was the oldest. Now the evidence shows it was the bottom one. Scientists change their minds too.`, 'Watch it happen');
    clear(); $hide(); const caps = [['low', 'About 300 million years ago, this same spot in Kansas was a wet forest of ferns and giant trees.'], ['mid', 'About 80 million years ago, an ocean covered this same spot in Kansas. Sharks swam here.'], ['top', 'Thousands of years ago, mammoths and horses walked through the grass, right here in Kansas.']];
    for (const [l, t] of caps) { const L = LAYERS[l]; clear(); bg(l === 'low' ? 'swamp' : L.truth); setFx(G.HABITATS[L.truth].fx); if (l !== 'low') livingScene(L.ids, L.truth, true); work.append(el('div', 'banner', L.age)); sfx.find(); await say(t, 'Next'); }
    clear(); bg('grassland'); setFx('seeds'); work.append(el('div', 'banner', 'Today')); await say('One place, three lost worlds, and you found them all with evidence. Great work in Kansas.', 'Finish Kansas');
  }
  const $hide = () => { document.querySelector('#radio').hidden = true; };

  async function pause(title, text, next, home = 'grassland') {
    $hide(); clear(); bg(home); setFx('seeds'); const d = sheet(`<h2>${title}</h2><p>${text}</p><p>Your work is saved on this Chromebook, so this is a good place to stop.</p><div class="acts"><button class="go" data-go="on">${next}</button><button class="quiet" data-go="stop">Stop for today</button></div>`); G.speak(`${title}. ${text}`); const g = await pressed(d, '[data-go]'); cover.replaceChildren(); return g;
  }

  /* ---------- the expedition, one saved step at a time ---------- */
  const steps = [
    ['Arriving', async () => {
      G.place('Kansas · today'); bg('grassland'); setFx('seeds'); await say('This is Kansas today. It is mostly grass and farms, and the nearest ocean is very far away. But what was here before?', 'Let’s find out');
      $hide(); const ride = el('div', 'ride', '<img src="art/kwall.webp" alt="A tall rock wall with three layers">'); work.append(ride); if (!REDUCED) await ride.firstChild.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(0)', offset: .1 }, { transform: `translateY(calc(-100% + ${work.clientHeight}px))`, offset: .92 }, { transform: `translateY(calc(-100% + ${work.clientHeight}px))` }], { duration: 8000, easing: 'ease-in-out' }).finished; ride.remove();
      bg('kwallwide'); G.place('Kansas · the quarry wall'); await say('This quarry wall is in Kansas, and so is every layer in it. Each layer formed at a different time, so each one shows what this <b>same spot</b> was like long ago.', 'Got it'); bg('kwallwide'); say('Make a prediction: which layer do you think is the <b>oldest</b>?'); K().guess = await wallPicker('Which layer is the oldest?'); save(); await say('Good prediction. Let’s dig and see if the evidence agrees.', 'Get my tools');
    }],
    ...[0, 1, 2].map(i => ['Dig site', async () => {
      clear(); G.place('Kansas · the quarry wall'); bg('kwallwide'); setFx('dust'); say(i ? 'Which layer do you want to dig next?' : 'You are the dig leader. Which layer do you want to start with?'); const l = i === 2 ? ORDER.find(q => !K().dug.includes(q)) : await wallPicker('Choose a layer to dig', null, K().dug);
      if (i === 2) await say(`One layer left: the ${low(LAYERS[l].name)}. Let’s finish the dig.`, 'Dig'); clear(); G.place(`Kansas · ${low(LAYERS[l].name)} of the wall`); bg(LAYERS[l].bg); setFx('dust'); await DIG[l](); K().dug.push(l); save(); clear(); await say(i === 2 ? 'That is the last one. Nine fossils, all mapped and packed!' : 'Great work in this layer.', 'Next');
    }]),
    ['Dig site', () => pause('The dig is done!', 'You dug three layers and packed nine fossils. Next stop: the fossil lab.', 'Go to the lab')],
    ['Fossil lab', openJacket], ['Fossil lab', () => cleanFossil('horsejaw')], ['Fossil lab', () => puzzle()],
    ['Fossil lab', async () => { await magnify('fish', true); await magnify('horsejaw'); await magnify('fern'); }],
    ['Fossil lab', () => pause('Lab work done!', 'Your journal is full of notes. Next, use them to prove what Kansas was like.', 'Write my reports')],
    ...ORDER.map(l => ['Reports', async () => { const L = LAYERS[l]; G.place(`Kansas · ${low(L.name)} of the wall`); await claimScene({ ids: L.ids, truth: L.truth, home: L.bg, scene: l === 'low' ? 'swamp' : null, ask: `These fossils came from the ${low(L.name)} of the Kansas wall. What was Kansas like when they were alive?` }); await buildCase(l); }]),
    ['Team talk', disagree], ['Timeline', timeline]
  ];
  async function run(from) {
    preload(['kwall', 'kwallwide', 'k_top', 'k_mid', 'k_low', 'lab', 'swamp', 'jacket'].map(n => `art/${n}.webp`));
    const k = K(); if (from != null) k.step = Math.min(steps.length - 1, Math.max(0, from)); if (k.step >= steps.length) { state().k = null; K(); }
    while (K().step < steps.length) { const i = K().step; clear(); cover.replaceChildren(); sub(`Kansas, part ${i + 1} of ${steps.length}: ${steps[i][0].toLowerCase()}`); G.reseed(40 + i); if (await steps[i][1]() === 'stop') { K().step = i + 1; save(); return 'stop'; } K().step = i + 1; save(); }
  }
  run.kit = { use: n => { slot = n; }, K, ask, low, spotsFor, mapLayer, puzzle, buildCase, pause };
  return run;
};
