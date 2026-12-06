/*
  The red dot after the big title (front page name, "Astro photography.").

  - land():    the dot falls from above the screen and lands with a small bounce.
  - takeOff(): it crouches and shoots up out of the screen.

  Pages call Dot.land() on arrival and Dot.takeOff() when leaving or when a
  panel (About me / Blog) covers the title. Soft navigation in sky.js fires
  the "sky:leave" event, which also takes the dot off.
*/
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dots = () => [...document.querySelectorAll('.dot')];
  let state = 'off';

  function freeLine(dot) {
    // The title lines clip their text for the slide-up; the dot must fly past that.
    const line = dot.closest('.line');
    if (line) line.style.overflow = 'visible';
  }

  function land(delay = 0) {
    if (state === 'on') return;
    state = 'on';
    dots().forEach(dot => {
      freeLine(dot);
      dot.getAnimations().forEach(a => a.cancel());
      if (reduce) { dot.style.opacity = 1; return; }
      const fall = -(dot.getBoundingClientRect().top + 60);   // from just above the screen
      dot.animate([
        { transform: `translateY(${fall}px)`, opacity: 1, easing: 'cubic-bezier(.55,0,1,.45)' },   // gravity
        { transform: 'translateY(0) scale(1.35, .65)', opacity: 1, offset: .62, easing: 'cubic-bezier(.2,.8,.4,1)' }, // impact
        { transform: 'translateY(-0.22em) scale(.9, 1.1)', opacity: 1, offset: .78, easing: 'cubic-bezier(.6,0,.9,.5)' }, // bounce
        { transform: 'translateY(0) scale(1.08, .92)', opacity: 1, offset: .9 },
        { transform: 'translateY(0) scale(1, 1)', opacity: 1 }
      ], { duration: 1000, delay, fill: 'both' });
    });
  }

  function takeOff() {
    if (state === 'off') return;
    state = 'off';
    dots().forEach(dot => {
      freeLine(dot);
      dot.getAnimations().forEach(a => a.cancel());
      if (reduce) { dot.style.opacity = 0; return; }
      const rise = -(dot.getBoundingClientRect().top + 80);
      dot.animate([
        { transform: 'translateY(0) scale(1, 1)', opacity: 1 },
        { transform: 'translateY(.06em) scale(1.3, .7)', opacity: 1, offset: .18, easing: 'cubic-bezier(.5,0,.9,.4)' }, // crouch
        { transform: `translateY(${rise}px) scale(.8, 1.4)`, opacity: 1 }
      ], { duration: 520, fill: 'forwards' });
    });
  }

  addEventListener('sky:leave', takeOff);
  // Back button from another page (bfcache): land again.
  addEventListener('pageshow', e => { if (e.persisted) { state = 'off'; land(150); } });

  window.Dot = { land, takeOff };
})();
