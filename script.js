(() => {
  // ====== SETTINGS (egulo bodle nite paro) ======
  const CFG = {
    sounds: { bg: 'sound1.mp3', end: 'sound2.mp3', kill: 'kill.mp3' }, // kill.mp3 na dile problem nai
    lives: 3,
    hitRadius: window.matchMedia('(pointer:coarse)').matches ? 54 : 40, // mosa te tap korar sahojjo (boro = sohoj)
    startTime: 4.2, minTime: 1.5,  // mosa ke pouchhate koto second lage (komle kothin)
    killLines: ['হা হা হা 😂', 'হি হি হি 🤣', 'ধপাস! 😆'],
    biteLines: ['উফ! 😖', 'আহ্! 😫', 'কে রে?! 😠']
  };

  const $ = id => document.getElementById(id);
  const svg = $('scene'), mosa = $('mosa'), path = $('path'), target = $('target');
  const faceG = $('faceG'), faceImg = $('faceImg'), outline = $('faceOutline');
  const bubble = $('bubble'), bubbleText = $('bubbleText'), splat = $('splat');
  const overlay = $('overlay'), startBtn = $('startBtn');

  // ====== SOUND ======
  const mk = (src, loop) => { const a = new Audio(src); a.loop = !!loop; a.preload = 'auto'; return a; };
  const bg = mk(CFG.sounds.bg, true); bg.volume = 0.5;
  const endS = mk(CFG.sounds.end), killS = mk(CFG.sounds.kill);
  const play = a => { try { a.currentTime = 0; const p = a.play(); p && p.catch(() => {}); } catch (e) {} };
  const playBg = () => { try { const p = bg.play(); p && p.catch(() => {}); } catch (e) {} };

  // ====== FACE ======
  // Default: face.png thakle seta, na thakle built-in aka mukh. User nijer photo choose korle seta mone thake.
  const FACE_KEY = 'mosaFace';
  const setFace = url => { faceImg.style.display = ''; faceImg.setAttribute('href', url); };
  const DEFAULTS = ['face.png', 'face.jpg', 'face.jpeg', 'face.webp']; let di = 0;
  faceImg.addEventListener('error', () => {
    if (faceImg.getAttribute('href') === DEFAULTS[di] && di < DEFAULTS.length - 1) { di++; faceImg.setAttribute('href', DEFAULTS[di]); }
    else faceImg.style.display = 'none';
  });
  try { const saved = localStorage.getItem(FACE_KEY); if (saved) setFace(saved); } catch (e) {}

  $('faceInput').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 204; c.height = 228;
      const sc = Math.max(c.width / img.width, c.height / img.height), w = img.width * sc, h = img.height * sc;
      c.getContext('2d').drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
      const d = c.toDataURL('image/jpeg', 0.85);
      setFace(d);
      try { localStorage.setItem(FACE_KEY, d); } catch (err) {}
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
  $('resetFace').addEventListener('click', () => {
    di = 0; setFace(DEFAULTS[0]);
    try { localStorage.removeItem(FACE_KEY); } catch (e) {}
  });

  // ====== STATE ======
  let state = 'idle', score = 0, lives = CFG.lives, m = null, wait = 0, last = 0, bubbleTimer = 0;
  let best = 0;
  try { best = +localStorage.getItem('mosaBest') || 0; } catch (e) {}

  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const restart = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };

  function hud() {
    $('score').textContent = score;
    $('best').textContent = best;
    $('hearts').textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, CFG.lives - lives));
  }
  function say(text) {
    bubbleText.textContent = text;
    bubble.style.opacity = 1;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { bubble.style.opacity = 0; }, 1000);
  }
  function showOverlay(title, text, btn) {
    $('ovTitle').innerHTML = title; $('ovText').innerHTML = text; startBtn.textContent = btn;
    overlay.classList.remove('hidden');
  }

  // ====== GAME ======
  function spawn() {
    const sx = 40 + Math.random() * 280, sy = 70;
    const tg = Math.random() < 0.5 ? { x: 82, y: 458 } : { x: 150 + Math.random() * 60, y: 498 };
    const dur = Math.max(CFG.minTime, CFG.startTime - score * 0.12);
    m = { sx, sy, tx: tg.x, ty: tg.y, t: 0, dur, x: sx, y: sy,
          ang: Math.atan2(tg.y - sy, tg.x - sx) * 180 / Math.PI - 90 };
    path.setAttribute('x1', sx); path.setAttribute('y1', sy);
    path.setAttribute('x2', tg.x); path.setAttribute('y2', tg.y);
    target.setAttribute('cx', tg.x); target.setAttribute('cy', tg.y);
    path.style.display = target.style.display = mosa.style.display = '';
  }
  function clearMosa() { m = null; path.style.display = target.style.display = mosa.style.display = 'none'; }

  function kill() {
    splat.setAttribute('x', m.x); splat.setAttribute('y', m.y); restart(splat, 'go');
    clearMosa(); wait = 0.45; score++;
    if (score > best) { best = score; try { localStorage.setItem('mosaBest', best); } catch (e) {} }
    hud(); say(rnd(CFG.killLines)); restart(faceG, 'laugh');
    try { const c = killS.cloneNode(); c.play().catch(() => {}); } catch (e) {}
  }
  function bite() {
    clearMosa(); wait = 0.7; lives--; hud(); say(rnd(CFG.biteLines)); restart(faceG, 'shake');
    outline.classList.add('bitten'); setTimeout(() => outline.classList.remove('bitten'), 700);
    if (lives <= 0) gameOver();
  }
  function gameOver() {
    state = 'over'; bg.pause(); play(endS);
    setTimeout(() => showOverlay('Game Over 😵', `Score: <b>${score}</b> &nbsp;·&nbsp; Best: <b>${best}</b>`, 'Abar khelo'), 700);
  }
  function startGame() {
    score = 0; lives = CFG.lives; wait = 0.3; clearMosa(); hud();
    state = 'playing'; overlay.classList.add('hidden'); play(bg); playBg();
  }

  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (state === 'playing') {
      if (m) {
        m.t += dt;
        const p = Math.min(1, m.t / m.dur);
        const dx = m.tx - m.sx, dy = m.ty - m.sy, len = Math.hypot(dx, dy);
        const wob = Math.sin(m.t * 10) * 8 * (1 - p * 0.5);
        m.x = m.sx + dx * p + (-dy / len) * wob;
        m.y = m.sy + dy * p + (dx / len) * wob;
        mosa.setAttribute('transform', `translate(${m.x} ${m.y}) rotate(${m.ang})`);
        if (p >= 1) bite();
      } else if ((wait -= dt) <= 0) spawn();
    }
    requestAnimationFrame(frame);
  }

  svg.addEventListener('pointerdown', e => {
    if (state !== 'playing' || !m) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (Math.hypot(p.x - m.x, p.y - m.y) <= CFG.hitRadius) kill();
  });

  $('pauseBtn').addEventListener('click', () => {
    if (state === 'playing') { state = 'paused'; bg.pause(); showOverlay('⏸ Pause', 'Game thambhe ache.', 'Chalu koro'); }
  });
  startBtn.addEventListener('click', () => {
    if (state === 'paused') { state = 'playing'; overlay.classList.add('hidden'); playBg(); }
    else startGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') { state = 'paused'; bg.pause(); showOverlay('⏸ Pause', 'Game thambhe ache.', 'Chalu koro'); }
  });

  hud();
  requestAnimationFrame(frame);
})();
