/*
  Shared star-trail sky for every page.

  The trails are drawn from a fixed seed and the rotation is tied to the
  clock, so every page shows exactly the same sky at the same moment.
  Moving between pages therefore looks like one continuous sky.

  Needs in the page:
    <div id="skywrap"><svg id="sky"><g id="trails"></g><circle id="pole" r="2.2" fill="#e8452c"/></svg></div>
  and the keyframes "spin" (to rotate 360deg) and "fade" (opacity 0 to 1).

  Links with the attribute data-soft fade the page out before navigating,
  and the next page skips the sky fade-in (html.sky-continue).
*/
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = [['#f2efea', .82], ['#b9c8f0', .07], ['#f0d3a8', .06], ['#e8452c', .05]];
  const TURN = 480; // seconds per full rotation

  // Coming from another page of the site: keep the sky, no fade-in.
  try {
    if (sessionStorage.getItem('sky-continue')) {
      document.documentElement.classList.add('sky-continue');
      sessionStorage.removeItem('sky-continue');
    }
  } catch (e) {}

  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fadeIn = !document.documentElement.classList.contains('sky-continue');
  let lastW = 0, lastH = 0;

  /*
    Performance: the trails are drawn once into an SVG that is exactly as big
    as the circle they need, centred on the pole. The whole SVG element is
    rotated with a CSS transform, which the browser does on the GPU without
    repainting, so scrolling and fading stay smooth.
  */
  function build() {
    const wrap = document.getElementById('skywrap');
    const sky = document.getElementById('sky');
    const g = document.getElementById('trails');
    if (!wrap || !sky || !g) return;

    // Phones change innerHeight while scrolling (address bar). Ignore that,
    // or the sky would be redrawn and jump on every scroll.
    const W = innerWidth, H = Math.max(innerHeight, document.documentElement.clientHeight);
    if (W === lastW && Math.abs(H - lastH) < 160) return;
    lastW = W; lastH = H;

    const phone = W <= 760;
    const rand = rng(20261206);
    const pick = () => { let r = rand(), a = 0; for (const [c, p] of COLORS) { a += p; if (r < a) return c; } return COLORS[0][0]; };
    const px = W * (phone ? 0.77 : 0.79), py = H * (phone ? 0.2 : 0.31);
    const rmax = Math.hypot(W, H), n = phone ? 120 : 160, w = phone ? 0.9 : 1;
    // radius that covers the whole screen from the pole
    const R = Math.ceil(Math.max(Math.hypot(px, py), Math.hypot(W - px, py), Math.hypot(px, H - py), Math.hypot(W - px, H - py)));

    Object.assign(wrap.style, { overflow: 'hidden', height: H + 'px', bottom: 'auto' });
    sky.setAttribute('viewBox', `0 0 ${2 * R} ${2 * R}`);
    Object.assign(sky.style, {
      position: 'absolute', left: (px - R) + 'px', top: (py - R) + 'px',
      width: 2 * R + 'px', height: 2 * R + 'px',
      transformOrigin: '50% 50%', willChange: 'transform'
    });
    const t = ((Date.now() / 1000) % TURN).toFixed(2);
    const anims = [];
    if (!reduce) anims.push(`spin ${TURN}s linear -${t}s infinite`);
    if (fadeIn) anims.push('fade 2.4s ease .1s both');
    sky.style.animation = anims.join(', ') || 'none';
    if (reduce) sky.style.transform = `rotate(${(t / TURN) * 360}deg)`;

    g.style.animation = 'none';
    g.textContent = '';
    const cx = R, cy = R;
    for (let i = 0; i < n; i++) {
      const r = 20 + rand() * (rmax - 20);
      if (r > R) { rand(); rand(); rand(); rand(); rand(); continue; } // off screen anyway
      const a0 = rand() * Math.PI * 2, a1 = a0 + (6 + rand() * 32) * Math.PI / 180;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${(cx + r * Math.cos(a0)).toFixed(1)} ${(cy + r * Math.sin(a0)).toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)}`);
      p.setAttribute('stroke', pick());
      p.setAttribute('stroke-opacity', (0.12 + rand() * 0.63).toFixed(2));
      p.setAttribute('stroke-width', ((0.5 + rand() * 0.8) * w).toFixed(2));
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('fill', 'none');
      g.appendChild(p);
    }
    const pole = document.getElementById('pole');
    if (pole) { pole.setAttribute('cx', cx); pole.setAttribute('cy', cy); }
  }

  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 200); });
  build();

  // Soft navigation: fade the page out, keep the sky, then go.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-soft]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    try { sessionStorage.setItem('sky-continue', '1'); } catch (err) {}
    dispatchEvent(new Event('sky:leave'));            // e.g. the dot takes off
    document.documentElement.classList.add('leaving');
    setTimeout(() => { location.href = a.href; }, 560);
  });
  // Coming back with the browser's back button: show the page again.
  addEventListener('pageshow', () => document.documentElement.classList.remove('leaving'));
})();
