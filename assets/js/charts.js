/* Interactive results for the rotor-fault study (Observable Plot + d3).
   The numbers come unchanged from the published aero-safe-rl results
   (assets/data/rotor-results.json); nothing here computes a rate or an
   interval. The libraries load only when the study is close to view. */
(() => {
  'use strict';
  const mount = document.getElementById('rotorCharts');
  if (!mount) return;
  const study = document.getElementById('rotor-faults') || mount;
  const V = 'v=5';

  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = resolve; s.onerror = () => reject(new Error(`could not load ${src}`));
    document.head.appendChild(s);
  });

  const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const pct = (v) => `${Math.round(v * 100)}%`;
  const pts = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 100))}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // Portfolio palette: learned = blue, rule-based = green, no recovery = amber.
  const SHOWN = ['c2', 'c3', 'c4'];
  const COLOUR = { c2: '--amber', c3: '--green', c4: '--blue' };
  const OUTCOME = {
    mission_success: { word: 'finished the mission', short: 'Finished' },
    crash: { word: 'crashed', short: 'Crashed' }
  };

  let data = null;
  let outcome = 'mission_success';
  const slotA = mount.querySelector('[data-chart="outcomes"]');
  const slotB = mount.querySelector('[data-chart="comparisons"]');
  const legend = mount.querySelector('.rc-legend');
  const toggles = Array.from(mount.querySelectorAll('[data-outcome]'));

  const drawLegend = () => {
    legend.innerHTML = SHOWN.map((c) =>
      `<li><i style="background:${token(COLOUR[c])}"></i>${esc(cap(data.conditions[c]))}</li>`).join('');
  };

  /* Chart A: outcome rate by thrust lost, with 95% intervals */
  const drawOutcomes = () => {
    const { Plot } = window;
    const sev = Object.keys(data.main.c4);
    const rows = SHOWN.flatMap((c) => sev.map((s) => ({ c, s, label: data.conditions[c], ...data.main[c][s][outcome] })));
    const dx = (c) => (SHOWN.indexOf(c) - 1) * 7;
    const ink3 = token('--ink-3');
    const width = Math.max(300, slotA.clientWidth);
    const narrow = width < 480;  // drop the % sign on phones so the ticks don't touch
    const chart = Plot.plot({
      width,
      height: 300,
      marginLeft: 44, marginBottom: 42, marginTop: 16,
      style: { background: 'transparent', color: ink3, fontSize: '12px', fontFamily: 'var(--f-mono)' },
      x: { type: 'point', domain: sev, tickFormat: (s) => `${Math.round(Number(s) * 100)}${narrow ? '' : '%'}`, label: narrow ? '% thrust lost on one rotor →' : 'thrust lost on one rotor →', labelAnchor: 'right', labelOffset: 36, padding: 0.4 },
      y: { domain: [0, 1], tickFormat: (d) => `${Math.round(d * 100)}%`, ticks: 5, label: null, grid: true },
      marks: [
        Plot.ruleY([0], { stroke: token('--line-2') }),
        ...SHOWN.flatMap((c) => {
          const d = rows.filter((r) => r.c === c);
          const colour = token(COLOUR[c]);
          return [
            Plot.line(d, { x: 's', y: 'rate', stroke: colour, strokeWidth: 2, dx: dx(c) }),
            Plot.ruleX(d, { x: 's', y1: 'lo', y2: 'hi', stroke: colour, strokeWidth: 2.2, strokeOpacity: 0.5, dx: dx(c) }),
            Plot.dot(d, {
              x: 's', y: 'rate', fill: colour, r: 4.2, stroke: token('--panel'), strokeWidth: 1.5, dx: dx(c),
              title: (r) => `${cap(r.label)}\n${Math.round(Number(r.s) * 100)}% thrust lost\n${pct(r.rate)} ${OUTCOME[outcome].word} (95%: ${pct(r.lo)}–${pct(r.hi)})\n${r.k} of ${r.n} flights`,
              tip: { fill: token('--panel'), stroke: token('--line-2'), textColor: token('--ink') }
            })
          ];
        })
      ]
    });
    chart.setAttribute('aria-label', `${OUTCOME[outcome].short} rate by thrust lost, for ${SHOWN.map((c) => data.conditions[c]).join(', ')}`);
    slotA.replaceChildren(chart);
  };

  /* Chart B: the ten pre-registered comparisons, difference with 95% interval */
  const drawComparisons = () => {
    const lo = -0.4, hi = 0.8;
    const x = (v) => ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * 100;
    const ticks = [-0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8];
    const sevs = (list) => (list.length > 1
      ? `${Math.round(list[0] * 100)}–${Math.round(list[list.length - 1] * 100)}%`
      : `${Math.round(list[0] * 100)}%`);
    slotB.innerHTML = `
      <div class="ci ci--axis" aria-hidden="true"><span></span><div class="ci__bar">${ticks.map((t) => `<em style="left:${x(t)}%">${t === 0 ? '0' : pts(t)}</em>`).join('')}</div><span></span></div>
      ${data.comparisons.map((c) => `
      <div class="ci${c.holds ? ' is-holds' : ''}">
        <p class="ci__label"><b>${esc(cap(data.conditions[c.a]))}</b> vs ${esc(data.conditions[c.b])}<small>${c.outcome === 'crash' ? 'crashing, lower is better' : 'finishing the mission'} · ${sevs(c.severities)} thrust lost</small></p>
        <div class="ci__bar" title="${esc(`${pts(c.difference)} points (95%: ${pts(c.lo)} to ${pts(c.hi)})`)}">
          ${ticks.map((t) => `<i class="${t === 0 ? 'is-zero' : ''}" style="left:${x(t)}%"></i>`).join('')}
          <s style="left:${x(c.lo)}%;width:${Math.max(x(c.hi) - x(c.lo), 0.8)}%"></s>
          <u style="left:${x(c.difference)}%"></u>
        </div>
        <p class="ci__verdict">${c.holds ? 'holds' : 'does not hold'}<small>${pts(c.difference)} pts (${pts(c.lo)} to ${pts(c.hi)})</small></p>
      </div>`).join('')}`;
  };

  const drawAll = () => {
    if (!data || !window.Plot) return;
    drawLegend();
    drawOutcomes();
    drawComparisons();
  };

  toggles.forEach((b) => b.addEventListener('click', () => {
    outcome = b.dataset.outcome;
    toggles.forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
    if (data && window.Plot) drawOutcomes();
  }));

  let loading = null;
  const load = () => {
    if (loading) return loading;
    mount.classList.add('is-loading');
    loading = Promise.all([
      fetch(`assets/data/rotor-results.json?${V}`).then((r) => { if (!r.ok) throw new Error('results data missing'); return r.json(); }),
      window.Plot ? null : loadScript(`assets/vendor/d3.min.js?${V}`).then(() => loadScript(`assets/vendor/plot.umd.min.js?${V}`))
    ]).then(([json]) => {
      data = json;
      mount.classList.remove('is-loading');
      mount.classList.add('is-ready');
      drawAll();
      let width = slotA.clientWidth;
      new ResizeObserver(() => {
        if (Math.abs(slotA.clientWidth - width) > 24) { width = slotA.clientWidth; drawOutcomes(); }
      }).observe(slotA);
      window.addEventListener('themechange', () => requestAnimationFrame(drawAll));
    }).catch((err) => {
      mount.classList.remove('is-loading');
      mount.classList.add('is-failed');
      console.warn('[charts]', err.message);
    });
    return loading;
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
    }, { rootMargin: '800px 0px' });
    io.observe(study);
  } else {
    load();
  }
})();
