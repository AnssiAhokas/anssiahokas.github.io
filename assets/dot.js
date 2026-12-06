/*
  The red dot after a big title (front page name, "Astro photography.",
  "About me." and "Blog.").

  - Dot.land(delay, scope):  the dot(s) inside scope fall from above the
                             screen and land with a small bounce.
  - Dot.takeOff(scope):      they crouch and shoot up out of the screen.

  scope is an element or a CSS selector. Without it, the page's landing
  title is used (#landing on the front page, .landing on the astro page).
  Soft navigation in sky.js fires "sky:leave", which takes off every dot
  that is currently showing.
*/
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function dotsIn(scope) {
    const root = typeof scope === 'string' ? document.querySelector(scope)
               : scope || document.querySelector('#landing, .landing') || document;
    return root ? [...root.querySelectorAll('.dot')] : [];
  }

  // The title lines clip their text so it can slide up. The dot has to fly
  // past that edge, so the clipping is lifted while the dot is in the air.
  const line = dot => dot.closest('.line');

  function land(delay = 0, scope) {
    dotsIn(scope).forEach(dot => {
      if (dot.dataset.state === 'on') return;
      dot.dataset.state = 'on';
      dot.getAnimations().forEach(a => a.cancel());
      if (reduce) { dot.style.opacity = 1; return; }
      const fall = -(dot.getBoundingClientRect().top + 60);   // from just above the screen
      const anim = dot.animate([
        { transform: `translateY(${fall}px)`, opacity: 1, easing: 'cubic-bezier(.55,0,1,.45)' },             // gravity
        { transform: 'translateY(0) scale(1.35, .65)', opacity: 1, offset: .62, easing: 'cubic-bezier(.2,.8,.4,1)' }, // impact
        { transform: 'translateY(-0.22em) scale(.9, 1.1)', opacity: 1, offset: .78, easing: 'cubic-bezier(.6,0,.9,.5)' }, // bounce
        { transform: 'translateY(0) scale(1.08, .92)', opacity: 1, offset: .9 },
        { transform: 'translateY(0) scale(1, 1)', opacity: 1 }
      ], { duration: 1000, delay, fill: 'both' });
      // keep the title's slide-up clipped until the dot starts to fall
      setTimeout(() => { if (dot.dataset.state === 'on' && line(dot)) line(dot).style.overflow = 'visible'; }, delay);
      anim.onfinish = () => { if (line(dot)) line(dot).style.overflow = ''; };
    });
  }

  function takeOff(scope) {
    dotsIn(scope).forEach(dot => {
      if (dot.dataset.state !== 'on') return;
      dot.dataset.state = 'off';
      dot.getAnimations().forEach(a => a.cancel());
      if (reduce) { dot.style.opacity = 0; return; }
      if (line(dot)) line(dot).style.overflow = 'visible';
      const rise = -(dot.getBoundingClientRect().top + 80);
      const anim = dot.animate([
        { transform: 'translateY(0) scale(1, 1)', opacity: 1 },
        { transform: 'translateY(.06em) scale(1.3, .7)', opacity: 1, offset: .18, easing: 'cubic-bezier(.5,0,.9,.4)' }, // crouch
        { transform: `translateY(${rise}px) scale(.8, 1.4)`, opacity: 1 }
      ], { duration: 520, fill: 'forwards' });
      anim.onfinish = () => { if (dot.dataset.state === 'off' && line(dot)) line(dot).style.overflow = ''; };
    });
  }

  addEventListener('sky:leave', () => takeOff(document));
  // Back button from another page (bfcache): land the landing dot again.
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    document.querySelectorAll('.dot').forEach(d => { d.dataset.state = 'off'; });
    land(150);
  });

  window.Dot = { land, takeOff };
})();
