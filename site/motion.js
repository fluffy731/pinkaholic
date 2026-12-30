// Motion, one rule for the whole page: photos drift a little slower than the text beside them.
// Same distance and same pace for every photo, except the kitchen, which moves when you point at its list. With reduced motion, nothing moves.
(function () {
  "use strict";
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add("(min-width: 821px) and (prefers-reduced-motion: no-preference)", function () {
    gsap.utils.toArray(".photo:not(#kitchen-photo)").forEach(function (frame) {
      gsap.fromTo(frame.querySelector("img"), { scale: 1.12, yPercent: -5 }, {
        yPercent: 5, ease: "none",
        scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: 0.6 }
      });
    });
  });
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
