/* Durgesh Reddiyar · portfolio interactions. No dependencies. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };
  const onceVisible = (els, fn, opts = { threshold: 0.2 }) => {
    if (!('IntersectionObserver' in window)) { els.forEach(fn); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } });
    }, opts);
    els.forEach((el) => io.observe(el));
  };
  const watchVisible = (els, fn, opts = { threshold: 0 }) => {
    if (!('IntersectionObserver' in window)) { els.forEach((el) => fn(el, true)); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => fn(e.target, e.isIntersecting)), opts);
    els.forEach((el) => io.observe(el));
  };

  /* ---------- Theme ---------- */
  const colors = {};
  const readColors = () => {
    const cs = getComputedStyle(root);
    ['--blue', '--amber', '--ink', '--ink-3'].forEach((k) => { colors[k] = cs.getPropertyValue(k).trim(); });
  };
  readColors();
  const themeBtn = $('.theme-toggle');
  const currentTheme = () => (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  const labelTheme = () => themeBtn && themeBtn.setAttribute('aria-label', currentTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  if (themeBtn) {
    labelTheme();
    themeBtn.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store.set('theme', next);
      labelTheme();
      readColors();
    });
  }

  /* ---------- Nav, progress, menu ---------- */
  const nav = $('#nav');
  const progress = $('.progress');
  const menuBtn = $('.menu-toggle');
  let lastY = window.scrollY;
  let ticking = false;

  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('#navlinks a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 10);
    if (!nav.classList.contains('is-open')) nav.classList.toggle('is-hidden', y > lastY && y > 600);
    lastY = y;
    const h = root.scrollHeight - window.innerHeight;
    progress.style.setProperty('--sp', h > 0 ? (y / h).toFixed(4) : 0);
    updateTimeline();
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });

  // Active section link
  const links = $$('#navlinks a[href^="#"]');
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.remove('is-active'));
        const a = byId.get(e.target.id);
        if (a) a.classList.add('is-active');
      });
    }, { rootMargin: '-42% 0px -55% 0px' });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('[data-reveal]');
  reveals.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--rd', sibs.indexOf(el) % 6);
  });
  if (reduceMotion) reveals.forEach((el) => el.classList.add('is-in'));
  else onceVisible(reveals, (el) => el.classList.add('is-in'), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  /* ---------- Counters ---------- */
  const counters = $$('.count');
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  if (!reduceMotion) {
    counters.forEach((el) => { el.textContent = '0'; });
    onceVisible(counters, (el) => {
      const to = Number(el.dataset.to);
      const dur = 1700;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
  }

  /* ---------- Rotating headline ---------- */
  const rotator = $('.rotator');
  if (rotator) {
    const phrases = [
      'keep a drone flying when a rotor quietly fails.',
      'survive the floor of a live car plant.',
      'turn 4K drone video into GPS-accurate traffic data.',
      'fix a detector’s mistakes without retraining it.',
      'turn a runner’s video into a gait report in about three minutes.'
    ];
    rotator.removeAttribute('aria-live');
    if (!reduceMotion) {
      let i = 0;
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const cycle = async () => {
        await sleep(3200);
        for (;;) {
          let text = rotator.textContent;
          while (text.length) { text = text.slice(0, -1); rotator.textContent = text; await sleep(16); }
          i = (i + 1) % phrases.length;
          const next = phrases[i];
          for (let c = 1; c <= next.length; c++) { rotator.textContent = next.slice(0, c); await sleep(34); }
          await sleep(3000);
        }
      };
      cycle();
    }
  }

  /* ---------- Hero: flight-path canvas ---------- */
  const hero = $('.hero');
  const canvas = $('.hero__canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, running = true, mx = 0.5, my = 0.5;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener('resize', size);
    const n = window.innerWidth < 760 ? 3 : 6;
    const agents = Array.from({ length: n }, (_, i) => ({
      cx: 0.12 + (i / Math.max(1, n - 1)) * 0.76 + (Math.random() - 0.5) * 0.08,
      cy: 0.25 + Math.random() * 0.5,
      ax: 0.1 + Math.random() * 0.12, ay: 0.1 + Math.random() * 0.14,
      fx: 0.035 + Math.random() * 0.04, fy: 0.05 + Math.random() * 0.05,
      px: Math.random() * 6.283, py: Math.random() * 6.283,
      trail: [], faultUntil: 0, id: String(i + 1).padStart(2, '0')
    }));
    const pos = (a, t) => [
      (a.cx + a.ax * Math.sin(a.fx * t * 6.283 + a.px) + 0.03 * Math.sin(a.fx * 2.7 * t * 6.283 + a.py)) * w + (mx - 0.5) * 24,
      (a.cy + a.ay * Math.sin(a.fy * t * 6.283 + a.py) + 0.03 * Math.cos(a.fy * 2.3 * t * 6.283 + a.px)) * h + (my - 0.5) * 16
    ];
    const t0 = performance.now();
    const draw = (now) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.2;
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      agents.forEach((a) => {
        const [x, y] = pos(a, t);
        a.trail.push(x, y);
        if (a.trail.length > 240) a.trail.splice(0, 2);
        if (!a.faultUntil && Math.random() < 0.0009) a.faultUntil = t + 4;
        if (a.faultUntil && t > a.faultUntil) a.faultUntil = 0;
        const col = a.faultUntil ? colors['--amber'] : colors['--blue'];
        const L = a.trail.length;
        // older half faint, newer half stronger
        ctx.strokeStyle = col;
        ctx.setLineDash([3, 6]);
        [[0, L / 2, 0.12], [L / 2 - 2, L, 0.32]].forEach(([s, e, al]) => {
          s = Math.max(0, Math.floor(s / 2) * 2);
          ctx.globalAlpha = al;
          ctx.beginPath();
          ctx.moveTo(a.trail[s], a.trail[s + 1]);
          for (let k = s + 2; k < e; k += 2) ctx.lineTo(a.trail[k], a.trail[k + 1]);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        // marker
        const px = a.trail[L - 4] ?? x, py = a.trail[L - 3] ?? y;
        const ang = Math.atan2(y - py, x - px);
        ctx.save();
        ctx.translate(x, y); ctx.rotate(ang + Math.PI / 4);
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = colors['--ink'];
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, 6); ctx.moveTo(6, -6); ctx.lineTo(-6, 6); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 1.2;
        [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([u, v]) => { ctx.beginPath(); ctx.arc(u, v, 3, 0, 6.283); ctx.stroke(); });
        ctx.restore();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = a.faultUntil ? colors['--amber'] : colors['--ink-3'];
        ctx.fillText(a.faultUntil ? `UAV ${a.id} · FAULT` : `UAV ${a.id}`, x + 12, y - 10);
        ctx.globalAlpha = 1;
      });
      if (running && !reduceMotion) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
    watchVisible([hero], (_, vis) => {
      const was = running; running = vis;
      if (vis && !was && !reduceMotion) requestAnimationFrame(draw);
    });
    const xy = $('.hero__xy');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height;
      if (xy) xy.textContent = `X ${String(Math.round(e.clientX - r.left)).padStart(4, '0')} · Y ${String(Math.round(e.clientY - r.top)).padStart(4, '0')}`;
    });
  }

  /* ---------- Hero: quadrotor fault-recovery sequence ---------- */
  const plate = $('#quadPlate');
  if (plate) {
    const props = $$('.q-rotor', plate).map((g) => ({
      r: Number(g.dataset.r), cx: g.dataset.cx, cy: g.dataset.cy, el: $('.q-prop', g), a: Math.random() * 180
    }));
    const bar3 = $('.bar[data-r="3"]', plate);
    const bar3i = $('i', bar3), bar3v = $('.bar__v', bar3);
    const status = $('.plate__status', plate), statusTxt = $('span', status);
    const clock = $('.plate__clock b', plate);
    const px4 = $('.ro--px4', plate), gru = $('.ro--gru', plate), ppo = $('.ro--ppo', plate);
    const px4v = $('.ro__v', px4), gruv = $('.ro__v', gru), ppov = $('.ro__v', ppo);
    const mPol = $('.mission__m--pol', plate), mBase = $('.mission__m--base', plate);
    const tag2 = $('.q-tag-t2', plate);

    const LOOP = 12500, FAULT = 2500, RAMP = 600, DET = FAULT + 880, ACT = 4300, DONE = 10000, RESET = 11600;
    const V1 = 1, V2 = 0.55;
    const TOTAL = (ACT / 1000) * V1 + ((DONE - ACT) / 1000) * V2;
    const thrust3 = (t) => {
      if (t < FAULT) return 1;
      if (t < FAULT + RAMP) return 1 - 0.3 * ((t - FAULT) / RAMP);
      if (t < RESET) return 0.7;
      return Math.min(1, 0.7 + 0.3 * ((t - RESET) / 600));
    };
    const polProgress = (t) => {
      const s = t / 1000, act = ACT / 1000, done = DONE / 1000;
      const d = s < act ? s * V1 : act * V1 + (Math.min(s, done) - act) * V2;
      return Math.min(1, d / TOTAL);
    };
    const baseProgress = (t) => Math.min(t, DET) / 1000 * V1 / TOTAL;

    const PHASES = {
      nominal: { s: 'nominal', txt: 'Nominal flight', px4: 'monitoring', gru: 'monitoring', ppo: 'cruise' },
      undetected: { s: 'undetected', txt: 'Fault · PX4 sees nothing', px4: 'no alarm', gru: 'monitoring', ppo: 'cruise' },
      detected: { s: 'detected', txt: 'Fault detected · R3', px4: 'no alarm', gru: 'R3 fault · +0.88 s', ppo: 'deciding…' },
      recovering: { s: 'recovering', txt: 'Recovering · policy active', px4: 'no alarm', gru: 'R3 fault · 30% loss', ppo: 'slow down · stay up · continue' },
      complete: { s: 'nominal', txt: 'Mission complete', px4: 'no alarm', gru: 'R3 fault · 30% loss', ppo: 'mission complete ✓' },
      reset: { s: 'nominal', txt: 'Resetting', px4: 'monitoring', gru: 'monitoring', ppo: 'cruise' }
    };
    let phase = '';
    const setPhase = (p) => {
      if (p === phase) return;
      phase = p;
      const P = PHASES[p];
      const faulty = p !== 'nominal' && p !== 'reset';
      plate.classList.toggle('is-fault', faulty);
      status.dataset.state = P.s;
      statusTxt.textContent = P.txt;
      px4v.textContent = P.px4; gruv.textContent = P.gru; ppov.textContent = P.ppo;
      px4.classList.toggle('is-silent', faulty);
      gru.classList.toggle('is-alert', ['detected', 'recovering', 'complete'].includes(p));
      ppo.classList.toggle('is-act', ['detected', 'recovering'].includes(p));
      ppo.classList.toggle('is-done', p === 'complete');
      tag2.textContent = p === 'undetected' ? 'PX4: no alarm' : 'GRU: flagged +0.88 s';
    };
    const phaseAt = (t) => t < FAULT ? 'nominal' : t < DET ? 'undetected' : t < ACT ? 'detected' : t < DONE ? 'recovering' : t < RESET ? 'complete' : 'reset';

    const render = (t, dt) => {
      const th3 = thrust3(t);
      props.forEach((p) => {
        const k = p.r === 3 ? th3 * th3 : 1;
        p.a = (p.a + dt * 0.95 * k * (p.r % 2 ? 1 : -1)) % 360;
        p.el.setAttribute('transform', `rotate(${p.a.toFixed(1)} ${p.cx} ${p.cy})`);
      });
      bar3i.style.setProperty('--v', th3.toFixed(3));
      bar3v.textContent = `${Math.round(th3 * 100)}%`;
      bar3.classList.toggle('is-low', th3 < 0.99);
      clock.textContent = (t / 1000).toFixed(1);
      mPol.style.setProperty('--p', polProgress(t).toFixed(4));
      mBase.style.setProperty('--p', baseProgress(t).toFixed(4));
      mBase.classList.toggle('is-stopped', t >= DET && t < RESET);
      setPhase(phaseAt(t));
    };

    if (reduceMotion) {
      render(6500, 0);
    } else {
      let running = true, start = performance.now(), last = start, paused = 0;
      const frame = (now) => {
        if (!running) return;
        const dt = Math.min(64, now - last); last = now;
        render((now - start) % LOOP, dt);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      watchVisible([plate], (_, vis) => {
        if (vis && !running) { running = true; start += performance.now() - paused; last = performance.now(); requestAnimationFrame(frame); }
        if (!vis && running) { running = false; paused = performance.now(); }
      });
    }
  }

  /* ---------- Persona switcher ---------- */
  const tabs = $$('.persona__tabs [role="tab"]');
  if (tabs.length) {
    const bar = $('.persona__tabs');
    const select = (key, focus) => {
      tabs.forEach((b, i) => {
        const on = b.dataset.persona === key;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(b.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
        if (on) { bar.style.setProperty('--pi', i); if (focus) b.focus(); }
      });
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => { select(b.dataset.persona); store.set('persona', b.dataset.persona); });
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const next = tabs[(i + d + tabs.length) % tabs.length];
        select(next.dataset.persona, true);
        store.set('persona', next.dataset.persona);
      });
    });
    const aliases = { research: 'research', researcher: 'research', phd: 'research', academic: 'research', professor: 'research',
      hiring: 'hiring', recruiter: 'hiring', company: 'hiring', industry: 'hiring', job: 'hiring',
      client: 'client', clients: 'client', consulting: 'client', contract: 'client' };
    const param = new URLSearchParams(location.search).get('for');
    const fromUrl = param && aliases[param.toLowerCase()];
    select(fromUrl || store.get('persona') || 'research');
  }

  /* ---------- Project filters ---------- */
  const cards = $$('#cards .card');
  const filters = $$('.filter');
  filters.forEach((f) => {
    const key = f.dataset.filter;
    const count = key === 'all' ? cards.length : cards.filter((c) => c.dataset.tags.split(' ').includes(key)).length;
    const n = $('.filter__n', f); if (n) n.textContent = count;
    f.addEventListener('click', () => {
      filters.forEach((x) => { const on = x === f; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
      cards.forEach((c) => {
        const show = key === 'all' || c.dataset.tags.split(' ').includes(key);
        c.classList.toggle('is-hidden', !show);
        if (show) { c.classList.add('is-in'); c.classList.remove('is-pop'); void c.offsetWidth; c.classList.add('is-pop'); }
      });
    });
  });

  /* ---------- Case-study dialog ---------- */
  const dlg = $('#caseDialog');
  const dlgContent = dlg && $('.case__content', dlg);
  const openCase = (id) => {
    const tpl = document.getElementById(id);
    if (!tpl || !dlg) return;
    dlgContent.replaceChildren(tpl.content.cloneNode(true));
    const h = $('h3', dlgContent); if (h) h.id = 'caseTitle';
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
    $$('video', dlgContent).forEach((v) => {
      v.muted = true;
      if (reduceMotion) { v.controls = true; v.preload = 'metadata'; return; }
      const p = v.play(); if (p && p.catch) p.catch(() => { v.controls = true; });
    });
    history.replaceState(null, '', `#${id}`);
  };
  const closeCase = () => { if (dlg.open) dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
  $$('.card__open').forEach((b) => b.addEventListener('click', () => openCase(b.dataset.case)));
  $$('.card__media').forEach((m) => {
    const b = $('.card__open', m.parentElement);
    if (b) m.addEventListener('click', () => openCase(b.dataset.case));
  });
  if (dlg) {
    $('.case__close', dlg).addEventListener('click', closeCase);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) closeCase(); });
    dlgContent.addEventListener('click', (e) => {
      const b = e.target.closest('button.yt');
      if (!b) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
      f.title = b.getAttribute('aria-label') || 'YouTube video';
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      b.replaceWith(f);
    });
    dlg.addEventListener('close', () => {
      $$('video', dlgContent).forEach((v) => v.pause());
      dlgContent.replaceChildren();
      if (location.hash.startsWith('#case-')) history.replaceState(null, '', location.pathname + location.search + '#work');
    });
    if (location.hash.startsWith('#case-')) {
      const id = location.hash.slice(1);
      document.getElementById('work')?.scrollIntoView();
      setTimeout(() => openCase(id), 300);
    }
  }

  /* ---------- Videos: play only while visible ---------- */
  const videos = $$('video.lazy-video');
  if (reduceMotion) videos.forEach((v) => { v.controls = true; v.preload = 'metadata'; });
  else watchVisible(videos, (v, vis) => { if (vis) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause(); }, { threshold: 0.25 });

  /* ---------- Pause card illustrations when off-screen ---------- */
  watchVisible($$('.card__media, .arc__path'), (el, vis) => {
    el.classList.toggle('is-off', !vis);
    const svg = el.tagName.toLowerCase() === 'svg' ? el : $('svg', el);
    if (svg && svg.pauseAnimations) { vis ? svg.unpauseAnimations() : svg.pauseAnimations(); }
  });

  /* ---------- One-shot drawings ---------- */
  onceVisible($$('.trace'), (el) => el.classList.add('is-in'), { threshold: 0.35 });
  $$('.matrix i').forEach((el, i) => el.style.setProperty('--d', i));

  /* ---------- Timeline progress ---------- */
  const tl = $('#timeline');
  const tlItems = tl ? $$('.tl', tl) : [];
  function updateTimeline() {
    if (!tl) return;
    const r = tl.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (window.innerHeight * 0.55 - r.top) / r.height));
    tl.style.setProperty('--p', p.toFixed(4));
    const markerY = r.top + p * r.height;
    tlItems.forEach((it) => it.classList.toggle('is-active', it.getBoundingClientRect().top + 24 <= markerY + 2));
  }
  updateTimeline();

  /* ---------- Copy helpers ---------- */
  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove(); return ok;
    }
  };
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const ok = await copyText(b.dataset.copy);
    const label = $('span', b);
    if (!ok || !label) return;
    b.classList.add('is-done'); label.textContent = 'Copied';
    setTimeout(() => { b.classList.remove('is-done'); label.textContent = 'Copy'; }, 1800);
  }));
  $$('.cite').forEach((b) => {
    const html = b.innerHTML;
    b.addEventListener('click', async () => {
      if (!(await copyText(b.dataset.cite))) return;
      b.classList.add('is-done'); b.textContent = 'Citation copied ✓';
      setTimeout(() => { b.classList.remove('is-done'); b.innerHTML = html; }, 1800);
    });
  });

  /* ---------- Local time in Pune ---------- */
  const clockEl = $('.clock__t');
  if (clockEl && window.Intl) {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const tick = () => { clockEl.textContent = f.format(new Date()); };
    tick(); setInterval(tick, 1000);
  }

  const year = $('.year'); if (year) year.textContent = new Date().getFullYear();

  /* ---------- Land on a shared #section link after fonts settle ---------- */
  const hash = location.hash.slice(1);
  if (hash && !hash.startsWith('case-')) {
    const target = document.getElementById(hash);
    const jump = () => {
      if (!target) return;
      const de = document.documentElement;
      de.style.scrollBehavior = 'auto';            // land instantly, not a long smooth scroll
      target.scrollIntoView({ block: 'start' });
      de.style.scrollBehavior = '';
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(jump)); else window.addEventListener('load', jump);
  }
  onScroll();
})();
