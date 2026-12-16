// Prosta gra w stylu Mario: jedna plansza, trzeba dojsc do flagi.
(function () {
  const W = 640, H = 360, GY = 300, LEVEL_W = 3200, GOAL_X = 3050;
  const GROUND = [[0, 900], [1010, 700], [1810, 500], [2420, 800]];
  const PLATFORMS = [[350, 230, 100], [560, 190, 120], [1200, 230, 120], [1450, 180, 100], [1950, 230, 100]];
  const ENEMY_DEF = [[550, 420, 800], [1100, 1020, 1400], [2000, 1830, 2250], [2650, 2450, 3000]];

  const BONE_DEF = [[200, 270], [250, 270], [300, 270], [385, 195], [610, 155], [940, 235], [970, 225], [1250, 195],
    [1490, 145], [1750, 235], [2000, 195], [2350, 235], [2600, 270], [2650, 270], [2700, 270], [2900, 270]];

  const solids = [
    ...GROUND.map(([x, w]) => ({ x, y: GY, w, h: H - GY })),
    ...PLATFORMS.map(([x, y, w]) => ({ x, y, w, h: 20 })),
  ];

  let overlay, canvas, ctx, raf, last, acc, started = false;
  const keys = { left: false, right: false, jump: false };
  let p, enemies, won, flash, bones, got;

  function reset() {
    p = { x: 40, y: 250, w: 26, h: 28, vx: 0, vy: 0, ground: false, face: 1, anim: 0 };
    enemies = ENEMY_DEF.map(([x, a, b]) => ({ x, y: GY - 26, w: 26, h: 26, a, b, d: 1, alive: true }));
  }
  function resetBones() { bones = BONE_DEF.map(([x, y]) => ({ x, y, w: 20, h: 20, taken: false })); got = 0; }
  function die() { reset(); flash = 20; }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function step() {
    if (won) return;
    p.vx = (keys.right ? 4 : 0) - (keys.left ? 4 : 0);
    if (p.vx) { p.face = p.vx > 0 ? 1 : -1; p.anim += 0.35; }
    if (keys.jump && p.ground) { p.vy = -12.5; p.ground = false; }
    p.vy = Math.min(p.vy + 0.6, 14);

    p.x += p.vx;
    if (p.x < 0) p.x = 0;
    for (const s of solids) if (overlap(p, s)) p.x = p.vx > 0 ? s.x - p.w : s.x + s.w;

    const prevBottom = p.y + p.h;
    p.y += p.vy;
    p.ground = false;
    for (const s of solids) {
      if (!overlap(p, s)) continue;
      if (p.vy > 0) { p.y = s.y - p.h; p.ground = true; } else { p.y = s.y + s.h; }
      p.vy = 0;
    }

    for (const e of enemies) {
      if (!e.alive) continue;
      e.x += e.d * 1.2;
      if (e.x < e.a || e.x + e.w > e.b) e.d *= -1;
      if (overlap(p, e)) {
        if (p.vy > 0 && prevBottom <= e.y + 10) { e.alive = false; p.vy = -8; }
        else { die(); return; }
      }
    }

    for (const b of bones) if (!b.taken && overlap(p, b)) { b.taken = true; got++; }

    if (p.y > H + 50) die();
    if (p.x + p.w >= GOAL_X) win();
    if (flash > 0) flash--;
  }

  function draw() {
    const cam = Math.max(0, Math.min(p.x - 280, LEVEL_W - W));
    ctx.fillStyle = '#5c94fc';
    ctx.fillRect(0, 0, W, H);
    // chmury
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 12; i++) {
      const cx = ((i * 330 - cam * 0.5) % (LEVEL_W)) ;
      ctx.beginPath(); ctx.ellipse(cx, 60 + (i % 3) * 30, 38, 16, 0, 0, 7); ctx.fill();
    }
    ctx.save();
    ctx.translate(-cam, 0);
    // ziemia
    for (const [x, w] of GROUND) {
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, GY, w, H - GY);
      ctx.fillStyle = '#3fb84a'; ctx.fillRect(x, GY, w, 10);
    }
    // platformy
    for (const [x, y, w] of PLATFORMS) {
      ctx.fillStyle = '#c8602a'; ctx.fillRect(x, y, w, 20);
      ctx.strokeStyle = '#7a3412'; ctx.lineWidth = 2;
      for (let bx = x; bx < x + w; bx += 20) ctx.strokeRect(bx, y, 20, 20);
    }
    // flaga
    ctx.fillStyle = '#eee'; ctx.fillRect(GOAL_X + 40, GY - 150, 6, 150);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(GOAL_X + 46, GY - 150); ctx.lineTo(GOAL_X + 96, GY - 128); ctx.lineTo(GOAL_X + 46, GY - 106); ctx.fill();
    // kosci
    ctx.font = '22px serif'; ctx.textBaseline = 'top';
    const bob = Math.sin(Date.now() / 200) * 3;
    for (const b of bones) if (!b.taken) ctx.fillText('🦴', b.x - 1, b.y + bob - 2);
    // wrogowie
    for (const e of enemies) {
      if (!e.alive) continue;
      ctx.fillStyle = '#7b4a1e'; ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = '#fff'; ctx.fillRect(e.x + 5, e.y + 7, 6, 6); ctx.fillRect(e.x + 15, e.y + 7, 6, 6);
      ctx.fillStyle = '#000'; ctx.fillRect(e.x + 7, e.y + 9, 3, 3); ctx.fillRect(e.x + 17, e.y + 9, 3, 3);
    }
    // gracz
    if (!(flash > 0 && flash % 4 < 2)) drawDog();
    ctx.restore();
    // licznik kosci
    ctx.fillStyle = '#0006'; ctx.fillRect(8, 8, 92, 28);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui'; ctx.textBaseline = 'middle';
    ctx.fillText('🦴 ' + got + '/' + bones.length, 16, 23);
  }

  // Animowany piesek rysowany na canvasie (biegnie, merda ogonem, macha uchem)
  function drawDog() {
    const moving = p.vx !== 0 && p.ground;
    const t = Date.now() / 1000;
    const ph = p.anim;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h);
    ctx.scale(p.face, 1);
    ctx.lineCap = 'round';
    const bob = moving ? Math.abs(Math.sin(ph)) * -2 : 0;
    const leg = (hx, off, col) => {
      let sw;
      if (!p.ground) sw = off ? -0.9 : 0.9;            // w locie: nogi rozlozone
      else if (moving) sw = Math.sin(ph + off) * 7;     // bieg
      else sw = 0;
      ctx.strokeStyle = col; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(hx, -11 + bob); ctx.lineTo(hx + sw, -1); ctx.stroke();
    };
    // nogi tylne (dalsze, ciemniejsze)
    leg(-9, 0, '#a86a32'); leg(7, Math.PI, '#a86a32');
    // ogon (merda)
    const wag = Math.sin(t * (moving ? 22 : 12)) * 5;
    ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-13, -19 + bob); ctx.quadraticCurveTo(-20, -22, -21, -29 + wag); ctx.stroke();
    // tulow
    ctx.fillStyle = '#d9a066';
    ctx.beginPath(); ctx.ellipse(0, -16 + bob, 14, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f3dcb8';
    ctx.beginPath(); ctx.ellipse(1, -12 + bob, 9, 4, 0, 0, 7); ctx.fill();
    // nogi przednie
    leg(-6, Math.PI, '#c98a4a'); leg(10, 0, '#c98a4a');
    // glowa
    const hy = -26 + bob;
    ctx.fillStyle = '#d9a066';
    ctx.beginPath(); ctx.arc(14, hy, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#f3dcb8';
    ctx.beginPath(); ctx.ellipse(21, hy + 2, 5.5, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(25, hy + 0.5, 2.2, 0, 7); ctx.fill();   // nos
    ctx.beginPath(); ctx.arc(16.5, hy - 3, 1.9, 0, 7); ctx.fill();   // oko
    if (moving || !p.ground) { ctx.fillStyle = '#ff7a8a'; ctx.fillRect(20, hy + 5, 4, 5 + Math.sin(t * 20)); }  // jezyk
    // ucho (powiewa)
    ctx.fillStyle = '#8b5a2b';
    ctx.save();
    ctx.translate(10, hy - 5);
    ctx.rotate(-0.3 + (moving ? Math.sin(ph * 2) * 0.3 : 0) + (p.ground ? 0 : -0.5));
    ctx.beginPath(); ctx.ellipse(0, 3, 3.5, 7, 0, 0, 7); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    acc += Math.min(t - last, 100); last = t;
    while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; }
    draw();
  }

  function win() {
    won = true;
    overlay.querySelector('#win-text').textContent = '🎉 Brawo! Zebrane kości: ' + got + '/' + bones.length;
    overlay.querySelector('#g-win').style.display = 'flex';
  }

  function close() {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    overlay.remove();
  }

  function onKey(e) {
    const d = e.type === 'keydown';
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = d;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = d;
    else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') keys.jump = d;
    else return;
    e.preventDefault();
  }

  function bindBtn(el, key) {
    const on = e => { e.preventDefault(); keys[key] = true; };
    const off = e => { e.preventDefault(); keys[key] = false; };
    el.addEventListener('pointerdown', on);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, off));
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  window.startGame = function () {
    if (started) return;
    started = true;
    const st = document.createElement('style');
    st.textContent = `
      #game { position:fixed; inset:0; z-index:100; background:#1d2b53; color:#fff; display:flex;
              flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:8px;
              user-select:none; -webkit-user-select:none; touch-action:none; font-family:system-ui,sans-serif; }
      #game p { margin:0; text-align:center; font-size:.95rem; }
      #game canvas { width:min(100%, calc((100vh - 150px) * 16 / 9)); aspect-ratio:16/9; border-radius:8px; background:#5c94fc; }
      #game .pad { display:flex; justify-content:space-between; width:min(100%, 640px); }
      #game .pad div { display:flex; gap:10px; }
      #game .pad button { width:76px; height:64px; font-size:1.8rem; border:0; border-radius:14px;
                          background:#ffffff33; color:#fff; touch-action:none; }
      #game .pad button:active { background:#ffffff66; }
      #g-win { position:absolute; inset:0; display:none; flex-direction:column; align-items:center;
               justify-content:center; gap:14px; background:#000a; font-size:1.4rem; text-align:center; }
      #g-win button { padding:14px 22px; font-size:1.1rem; font-weight:700; border:0; border-radius:14px;
                      background:#e8833a; color:#fff; cursor:pointer; }`;
    overlay = document.createElement('div');
    overlay.id = 'game';
    overlay.innerHTML = `<style></style>
      <p>🏁 Pies musi spalić kalorie! Dojdź do flagi. Zbieraj kości 🦴, skacz na wrogów, omijaj dziury.</p>
      <canvas width="${W}" height="${H}"></canvas>
      <div class="pad"><div><button data-k="left">◀</button><button data-k="right">▶</button></div>
        <button data-k="jump">⤒</button></div>
      <div id="g-win"><div id="win-text"></div><button>Wróć do karmienia</button></div>`;
    overlay.querySelector('style').replaceWith(st);
    document.body.appendChild(overlay);
    canvas = overlay.querySelector('canvas');
    ctx = canvas.getContext('2d');
    overlay.querySelectorAll('.pad button').forEach(b => bindBtn(b, b.dataset.k));
    overlay.querySelector('#g-win button').addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    won = false; flash = 0; acc = 0; last = performance.now();
    resetBones(); reset();
    raf = requestAnimationFrame(loop);
  };
})();
