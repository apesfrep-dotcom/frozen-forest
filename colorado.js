// The Home Dig: northern Colorado. Kids use what they learned in Kansas, with less help.
// It borrows its tools from kansas.js (T) and game.js (G). Progress is kept in state().c.
window.coloradoExpedition = G => {
  'use strict';
  const { el, say, clear, bg, setFx, work, shuffle, wait, sfx, scrape, preload, save, state, dig, claimScene, livingScene, showFind, fossilSrc, pressed, cover, learn, REDUCED, sub, toast } = G;
  const T = kansasExpedition(G).kit; T.use('c'); const { K, ask, low } = T;

  const SITES = {
    river: { name: 'Riverbank near Milliken', short: 'Riverbank', bg: 'k_top', ids: ['tusk', 'legbone', 'mammoth'], truth: 'grassland', right: 'Grass for miles! A mammoth could eat all day here.', phrase: 'a grassland', age: 'More than 10,000 years ago' },
    sea: { name: 'Shale near Loveland', short: 'Shale', bg: 'c_sea', ids: ['ammonite', 'baculite', 'clam'], truth: 'ocean', phrase: 'an ocean', age: 'About 70 million years ago' },
    road: { name: 'Road cut near Brighton', short: 'Road cut', bg: 'c_road', ids: ['palm', 'leaf', 'wood'], truth: 'forest', phrase: 'a forest', age: 'About 68 million years ago', scene: 'palms' }
  };
  const ORDER = ['sea', 'road', 'river'];
  const NOTES = {
    tooth: ['mammoth', 'A flat tooth for grinding tough plants', true], leg: ['legbone', 'A thick leg for walking on open land', true], tusk: ['tusk', 'The tusk is long and cracked', false, 'That is true, but it does not tell you about the habitat. What did this animal eat?'],
    coil: ['ammonite', 'A coiled shell from an animal that swam', true], straight: ['baculite', 'A long shell from an animal that swam', true], rib: ['clam', 'A shell from an animal that lives in water', true], round: ['ammonite', 'It was inside a round rock', false, 'That tells you how it was buried. What kind of animal was it?'],
    fan: ['palm', 'A giant palm leaf', true], wide: ['leaf', 'A wide leaf from a tree', true], rings: ['wood', 'A log with rings and bark', true], brk: ['palm', 'The leaf broke into pieces', false, 'That happened when we dug it up. What does the leaf tell you about this place?']
  };
  const siteOf = id => ORDER.find(s => SITES[s].ids.includes(id));
  const WHY = {
    sea: ['Animals with shells like these swim and live in salt water', ['Shells are pretty and easy to find', 'That may be true, but it does not tell us about the habitat.'], ['The rock is dark grey', 'That is about the rock. What did these animals need to live?']],
    road: ['Big leaves and tall trees need warm, rainy weather', ['Leaves are lighter than bones', 'True, but it does not explain what this place was like.'], ['The road crew found them', 'That is how we got them. What did these plants need to grow?']],
    river: ['An animal with flat teeth needs lots of grass to eat', ['Mammoths were bigger than horses', 'True, but size does not tell us about the habitat.'], ['The flood washed the bones out', 'That is how we found them. What did this animal need to live?']]
  };
  const CASE = { LAYERS: SITES, NOTES, WHY, layerOf: siteOf, thing: 'place', light: true, start: 'You know how this works now. Choose <b>two</b> notes that help prove your claim.' };

  /* ---------- the map: drawn from real latitudes and longitudes ---------- */
  const px = lon => (lon + 106.1) / 2.8 * 1600, py = lat => (40.85 - lat) / 1.38 * 900;
  const path = a => 'M' + a.map(([la, lo]) => `${px(lo).toFixed(0)} ${py(la).toFixed(0)}`).join('L');
  const PLATTE = [[39.69, -105.02], [39.76, -105.0], [39.87, -104.91], [39.99, -104.83], [40.1, -104.83], [40.22, -104.84], [40.33, -104.8], [40.38, -104.69], [40.39, -104.56], [40.35, -104.35], [40.33, -104.1], [40.27, -103.8], [40.36, -103.45], [40.62, -103.2]];
  const POUDRE = [[40.69, -105.4], [40.68, -105.22], [40.6, -105.08], [40.5, -104.94], [40.47, -104.85], [40.44, -104.72], [40.42, -104.6]], THOMPSON = [[40.37, -105.53], [40.42, -105.3], [40.4, -105.08], [40.35, -104.95], [40.35, -104.8]];
  const TOWNS = [['Fort Collins', 40.585, -105.084, 2], ['Greeley', 40.423, -104.709, 1], ['Denver', 39.739, -104.99, 1], ['Loveland', 40.398, -105.075, 0], ['Milliken', 40.329, -104.855, 0], ['Brighton', 39.985, -104.821, 1]];
  const PIN = { river: [40.335, -104.85], sea: [40.404, -105.08], road: [39.985, -104.83] };
  function mapPic(done, pick) {
    const hills = Array.from({ length: 46 }, (_, i) => { const x = (i * 97) % 470 - 10 + (i % 3) * 8, y = 60 + (i * 53) % 820, s = 34 + (i * 31) % 34; return [x, y, s]; }).sort((a, b) => a[1] - b[1]).map(([x, y, s]) => `<path d="M${x - s} ${y}L${x} ${y - s * 1.25}L${x + s} ${y}Z" fill="#8c7a63"/><path d="M${x} ${y - s * 1.25}L${x + s} ${y}L${x + s * .15} ${y}Z" fill="#6f5f4c"/><path d="M${x - s * .3} ${y - s * .88}L${x} ${y - s * 1.25}L${x + s * .3} ${y - s * .88}L${x + s * .1} ${y - s * .78}L${x - s * .08} ${y - s * .95}Z" fill="#fff"/>`).join('');
    const route = [...done, pick].filter(Boolean).map(s => PIN[s]);
    return `<svg viewBox="0 0 1600 900" aria-hidden="true"><defs><linearGradient id="cg"><stop offset="0" stop-color="#a99a7c"/><stop offset=".3" stop-color="#bcb68a"/><stop offset=".42" stop-color="#d3cd98"/><stop offset="1" stop-color="#e3d9a6"/></linearGradient></defs><rect width="1600" height="900" fill="url(#cg)"/>${hills}${[POUDRE, THOMPSON].map(r => `<path d="${path(r)}" fill="none" stroke="#4d8fb5" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}<path d="${path(PLATTE)}" fill="none" stroke="#3a7ea6" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><text x="${px(-104.2)}" y="${py(40.4)}" font-size="30" fill="#1f5878" font-style="italic">South Platte River</text><text x="60" y="${py(40.12)}" font-size="34" fill="#fff" stroke="#4b3f30" stroke-width="7" paint-order="stroke">Rocky Mountains</text>${route.length > 1 ? `<path d="${path(route)}" fill="none" stroke="#b3261e" stroke-width="8" stroke-dasharray="4 18" stroke-linecap="round"/>` : ''}${TOWNS.map(([n, la, lo, d]) => `<circle cx="${px(lo)}" cy="${py(la)}" r="10" fill="#1d2a33" stroke="#fff" stroke-width="4"/><text x="${px(lo) + (d ? 20 : 0)}" y="${py(la) + [46, 11, -14][d]}" text-anchor="${d ? 'start' : 'middle'}" font-size="36" font-weight="700" fill="#1d2a33" stroke="#f3edc9" stroke-width="7" paint-order="stroke">${n}</text>`).join('')}</svg>`;
  }
  function travel(text) {
    clear(); setFx(''); G.place('Northern Colorado · map'); if (!K().dug.includes('river')) K().dug.push('river'); const done = K().dug, box = el('div', 'cmap', mapPic(done)); work.append(box); say(text);
    return new Promise(r => Object.keys(SITES).forEach(s => { const was = done.includes(s), b = el('button', 'pin' + (was ? ' done' : ''), `<i></i><span>${was ? 'Done' : SITES[s].short}</span>`); b.style.left = px(PIN[s][1]) / 16 + '%'; b.style.top = py(PIN[s][0]) / 9 + '%'; b.setAttribute('aria-label', SITES[s].name); b.disabled = was; b.onclick = async () => { sfx.find(); box.querySelectorAll('.pin').forEach(x => { x.disabled = true; }); box.querySelector('svg').outerHTML = mapPic(done, s); b.classList.add('go2'); await wait(REDUCED ? 200 : 1300); r(s); }; box.append(b); }));
  }

  /* ---------- plan the dig, then pack it ---------- */
  async function planDig() {
    const P = ['Uncover the fossil with tools', 'Map the spot where it was found', 'Wrap it so it will not crack', 'Take it to the lab']; let n = 0;
    const box = el('div', 'opts paper tight', '<h2>Put the steps in order. What comes first?</h2>'); work.append(box);
    say('You are the lead scientist now, so you make the plan.');
    await new Promise(r => shuffle(P).forEach(t => { const b = el('button', 'opt', t); b.onclick = () => { if (P[n] === t) { sfx.find(); b.disabled = true; b.classList.add('yes'); b.prepend(el('b', 'num', ++n)); if (n === 4) setTimeout(r, 500); } else { sfx.hmm(); say(['You cannot do that yet. The fossil is still stuck in the ground!', 'Wait! Once it moves, nobody will know where it was. What should you do first?', 'It could crack on a bumpy ride. What does it need?'][n]); } }; box.append(b); }));
    box.remove(); await say('Great plan. Your team is ready.', 'Start digging');
  }
  async function label() {
    clear(); bg('k_top'); const need = ['Near Milliken, Colorado', `Square ${K().map.tusk || 'B2'}`, 'Sandy riverbank layer'], box = el('div', 'opts paper tight', '<h2>Write the label. Choose the 3 facts the lab needs.</h2>'); work.append(box); let n = 0;
    say('The tusk is wrapped and ready to go. What should the label say?');
    await new Promise(r => shuffle([...need.map(t => [t]), ['It was a sunny day', 'That is nice to know, but it does not help the lab study the fossil.'], ['Sam carried the tools', 'Thanks, Sam! But the lab needs to know where the fossil came from.']]).forEach(([t, why]) => { const b = el('button', 'opt', t); b.onclick = () => { b.disabled = true; if (why) { sfx.hmm(); b.classList.add('off'); say(why); return; } sfx.find(); b.classList.add('yes'); if (++n === 3) setTimeout(r, 400); }; box.append(b); }));
    box.remove(); await say('Perfect. Now anyone who opens it will know exactly where it was found.', 'Next');
  }

  /* ---------- round rocks: some have a fossil inside, some do not ---------- */
  async function crackRocks() {
    clear(); bg('c_sea'); setFx('dust'); await say('Long ago, hard round rocks formed around some of the shells in this shale. To look inside, you have to crack them open.', 'Let me try');
    say('Bits of rock will fly! What do you need before you swing a hammer?');
    await ask('What should you put on first?', shuffle([['Safety glasses', 1], ['A warm hat', 0, 'That will keep your head warm, but what could flying bits of rock hurt?'], ['Nothing, I am ready', 0, 'Not yet! Flying bits of rock could hurt you. What part of you needs to be protected?']]));
    clear(); say('Tap a round rock three times to crack it. Some have a fossil inside, and some are empty.'); const tex = new Image(); tex.src = 'art/k_top.webp'; try { await tex.decode(); } catch (e) {}
    const spots = shuffle([[14, 33], [34, 27], [55, 36], [77, 28], [24, 62], [46, 65], [69, 61]]), inside = [...shuffle(['ammonite', 'baculite', 'clam']), null, null, null, null], mix = shuffle(inside); let left = 3;
    await new Promise(done => spots.forEach(([x, y], i) => {
      const id = mix[i], b = el('button', 'nod'); b.style.left = x + '%'; b.style.top = y + '%'; b.setAttribute('aria-label', `Round rock ${i + 1}`); if (id) b.append(Object.assign(new Image(), { src: fossilSrc(id), alt: '' }));
      const half = [0, 1].map(k => { const c = el('canvas', 'nh h' + k); c.width = 300; c.height = 260; const g = c.getContext('2d'); g.save(); g.beginPath(); for (let a = 0; a < 26; a++) { const t = a / 26 * 6.283, r = 1 + .035 * Math.sin(a * 2.3 + i * 3); g.lineTo(150 + Math.cos(t) * 138 * r, 130 + Math.sin(t) * 114 * r); } g.closePath(); g.clip(); g.beginPath(); for (let q = 0; q <= 10; q++) g.lineTo(150 + (k ? -2 : 2) + Math.sin(q * 2 + i) * 12, q * 26); g.lineTo(k ? 300 : 0, 260); g.lineTo(k ? 300 : 0, 0); g.closePath(); g.clip(); g.drawImage(tex, 160 * i, 90 * i, 420, 364, 0, 0, 300, 260); g.fillStyle = '#6e584055'; g.fillRect(0, 0, 300, 260); const s = g.createRadialGradient(105, 75, 10, 150, 130, 150); s.addColorStop(0, '#fff8'); s.addColorStop(.45, '#0000'); s.addColorStop(1, '#000c'); g.fillStyle = s; g.fillRect(0, 0, 300, 260); g.restore(); b.append(c); return c; });
      let hp = 3, over = false; b.onclick = async () => {
        if (over || work.querySelector('.find')) return; scrape(.3, .09, 2300); hp--; if (!REDUCED) b.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-49%,-52%)' }, { transform: 'translate(-50%,-50%)' }], 120);
        half.forEach(c => { const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'source-atop'; g.beginPath(); for (let q = 0; q <= 10; q++) g.lineTo(150 + Math.sin(q * 2 + i) * 12, q * 26); g.strokeStyle = '#140d06'; g.lineWidth = (3 - hp) * 4; g.stroke(); g.restore(); });
        if (hp > 0) return; over = true; scrape(.4, .3, 1100); b.classList.add('split'); await wait(REDUCED ? 100 : 650);
        if (!id) { b.disabled = true; toast('Empty! That happens a lot.'); return; } await showFind(id); if (--left === 0) done();
      }; work.append(b);
    }));
    clear(); K().notes.push('coil', 'straight', 'rib', 'round'); save(); await say('Three shells, and I bet you cracked some empty ones too. Real fossil hunters do that all the time.', 'Next');
  }

  async function roadCut() {
    clear(); bg('c_road'); setFx('dust'); await say('A road crew was digging here and saw leaf shapes in the rock. They stopped their machines and called us.', 'Let’s hurry');
    clear(); say('You know these tools. Get all three fossils out safely.'); await dig('c_road', [{ id: 'leaf', x: 11, y: 22, w: 10 }, { id: 'palm', x: 36, y: 34, w: 17 }, { id: 'wood', x: 66, y: 24, w: 14 }]);
    await T.puzzle({ id: 'palm', seed: 11, nx: 3, ny: 2, start: 'The palm leaf was too big to lift in one piece. Fit it back together.', miss: 'Not there. Follow the lines in the leaf.', end: 'What a huge leaf! Real palm leaves like this have been found in Colorado rock.' });
    K().notes.push('fan', 'wide', 'rings', 'brk'); save();
  }
  async function site(s) { G.place(`Northern Colorado · ${SITES[s].name.toLowerCase()}`); if (s === 'sea') await crackRocks(); else await roadCut(); K().dug.push(s); save(); }

  /* ---------- a drill core shows which rock is deeper ---------- */
  const CORE = [['river', 'Sand and gravel'], ['road', 'Brown rock with bits of leaves'], ['sea', 'Dark shale with bits of shell']];
  async function core() {
    G.place('The lab · rock core from near Greeley');
    clear(); bg('lab'); await say('We dug in three different places, so there was no wall to compare them. But a well driller near Greeley sent us this.', 'What is it?');
    const box = el('div', 'core'); CORE.forEach(([s, t], i) => { const d = el('div', 'cb', `<span>${t}</span>`); d.style.backgroundImage = `url(art/${SITES[s].bg}.webp)`; box.append(d); }); const side = el('div', 'cside'); work.append(box, side); box.append(el('small', 'ctop', 'Top of the ground'), el('small', 'cbot', 'Deep down'));
    await say('It is a <b>core</b>, a long tube of rock pulled up from deep underground. It shows every layer in order. Match each part to one of our digs.', 'Match them');
    const bands = box.querySelectorAll('.cb');
    for (const n of shuffle([0, 1, 2])) {
      bands.forEach(b => b.classList.remove('now')); bands[n].classList.add('now'); const want = CORE[n][0]; say('Look at the glowing part. Which dig does it match?'); side.replaceChildren();
      await new Promise(r => ORDER.forEach(s => { if (box.querySelector(`[data-s=${s}]`)) return; const b = el('button', 'ncard', `${SITES[s].ids.slice(0, 2).map(i => `<img src="${fossilSrc(i)}" alt="">`).join('')}<span>${SITES[s].name}</span>`); b.onclick = () => { if (s === want) { sfx.find(); bands[n].dataset.s = s; bands[n].append(...SITES[s].ids.slice(0, 2).map(i => Object.assign(new Image(), { src: fossilSrc(i), alt: '' }))); r(); } else { sfx.hmm(); b.disabled = true; say('Compare the bits in the rock to the fossils from each dig.'); } }; side.append(b); }));
    }
    bands.forEach(b => b.classList.remove('now')); side.replaceChildren(); say('Now read the core like a story. Which habitat was here <b>first</b>?');
    await new Promise(r => shuffle(ORDER).forEach(s => { const t = SITES[s].truth, b = el('button', 'ncard', `<img src="art/${t}.webp" alt=""><span>${G.HABITATS[t].name}</span>`); b.onclick = () => { if (s === 'sea') { sfx.win(); b.classList.add('used'); r(); } else { sfx.hmm(); b.disabled = true; say('Remember the basket of clothes. Which part of the core went in first?'); } }; side.append(b); }));
    await say('Yes! First an ocean, then a forest, then a grassland. You read that right out of the rock.', 'Next');
  }

  async function debate() {
    G.place('Northern Colorado · team talk');
    clear(); bg('river'); setFx('seeds'); await say('Wait a minute. Kansas went from forest, to ocean, to grassland. Colorado is right next door, so it must have changed in the same order!', 'Answer Sam', 'Sam');
    say('Is Sam right? Use your evidence.');
    await ask('What will you tell Sam?', shuffle([['No. In the core, the sea shells are deeper than the leaves, so the ocean came first', 1], ['Yes. Places that are close together always change in the same order', 0, 'Check the core. Which fossils were at the very bottom?'], ['No. Colorado never had an ocean at all', 0, 'Then where did the coiled shells come from?']]));
    await say('Oh! So you cannot just guess from the place next door. You have to check the rocks.', 'Right', 'Sam');
    clear(); const row = (n, a) => `<div class="cmpr"><b>${n}</b>${a.map(h => `<figure><img src="art/${h}.webp" alt=""><figcaption>${G.HABITATS[h].name}</figcaption></figure>`).join('<i>&#9654;</i>')}</div>`;
    const c = el('div', 'cmp paper', row('Kansas', ['forest', 'ocean', 'grassland']) + row('Colorado', ['ocean', 'forest', 'grassland'])); work.append(c); say('Here are both places, from oldest to newest. What is <b>true</b> about both of them?');
    const box = el('div', 'cmpa'); work.append(box);
    await new Promise(r => shuffle([['Both were under an ocean at some time', null], ['Both were a forest first', 'Look at the first picture in each row. Do they match?'], ['Both were deserts long ago', 'Look at all the pictures. Do you see a desert?']]).forEach(([t, why]) => { const b = el('button', 'opt', t); b.onclick = () => { if (why) { sfx.hmm(); b.disabled = true; b.classList.add('off'); say(why); } else { sfx.find(); b.classList.add('yes'); r(); } }; box.append(b); }));
    await say('Right. Places can change again and again, and fossils help us figure out how.', 'See it happen');
  }
  async function goBack() {
    const caps = [['sea', 'About 70 million years ago, salt water covered this place. Animals with coiled shells swam by.'], ['road', 'About 68 million years ago, the ocean was gone. Palm trees grew in a warm, wet forest.'], ['river', 'More than 10,000 years ago, mammoths walked through the grass.']];
    for (const [s, t] of caps) { const L = SITES[s]; clear(); bg(L.scene || L.truth); setFx(G.HABITATS[L.truth].fx); if (!L.scene) livingScene(L.ids, L.truth, true); work.append(el('div', 'banner', L.age)); sfx.find(); await say(t, 'Next'); }
    clear(); bg('river'); setFx('seeds'); work.append(el('div', 'banner', 'Today')); await say('And this is northern Colorado today. People live here now, right on top of all those lost habitats.', 'Next');
  }
  async function ownWords() {
    clear(); bg('river'); const box = el('div', 'own paper', '<h2>Tell it in your own words</h2><p>Finish this: <b>Northern Colorado was not always a grassland. I know because</b></p><textarea maxlength="600" aria-label="Your report" placeholder="Type here"></textarea><div class="acts"><button class="go">Save my report</button><button class="skip">Skip this</button></div>'), t = box.querySelector('textarea'); t.value = K().own || ''; work.append(box);
    say('This is your last job here. Type what you found out. Use your fossils as evidence.');
    const wrote = await new Promise(r => { box.querySelector('.go').onclick = () => { if (t.value.trim().length < 12) { sfx.hmm(); say('Tell me a little more. Which fossil helped you know?'); t.focus(); return; } r(true); }; box.querySelector('.skip').onclick = () => r(false); });
    K().own = wrote ? t.value.trim() : K().own || ''; save(); sfx.win(); box.remove(); await say(wrote ? 'Saved! Your report is in your journal, and you can print it there.' : 'OK. You can write it on paper from the printed journal.', 'Finish Colorado');
  }

  const steps = [
    ['The river', async () => {
      G.place('Northern Colorado · South Platte River'); bg('river'); setFx('seeds'); await say('This is northern Colorado. A flood just came down the South Platte River, and it cut deep into the bank.', 'Did it uncover anything?');
      await say('Maybe! Someone found a piece of old bone in the sand. Water carries pieces <b>down</b> the river. Find where they came from.', 'Start looking');
      say('You know what to do. Search the ground and follow the pieces.');
      await G.followTrail({ src: 'river', bit: 'legbone', lump: 'tusk', size: .72, trail: RIVER.trail, source: RIVER.source, start: RIVER.start, lost: ['Look on the sand for a small brown piece of bone.', 'The river carried the pieces down to here. Look farther up the river for the next one.', 'The pieces stop near the cut bank. Look for something that sparkles.'], first: 'A piece of bone! The water carried it down the river. So which way should you go?', more: 'Another one. You are getting closer.', all: 'No more pieces past this spot. Tap the place in the bank where they came from.', wait: 'Good eye! First mark all the loose pieces, so none of them get lost.', end: 'Something big is sticking out of that bank. Let’s find out what it is.' });
    }],
    ['Riverbank dig', async () => { G.place('Northern Colorado · riverbank near Milliken'); clear(); bg('k_top'); setFx('dust'); await planDig(); clear(); const L = SITES.river, s = T.spotsFor(L.ids); say('Use the right tool at the right time. You have got this.'); await dig('k_top', s); clear(); bg('k_top'); await T.mapLayer(s, true); await label(); K().notes.push('tooth', 'leg', 'tusk'); K().dug.push('river'); save(); }],
    ['Second dig', async () => { await site(await travel('One dig done! Two more places have old rock to study. Where should we go next?')); }],
    ['Third dig', async () => { await site(await travel('One more stop on the map. Tap it to go there.')); }],
    ['Camp', () => T.pause('All three digs are done!', 'You found nine fossils in three places. Next, figure out what they tell us.', 'Write my reports', 'river')],
    ...ORDER.map(s => ['Reports', async () => { const L = SITES[s]; G.place(`Northern Colorado · ${L.name.toLowerCase()}`); await claimScene({ ids: L.ids, truth: L.truth, home: L.bg, scene: L.scene, right: L.right, ask: `${L.name}. What habitat was here when these were alive?` }); await T.buildCase(s, CASE); }]),
    ['The core', core], ['Team talk', debate], ['Long ago', goBack], ['My report', ownWords]
  ];
  // Where the bone pieces lie in the river picture (2560 x 1440 map).
  const RIVER = { trail: [[363, 1216], [917, 1080], [1262, 872], [1493, 738]], source: [1960, 618], start: [560, 1100, 1.8] };
  return async function run(from) {
    preload(['river', 'c_sea', 'c_road', 'k_top', 'palms', 'lab'].map(n => `art/${n}.webp`));
    const k = K(); if (from != null) k.step = Math.min(steps.length - 1, Math.max(0, from)); if (k.step >= steps.length) { state().c = null; K(); }
    while (K().step < steps.length) { const i = K().step; clear(); cover.replaceChildren(); sub(`Colorado, part ${i + 1} of ${steps.length}: ${low(steps[i][0])}`); G.reseed(70 + i); if (await steps[i][1]() === 'stop') { K().step = i + 1; save(); return 'stop'; } K().step = i + 1; save(); }
  };
};
