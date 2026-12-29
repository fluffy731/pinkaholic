// Home page: the place card you can type on, prices from config.js, and the sign-up email.
(function () {
  "use strict";
  var cfg = window.PINKAHOLIC;
  var KEY = "pinkaholic-design";   // shared with the ball page, so the name is already filled in there

  // The home page used to hold the designer. Old links keep working.
  if (/^#(design|occasions|how|faq)$/.test(location.hash)) { location.replace("tennis-balls.html" + location.hash); return; }
  if (location.hash === "#packs") location.replace("#shop");

  Array.prototype.forEach.call(document.querySelectorAll("[data-price]"), function (el) {
    var p = cfg.packs.filter(function (p) { return p.id === el.dataset.price; })[0];
    if (p) el.textContent = "A$" + p.price.toFixed(2);
  });

  // ---------- Place card ----------
  var input = document.getElementById("card-name"), hint = document.getElementById("card-hint");
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (e) { return {}; } }
  function save() {
    var d = read();
    d.line1 = input.value.trim();
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode: the ball page starts blank */ }
  }
  var measure = document.createElement("canvas").getContext("2d");
  // Handwriting runs smaller for longer names, as it would on a real card.
  function fit() {
    var cs = getComputedStyle(input), room = input.clientWidth * 0.86, size = input.clientHeight * 0.62;
    measure.font = "100px " + cs.fontFamily;
    var w = measure.measureText(input.value || "Your name").width / 100;
    input.style.fontSize = Math.min(size, room / w) + "px";
  }
  var saved = read();
  if (saved.line1) { input.value = saved.line1.slice(0, input.maxLength); hint.hidden = input.value !== "Chloe & Jack"; }
  input.addEventListener("focus", function () { if (input.value === "Chloe & Jack") input.select(); });
  input.addEventListener("input", function () { hint.hidden = true; fit(); save(); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") document.getElementById("hero-btn").click(); });
  window.addEventListener("resize", fit);
  fit();
  if (document.fonts) document.fonts.load('40px "Great Vibes"').then(fit, fit);

  // ---------- Sign-up: an email until there is a mailing-list service ----------
  document.getElementById("join").addEventListener("submit", function (e) {
    e.preventDefault();
    location.href = "mailto:" + cfg.contactEmail + "?subject=" + encodeURIComponent("Add me to the list") +
      "&body=" + encodeURIComponent("Please add " + document.getElementById("join-email").value.trim() + " to the Pinkaholic list.");
  });
})();
