// Shared by every page with a header: links from config.js, the header's compact state,
// and the word pink, which hops in every headline.
(function () {
  "use strict";
  var cfg = window.PINKAHOLIC;
  function all(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  all("[data-year]", function (el) { el.textContent = new Date().getFullYear(); });
  all("[data-insta]", function (el) {
    if (cfg.instagram) { el.href = cfg.instagram; el.rel = "noopener"; el.closest("li").hidden = false; }
  });
  all("[data-mail]", function (el) {
    el.href = "mailto:" + cfg.contactEmail + (el.dataset.mail ? "?subject=" + encodeURIComponent(el.dataset.mail) : "");
  });

  var top = document.querySelector(".top");
  function onScroll() { top.classList.toggle("is-compact", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- The word pink hops when it comes into view, and again when touched ----------
  Array.prototype.forEach.call(document.querySelectorAll(".hop"), function (el) {
    function hop() { el.classList.add("is-hopping"); }
    // Restart only after the last letter has landed.
    el.addEventListener("animationend", function (e) { if (e.target === el.lastElementChild) el.classList.remove("is-hopping"); });
    el.addEventListener("pointerenter", hop);
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); setTimeout(hop, 350); }
    }, { threshold: 1, rootMargin: "0px 0px -12% 0px" });
    io.observe(el);
  });
})();
