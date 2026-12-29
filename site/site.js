// Shared by every page with a header: links from config.js, and the header's compact state.
(function () {
  "use strict";
  var cfg = window.PINKAHOLIC;
  function all(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  all("[data-year]", function (el) { el.textContent = new Date().getFullYear(); });
  all("[data-insta]", function (el) { el.href = cfg.instagram; el.rel = "noopener"; });
  all("[data-mail]", function (el) {
    el.href = "mailto:" + cfg.contactEmail + (el.dataset.mail ? "?subject=" + encodeURIComponent(el.dataset.mail) : "");
  });

  var top = document.querySelector(".top");
  function onScroll() { top.classList.toggle("is-compact", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
