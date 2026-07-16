/* ==========================================================================
   BRAND LOADER — fade-out timing
   The decision to show the loader at all (first visit this session vs.
   repeat navigation) happens synchronously in a tiny inline script placed
   right after the loader element in each page's <body> — that has to run
   before paint to avoid a flash. This file only handles the timed fade-out
   once DOMContentLoaded fires, and is safe to no-op if the loader was never
   shown (its default state is display:none).
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const loader = document.querySelector('[data-brand-loader]');
    if (!loader || loader.style.display === 'none' || loader.style.display === '') return;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Hold time covers: the draw-in (outline 0.5s + last tick at 0.92s), then
    // one full loop of the chasing-light sweep around the outline (starts at
    // 0.5s, 1.6s per loop -> finishes a loop at 2.1s) so the loader always
    // reads as "in motion," not a static logo that briefly flashed by.
    const holdTime = reduceMotion ? 0 : 2300;
    const fadeTime = reduceMotion ? 0 : 350;

    setTimeout(() => {
      loader.classList.add('is-hiding');
      setTimeout(() => {
        loader.style.display = 'none';
      }, fadeTime);
    }, holdTime);
  });
})();
