// Motion, one rule: only the pink ball travels.
// As the hero scrolls away, the printed ball drifts down and settles as the front ball of the Trio.
// One easing curve for the site (power2.inOut). Desktop only; with reduced motion, nothing moves.
(function () {
  "use strict";
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  var ball = document.getElementById("hero-ball");
  var hero = document.querySelector(".hero");
  if (!ball || !hero) return;

  function target() {
    var link = document.querySelector('#pack-cards [data-pack="can"]');
    return link && link.closest(".pack").querySelector(".pile__front");
  }
  function docRect(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
  }

  var mm = gsap.matchMedia();
  mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", function () {
    var land = target();
    if (!land) return;
    var shadow = getComputedStyle(ball).filter;

    // Where the ball has to go, measured fresh on every refresh (resize, fonts loading).
    function delta() {
      gsap.set(ball, { clearProps: "transform" });
      var from = docRect(ball), to = docRect(land);
      return {
        x: to.x + to.w / 2 - (from.x + from.w / 2),
        y: to.y + to.h / 2 - (from.y + from.h / 2),
        s: to.w / from.w
      };
    }
    var d = delta();

    function arrived(done) {
      land.style.opacity = done ? "" : "0";
      ball.style.visibility = done ? "hidden" : "";
    }
    arrived(false);

    var tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        endTrigger: land,
        end: "center 62%",
        scrub: 0.6,
        invalidateOnRefresh: true,
        onRefreshInit: function () { d = delta(); },
        onUpdate: function (self) { arrived(self.progress > 0.995); },
        onLeaveBack: function () { arrived(false); }
      }
    });
    // Vertical travel is linear so the ball never doubles back on screen; the sideways drift and
    // the shrink carry the site's one curve.
    tl.to(ball, { y: function () { return d.y; }, ease: "none" }, 0)
      .to(ball, {
        x: function () { return d.x; },
        scale: function () { return d.s; },
        filter: "drop-shadow(0 12px 10px rgba(70, 30, 40, .2))"
      }, 0);

    return function () {
      arrived(true);
      gsap.set(ball, { clearProps: "transform,filter" });
      ball.style.filter = "";
      void shadow;
    };
  });

  // Fonts change line heights, which moves the Trio tile: measure again once they're in.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
