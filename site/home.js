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
  function sizeFor(text) {
    measure.font = "100px " + getComputedStyle(input).fontFamily;
    var w = measure.measureText(text || "Your name").width / 100;
    return Math.min(input.clientHeight * 0.5, input.clientWidth * 0.8 / w);
  }
  function fit() { input.style.fontSize = sizeFor(input.value) + "px"; }
  var saved = read();
  if (saved.line1) { input.value = saved.line1.slice(0, input.maxLength); hint.hidden = input.value !== "Chloe & Jack"; }
  input.addEventListener("focus", function () { if (input.value === "Chloe & Jack") input.select(); });
  input.addEventListener("input", function () { hint.hidden = true; fit(); save(); });

  // Until someone types, a few names write themselves on the card, then it rests on the first one.
  // One pass only (about nine seconds), and it stops the moment the card is touched.
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ink = document.getElementById("card-ink");
  var names = ["Chloe & Jack", "Happy 40th", "Bride Squad", "Chloe & Jack"], turn = 0, timer = 0;
  function write() {
    var el = document.createElement("span");
    el.className = "is-writing";
    el.textContent = names[turn];
    el.style.fontSize = sizeFor(names[turn]) + "px";
    ink.replaceChildren(el);
    if (++turn < names.length) timer = setTimeout(function () { el.className = "is-leaving"; timer = setTimeout(write, 380); }, 2300);
    else timer = setTimeout(stopWriting, 1200);
  }
  function stopWriting() {
    clearTimeout(timer);
    ink.replaceChildren();
    input.classList.remove("is-behind");
  }
  function startWriting() {
    fit();
    if (still || saved.line1 || document.activeElement === input || input.value !== "Chloe & Jack") return;
    input.classList.add("is-behind");
    write();
  }
  ["pointerdown", "focus", "input"].forEach(function (t) { input.addEventListener(t, stopWriting); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") document.getElementById("hero-btn").click(); });
  window.addEventListener("resize", fit);
  fit();
  if (document.fonts) document.fonts.load('40px "Great Vibes"').then(startWriting, fit);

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

  // ---------- Kitchen: point at a tool in the list and the photo moves in on it ----------
  var list = document.getElementById("kitchen-list"), frame = document.getElementById("kitchen-photo");
  var zoom = document.createElement("div");   // motion.js moves the img, so the zoom gets its own layer
  zoom.className = "zoom";
  zoom.appendChild(frame.firstElementChild);
  frame.appendChild(zoom);
  var picked = null,   // 0.15 below matches object-position in styles.css
     SCALE = 1.7;
  var natW = +zoom.firstElementChild.getAttribute("width"), natH = +zoom.firstElementChild.getAttribute("height");
  function look(btn) {
    if (!btn) { zoom.style.transform = ""; return; }
    // The photo is cropped to fill its frame, so turn the photo's own percentages into frame positions first.
    var at = btn.dataset.at.split(",");
    var W = frame.clientWidth, H = frame.clientHeight, k = Math.max(W / natW, H / natH);
    var x = (W - natW * k) * 0.15 + at[0] / 100 * natW * k, y = (H - natH * k) / 2 + at[1] / 100 * natH * k;
    var lim = function (v, size) { return Math.min(0, Math.max(size - size * SCALE, v)); };   // never show past the edge
    zoom.style.transformOrigin = "0 0";
    zoom.style.transform = "translate(" + lim(W / 2 - x * SCALE, W) + "px," + lim(H / 2 - y * SCALE, H) + "px) scale(" + SCALE + ")";
  }
  function pick(btn) {
    picked = btn;
    Array.prototype.forEach.call(list.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
    look(btn);
  }
  pick(null);
  list.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) pick(b === picked ? null : b); });
  list.addEventListener("pointerover", function (e) { var b = e.target.closest("button"); if (b && e.pointerType === "mouse") look(b); });
  list.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") look(picked); });
  window.addEventListener("resize", function () { look(picked); });

  // ---------- Sign-up: an email until there is a mailing-list service ----------
  document.getElementById("join").addEventListener("submit", function (e) {
    e.preventDefault();
    location.href = "mailto:" + cfg.contactEmail + "?subject=" + encodeURIComponent("Add me to the list") +
      "&body=" + encodeURIComponent("Please add " + document.getElementById("join-email").value.trim() + " to the Pinkaholic list.");
  });
})();
