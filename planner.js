(() => {
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement;
  const desk = $('#desk'), cam = $('#cam'), detail = $('#detail'), held = $('#held'), sheet = $('#sheet'), booking = $('#booking'), SITE = window.SITE || {};
  const still = () => document.documentElement.classList.contains('calm'); // footer switch: no drifting with the mouse; the planner still opens, because the visitor asked for it
  let open = false, page = 1, timer;

  // Leather grain, drawn once
  const grain = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".42" numOctaves="3" stitchTiles="stitch"/><feDiffuseLighting lighting-color="#fff" surfaceScale="1.6"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting></filter><rect width="240" height="240" filter="url(#g)"/></svg>`;
  root.style.setProperty('--grain', `url("data:image/svg+xml,${encodeURIComponent(grain)}")`);

  // The planner's year and this month's page
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  $('#year').textContent = m === 11 ? y + 1 : y;
  $('.cal b').textContent = now.toLocaleDateString('en', { month: 'long', year: 'numeric' });
  $('.cal em').innerHTML = [...'SMTWTFS'].map(d => `<span>${d}</span>`).join('') + '<span></span>'.repeat(new Date(y, m, 1).getDay())
    + Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => `<span${i + 1 === now.getDate() ? ' class="now"' : ''}>${i + 1}</span>`).join('');

  // Camera
  const place = moving => {
    const w = innerWidth, h = innerHeight, narrow = w < 760 || w / h < .95; desk.classList.toggle('narrow', narrow);
    const set = (k, v) => cam.style.setProperty(k, v);
    if (!open) { set('--s', Math.min(w * .74 / 480, h * .74 / 640, 1.25)); set('--rx', 24); set('--rz', -10); set('--tx', -240); set('--ty', 0); }
    else if (narrow) { set('--s', Math.min((w - 22) / 506, (h - 200) / 670)); set('--rx', 0); set('--rz', 0); set('--tx', page ? -240 : 240); set('--ty', -24); }
    else { set('--s', Math.min(w * .94 / 1000, (h - 120) / 672)); set('--rx', 7); set('--rz', 0); set('--tx', 0); set('--ty', 0); }
    $$('[data-page]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.page === page));
    if (moving) { cam.classList.add('moving'); clearTimeout(timer); timer = setTimeout(() => cam.classList.remove('moving'), 1500); }
  };
  const reach = () => { $('#cover').inert = open; for (const q of ['#left', '#right']) $(q).inert = !open; };
  const setOpen = v => { open = v; page = 1; $('.base').classList.remove('top'); desk.classList.toggle('open', v); reach(); place(true); (v ? $('#right .piece') : $('#cover')).focus({ preventScroll: true }); };
  $('#cover').addEventListener('click', () => setOpen(true));
  $('#shut').addEventListener('click', () => setOpen(false));
  $$('[data-page]').forEach(b => b.addEventListener('click', () => { page = +b.dataset.page; place(true); }));
  addEventListener('resize', () => place());
  desk.addEventListener('pointermove', e => { if (still()) return;
    if (e.pointerType !== 'mouse' || dragging) return;
    cam.style.setProperty('--mx', ((e.clientX / innerWidth - .5) * (open ? 5 : 11)).toFixed(2)); cam.style.setProperty('--my', ((.5 - e.clientY / innerHeight) * (open ? 4 : 9)).toFixed(2));
  });

  // Pieces: drag to move, click to pick up
  let dragging = null, z = 10;
  $$('.piece').forEach(p => {
    let sx, sy, ox, oy, moved = false;
    p.addEventListener('pointerdown', e => {
      if (e.button) return;
      moved = false; sx = e.clientX; sy = e.clientY; ox = +p.style.getPropertyValue('--dx') || 0; oy = +p.style.getPropertyValue('--dy') || 0;
      p.setPointerCapture(e.pointerId); dragging = p; p.style.zIndex = ++z; $('.base').classList.toggle('top', !!p.closest('.base') && !cam.classList.contains('moving')); // never lift the page while the cover is turning
    });
    p.addEventListener('pointermove', e => {
      if (dragging !== p) return;
      const s = +cam.style.getPropertyValue('--s'), x = e.clientX - sx, y = e.clientY - sy;
      if (!moved && Math.hypot(x, y) < 7) return;
      moved = true; p.classList.add('held'); p.style.setProperty('--dx', ox + x / s); p.style.setProperty('--dy', oy + y / s);
    });
    const drop = () => { dragging = null; p.classList.remove('held'); };
    p.addEventListener('pointerup', drop); p.addEventListener('pointercancel', drop);
    p.addEventListener('click', () => { if (moved) { moved = false; return; } pick(p); });
  });
  $('#tidy').addEventListener('click', () => $$('.piece').forEach(p => { p.style.removeProperty('--dx'); p.style.removeProperty('--dy'); p.style.zIndex = ''; }));

  // The card beside a picked-up piece uses the same words as the simple view
  const order = ['about', 'work', 'services', 'tools', 'school', 'languages', 'photos', 'call', 'hello'];
  let at = 0, from = null;
  const pick = p => {
    at = order.indexOf(p.dataset.go); from = p;
    const box = p.getBoundingClientRect(), copy = p.cloneNode(true), wrap = document.createElement('span');
    sheet.innerHTML = $('#' + p.dataset.go).innerHTML; sheet.querySelectorAll('[loading]').forEach(i => i.removeAttribute('loading'));
    if (!detail.open) detail.showModal();
    sheet.scrollTop = 0; sheet.style.animation = 'none'; sheet.offsetWidth; sheet.style.animation = '';
    copy.removeAttribute('style'); copy.tabIndex = -1; copy.inert = true; copy.classList.remove('held');
    const W = p.offsetWidth, H = p.offsetHeight, k = Math.min(held.clientWidth * .9 / W, held.clientHeight * .92 / H, 2.3);
    copy.style.setProperty('--k', k); wrap.style.cssText = `width:${W * k}px;height:${H * k}px`; wrap.append(copy); held.replaceChildren(wrap);
    const to = wrap.getBoundingClientRect();
    wrap.animate([{ transform: `translate(${box.x + box.width / 2 - to.x - to.width / 2}px,${box.y + box.height / 2 - to.y - to.height / 2}px) scale(${box.width / to.width}) rotate(0deg)` }, { transform: 'rotate(-2deg)' }], { duration: 520, easing: 'cubic-bezier(.3,.75,.2,1)', fill: 'forwards' });
    sheet.focus({ preventScroll: true });
  };
  const step = n => { const go = order[(at + n + order.length) % order.length]; pick($(`.piece[data-go="${go}"]`)); };
  $('#prev').addEventListener('click', () => step(-1)); $('#next').addEventListener('click', () => step(1)); $('#back').addEventListener('click', () => detail.close());
  detail.addEventListener('click', e => { if ((e.target === detail || e.target === held) && order[at] !== 'hello') detail.close(); }); // a stray click must not wipe a half-filled form
  detail.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  detail.addEventListener('close', () => { held.replaceChildren(); from?.focus({ preventScroll: true }); });

  // Booking and discovery form (links live in config.js)
  const embed = (url, title) => `<iframe src="${url}" title="${title}" loading="lazy"></iframe>`;
  const mail = 'Email me at <a href="mailto:alainemaecc@gmail.com">alainemaecc@gmail.com</a>';
  const formHTML = SITE.form ? embed(SITE.form.split('?')[0] + '?embedded=true', 'Discovery form') : `<p class="wait">My form is almost ready. ${mail} and tell me what you need.</p>`;
  $$('[data-form]').forEach(d => { d.innerHTML = formHTML; });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-book]')) return;
    $('#bookBody').innerHTML = SITE.calendar ? `<p class="slow">My calendar can take a few seconds to open. Nothing showing? ${mail}.</p>` + embed(SITE.calendar.split('?')[0] + '?gv=true', 'Pick a time') : `<p class="wait">Online booking is almost ready. ${mail} and I'll send you a time.</p>`;
    booking.showModal();
  });
  $('#bookX').addEventListener('click', () => booking.close());
  booking.addEventListener('close', () => { $('#bookBody').innerHTML = ''; });

  // Simple view
  const show = plain => { root.classList.toggle('plain', plain); scrollTo(0, 0); dispatchEvent(new Event('resize')); };
  $$('[data-view]').forEach(b => b.addEventListener('click', () => { show(!root.classList.contains('plain')); history.replaceState(null, '', root.classList.contains('plain') ? '#simple' : location.pathname + location.search); $(root.classList.contains('plain') ? '.brand' : '#cover').focus({ preventScroll: true }); }));
  if (location.hash) show(true); // every #link points into the simple view
  reach(); place();
})();
