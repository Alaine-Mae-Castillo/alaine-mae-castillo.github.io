// Her simple view: same behaviour as Venancio's site
(() => {
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement;
  const calm = () => root.classList.contains('calm'), plain = () => root.classList.contains('plain'), store = (k, v) => { try { return v === undefined ? localStorage[k] : (localStorage[k] = v); } catch { return undefined; } };

  // Day and night, spreading out from the button
    let spreading = null;
    function themeSpread(e, change) {
      if (!document.startViewTransition || calm()) return change();
      if (spreading) spreading.skipTransition();
      const r = e.currentTarget.getBoundingClientRect(), root = document.documentElement;
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      root.style.setProperty('--ts-x', x + 'px');
      root.style.setProperty('--ts-y', y + 'px');
      root.style.setProperty('--ts-max', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 160 + 'px');
      root.classList.add('theme-spread');
      const v = spreading = document.startViewTransition(() => { change(); return new Promise(ok => setTimeout(ok, 0)); });
      v.ready.catch(() => {});
      v.finished.catch(() => {}).then(() => { if (spreading === v) { spreading = null; root.classList.remove('theme-spread'); } });
    }
  const theme = $('#theme'), face = () => { theme.textContent = root.classList.contains('night') ? '🌙' : '☀️'; };
  if (store('look') === 'night') root.classList.add('night');
  theme.addEventListener('click', e => themeSpread(e, () => { store('look', root.classList.toggle('night') ? 'night' : 'day'); face(); queue(); }));
  if ((store('motion') || (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'on')) === 'off') root.classList.add('calm');
  const sw = $('#motion'), label = () => { sw.textContent = 'Animations: ' + (calm() ? 'off' : 'on'); };
  sw.addEventListener('click', () => { store('motion', root.classList.toggle('calm') ? 'off' : 'on'); label(); });
  face(); label(); $('#copyear').textContent = new Date().getFullYear();

  const rot = $('[data-rotate]'), words = rot.dataset.rotate.split('|'); let n = 0;
  setInterval(() => { if (document.hidden || !plain()) return; rot.className = 'is-out'; setTimeout(() => { n = (n + 1) % words.length; rot.textContent = words[n]; rot.className = 'is-in'; }, calm() ? 0 : 350); }, 2600);

  const boxes = $$('[data-lightup]').map(box => ({ box, lit: [...box.querySelectorAll('p')].flatMap(p => { const w = p.textContent.trim().split(/\s+/).map(t => Object.assign(document.createElement('span'), { className: 'lit-word', textContent: t })); p.replaceChildren(...w.flatMap((el, i) => i ? [' ', el] : [el])); return w; }) }));
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting || e.boundingClientRect.top < 0)), { rootMargin: '0px 0px -38% 0px' });
  $$('.chapters li').forEach(li => io.observe(li));

  // One case open at a time, and never an empty table on computers
  const cases = $$('.deal-list details');
  cases.forEach(d => { d.addEventListener('toggle', () => { if (d.open) cases.forEach(x => { if (x !== d) x.open = false; }); }); d.firstElementChild.addEventListener('click', e => { if (d.open && matchMedia('(min-width:900px)').matches) e.preventDefault(); }); });

  const cine = $('.cine'), sun = $('.sunrise'), fin = $('.fin'), bar = $('.topbar'), pill = $('.dock i'), items = $$('.dock a').map(a => [a, $(a.hash)]);
  const part = (q, from, to) => Math.min(1, Math.max(0, (q - from) / (to - from)));
  let queued = false;
  const update = () => {
    queued = false; if (!plain()) return;
    const vh = innerHeight, hero = cine.getBoundingClientRect();
    cine.style.setProperty('--p', part(-hero.top / vh, 0, 1).toFixed(3));
    const rise = fin.getBoundingClientRect().top;
    boxes.forEach(({ box, lit }) => { const r = box.getBoundingClientRect(), on = Math.round(lit.length * (box.dataset.lightup === 'rise' ? 1 - rise / (vh * .45) : (vh * .72 - r.top) / (r.height + vh * .12))); lit.forEach((el, i) => el.classList.toggle('on', i < on)); });
    const s = sun.getBoundingClientRect(), pad = parseFloat(getComputedStyle(sun).paddingTop), q = part(-(s.top + pad) / (s.height - pad - vh), 0, 1);
    const beat = { a: part(q, .12, .4), k: part(q, .36, .56), b: part(q, .36, .84), c: part(q, .5, .76), d: part(q, .78, .92) };
    for (const k in beat) sun.style.setProperty('--' + k, beat[k].toFixed(3));
    fin.classList.toggle('set', q > 0); $('.fin-copy').classList.toggle('fin-off', beat.a > .7); $('.fin-end').classList.toggle('fin-off', !beat.d);
    let now = null; items.forEach(([a, sec]) => { if (sec.getBoundingClientRect().top <= vh * .4) now = a; });
    items.forEach(([a]) => a === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    pill.style.opacity = now ? 1 : 0; if (now) { pill.style.width = now.offsetWidth + 'px'; pill.style.transform = `translateX(${now.offsetLeft}px)`; }
    bar.classList.toggle('solid', hero.bottom < 40 && s.top > 32); bar.classList.toggle('pale', beat.k > .5 || s.bottom < 32);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); update();

  // Glitter that drifts, twinkles and gathers around the cursor
  const cv = $('.glitter'), g = cv.getContext('2d'); let w = 0, h = 0, dust = [], mouse = null, ly = scrollY;
  const size = () => { if (!plain() || (innerWidth === w && innerHeight === h)) return; w = innerWidth; h = innerHeight; const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); if (!dust.length) dust = Array.from({ length: Math.min(80, w * h / 14000 | 0) }, () => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 5, t: Math.random() * 7, v: .3 + Math.random() * .7, ox: 0, oy: 0 })); };
  const tick = now => {
    requestAnimationFrame(tick); if (!plain() || calm() && ly === scrollY) return; size();
    const dy = scrollY - ly; ly = scrollY; g.clearRect(0, 0, w, h);
    if (sun.getBoundingClientRect().top < 0) return; // the closing scene covers it
    g.fillStyle = root.classList.contains('night') ? '#ff9ccb' : '#f0408f';
    for (const p of dust) {
      p.y = (p.y - dy * .15 / h - (calm() ? 0 : p.v * .00022) + 1) % 1; const x = p.x * w, y = p.y * h; let tx = 0, ty = 0, near = 0;
      if (mouse) { const mx = mouse.x - x, my = mouse.y - y; near = Math.max(0, 1 - Math.hypot(mx, my) / 210); tx = mx * near * .7; ty = my * near * .7; }
      const e = near ? .12 : .04; p.ox += (tx - p.ox) * e; p.oy += (ty - p.oy) * e;
      const r = p.r * (1 + near * .7), X = x + p.ox, Y = y + p.oy; g.globalAlpha = (.12 + .26 * (.5 + .5 * Math.sin(now / 900 * p.v + p.t))) + near * .4;
      g.beginPath(); g.moveTo(X, Y - r); g.quadraticCurveTo(X, Y, X + r, Y); g.quadraticCurveTo(X, Y, X, Y + r); g.quadraticCurveTo(X, Y, X - r, Y); g.quadraticCurveTo(X, Y, X, Y - r); g.fill();
    }
  };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm()) mouse = { x: e.clientX, y: e.clientY }; }, { passive: true }); root.addEventListener('pointerleave', () => { mouse = null; });
  requestAnimationFrame(tick);

  // Tools stage
  {
      const stage = document.querySelector('[data-stage]'), star = stage.querySelector('.star');
      const tabs = [...document.querySelectorAll('#s-tools .show-tabs button')], all = [...stage.querySelectorAll('.tok')];
      const nameEl = document.querySelector('[data-star-name]'), posEl = document.querySelector('[data-star-pos]');
      let set = [], turn = 0, goal = 0, front = -1, raf = 0, seen = false, held = false, rest = 0, drag = null, moved = false;

      const draw = () => {
        const w = stage.clientWidth, n = set.length;
        if (!w) return; // the planner is on screen
        const rx = Math.min(w * .4, 430, Math.max(260, innerHeight * .47)), ry = rx * .3, size = w < 640 ? 46 : 66;
        stage.style.setProperty('--rx', rx + 'px');
        set.forEach((el, i) => {
          const a = (i - turn) / n * Math.PI * 2, depth = (Math.cos(a) + 1) / 2; // 1 = front
          el.style.transform = `translate(-50%,-100%) translate(${Math.sin(a) * rx}px,${Math.cos(a) * ry}px) scale(${.55 + depth * .6})`;
          el.style.zIndex = Math.round(depth * 20) + (depth > .5 ? 10 : 0);
          el.style.setProperty('--d', depth.toFixed(3));
          el.style.width = el.style.height = size + 'px';
        });
        const f = ((Math.round(goal) % n) + n) % n; // where it will stop, so tools passing by don't flash
        if (f !== front) {
          front = f;
          set.forEach((el, i) => el.classList.toggle('lit', i === f));
          const el = set[f];
          star.style.setProperty('--c', el.style.getPropertyValue('--c'));
          star.replaceChildren(el.firstElementChild.cloneNode(true));
          star.classList.remove('in'); void star.offsetWidth; star.classList.add('in');
          nameEl.textContent = el.dataset.name;
          posEl.textContent = `${tabs[+el.dataset.act].textContent} · ${f + 1} of ${n}`;
        }
      };
      const loop = () => {
        turn += (goal - turn) * (calm() ? 1 : .09);
        if (Math.abs(goal - turn) < .002) turn = goal;
        draw();
        raf = turn === goal ? 0 : requestAnimationFrame(loop);
      };
      const go = to => { goal = to; rest = Date.now(); if (!raf) raf = requestAnimationFrame(loop); };
      const show = act => {
        tabs.forEach((t, i) => t.setAttribute('aria-pressed', i === act));
        all.forEach(el => { el.hidden = +el.dataset.act !== act; });
        set = all.filter(el => !el.hidden); front = -1; goal = 0; turn = calm() ? 0 : -1.5; go(0);
      };

      tabs.forEach((t, i) => t.addEventListener('click', () => { show(i); t.parentNode.scrollTo({ left: t.offsetLeft - 60, behavior: 'smooth' }); }));
      document.querySelectorAll('[data-turn]').forEach(b => b.addEventListener('click', () => go(Math.round(goal) + +b.dataset.turn)));
      all.forEach(el => el.addEventListener('click', e => {
        if (moved && e.detail) return; // end of a drag; keyboard presses have detail 0
        const n = set.length; let step = (set.indexOf(el) - Math.round(goal)) % n;
        if (step > n / 2) step -= n; if (step < -n / 2) step += n;
        go(Math.round(goal) + step);
      }));
      stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, at: goal }; moved = false; });
      addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 6) moved = true;
        if (moved) go(drag.at - dx / (stage.clientWidth * .8) * set.length * .5);
      });
      const drop = () => { if (drag && moved) go(Math.round(goal)); drag = null; };
      addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
      stage.addEventListener('pointerenter', e => { held = e.pointerType === 'mouse'; });
      stage.addEventListener('pointerleave', () => { held = false; });
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(stage);
      setInterval(() => { if (seen && !held && !drag && !document.hidden && !calm() && Date.now() - rest > 2600) go(Math.round(goal) + 1); }, 400);
      addEventListener('resize', draw);
      show(0);
  }
})();
