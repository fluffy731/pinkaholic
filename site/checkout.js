// Checkout: one short page of details, then the order is emailed to the shop (edge/index.js).
// Nothing is charged here; the shop replies with a proof and a payment link.
(function () {
  "use strict";

  var cfg = window.PINKAHOLIC;
  var $ = function (id) { return document.getElementById(id); };
  var BAG = "pinkaholic-bag", DRAFT = "pinkaholic-details", LAST = "pinkaholic-last-order";
  var FONT_NAMES = { script: "Script", serif: "Serif", caps: "Capitals", modern: "Modern" };
  var INK_NAMES = { wine: "Wine", black: "Black", white: "White", gold: "Gold foil" };

  // ---------- The bag ----------
  var items = [];
  try {
    items = (JSON.parse(localStorage.getItem(BAG) || "[]") || []).filter(function (it) {
      return cfg.packs.some(function (p) { return p.id === it.set; });
    });
  } catch (e) {}

  // Card payments switched on: Stripe collects the address itself, so go straight there.
  if (cfg.checkout.provider === "worker" && cfg.checkout.endpoint) {
    location.replace("tennis-balls.html#bag");
    return;
  }
  if (!items.length) {
    document.querySelector(".co-steps").hidden = true;
    document.querySelector(".co__grid").hidden = true;
    $("co-empty").hidden = false;
    return;
  }

  function setOf(id) { return cfg.packs.filter(function (p) { return p.id === id; })[0]; }
  function money(n) { return "A$" + n.toFixed(2); }
  function subtotal() { return items.reduce(function (n, it) { return n + setOf(it.set).price * it.qty; }, 0); }
  function plusDays(days) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + days); return d; }
  function nice(d) { return d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" }); }
  function nextBusinessDay() {
    var d = plusDays(1);
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    return d;
  }
  function words(it) {
    return [it.line1, it.line2].filter(Boolean).map(function (s) { return "“" + s + "”"; }).join(" / ");
  }

  // ---------- Summary ----------
  var total = subtotal();
  var list = $("sum-items");
  items.forEach(function (it) {
    var set = setOf(it.set);
    var li = document.createElement("li");
    var img = document.createElement("img");
    img.src = it.thumb || "assets/favicon.svg"; img.alt = ""; img.width = 64; img.height = 64;
    var q = document.createElement("span");
    q.className = "co-sum__qty"; q.textContent = it.qty; q.setAttribute("aria-label", it.qty + (it.qty === 1 ? " set" : " sets"));
    var fig = document.createElement("div");
    fig.className = "co-sum__img"; fig.append(img, q);
    var body = document.createElement("div");
    var n = document.createElement("p"); n.className = "co-sum__name"; n.textContent = set.name;
    var w = document.createElement("p"); w.className = "co-sum__words";
    w.textContent = [words(it) || (it.logo ? "Your logo" : ""), FONT_NAMES[it.font] + ", " + INK_NAMES[it.ink] + " ink"].filter(Boolean).join(" · ");
    body.append(n, w);
    var price = document.createElement("strong"); price.textContent = money(set.price * it.qty);
    li.append(fig, body, price);
    list.appendChild(li);
  });
  $("sum-sub").textContent = money(total);
  $("sum-total").textContent = money(total);
  $("sum-total-top").textContent = money(total);
  $("sum-gst").textContent = money(Math.round(total / 11 * 100) / 100);
  var etaFrom = plusDays(cfg.delivery.minDays), etaTo = plusDays(cfg.delivery.maxDays);
  $("sum-eta").innerHTML = "Arrives around <b>" + nice(etaFrom) + " – " + nice(etaTo) + "</b>";
  $("next-proof").textContent = "By " + nice(nextBusinessDay());
  $("next-arrive").textContent = nice(etaFrom) + " – " + nice(etaTo);
  $("co-send").textContent = "Send my order · " + money(total);
  // The summary folds away on a phone, so the first field is in view
  if (window.matchMedia("(max-width: 820px)").matches) $("sum-fold").open = false;

  // ---------- Fields ----------
  var form = $("co-form");
  var F = {
    email: $("email"), phone: $("phone"), name: $("name"), line1: $("line1"), line2: $("line2"),
    city: $("city"), state: $("state"), postcode: $("postcode"), needed: $("needed"),
    gift: $("gift"), giftNote: $("gift-note")
  };
  function country() { return form.querySelector("input[name=country]:checked").value; }

  // Australian postcode to state, so people needn't choose it
  function stateFor(pc) {
    var n = parseInt(pc, 10);
    if (!/^\d{4}$/.test(pc)) return "";
    if ((n >= 200 && n <= 299) || (n >= 2600 && n <= 2619) || (n >= 2900 && n <= 2920)) return "ACT";
    if ((n >= 1000 && n <= 2599) || (n >= 2620 && n <= 2899) || (n >= 2921 && n <= 2999)) return "NSW";
    if (n >= 800 && n <= 999) return "NT";
    if ((n >= 3000 && n <= 3999) || (n >= 8000 && n <= 8999)) return "VIC";
    if ((n >= 4000 && n <= 4999) || (n >= 9000 && n <= 9999)) return "QLD";
    if (n >= 5000 && n <= 5999) return "SA";
    if (n >= 6000 && n <= 6999) return "WA";
    if (n >= 7000 && n <= 7999) return "TAS";
    return "";
  }

  // Each message says how to fix it, not only what is wrong
  var CHECKS = {
    email: function (v) {
      if (!v) return "Add your email so we can send your proof.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Check the email address. It should look like name@example.com.";
    },
    phone: function (v) {
      if (v && v.replace(/[^\d]/g, "").length < 8) return "Check the number, or leave it blank.";
    },
    name: function (v) { if (v.length < 2) return "Add the name of the person receiving the parcel."; },
    line1: function (v) { if (v.length < 3) return "Add the street number and name."; },
    city: function (v) { if (v.length < 2) return country() === "NZ" ? "Add the town or city." : "Add the suburb."; },
    state: function (v) { if (country() === "AU" && !v) return "Choose the state, or type the postcode and we'll fill it in."; },
    postcode: function (v) {
      if (!v) return "Add the postcode.";
      if (!/^\d{4}$/.test(v)) return "Postcodes have four digits, like " + (country() === "NZ" ? "1010" : "2000") + ".";
    }
  };
  var LABELS = { email: "Email", phone: "Mobile", name: "Full name", line1: "Street address", city: "Suburb", state: "State", postcode: "Postcode" };
  var touched = {};

  function clean(key) {
    var el = F[key];
    var v = el.value.replace(/\s+/g, " ").trim();
    if (key === "email") v = v.replace(/\s/g, "");
    if (key === "postcode") v = v.replace(/\s/g, "");
    return v;
  }
  function show(key, msg) {
    var err = $(key + "-err");
    if (!err) return;
    err.textContent = msg || "";
    err.hidden = !msg;
    F[key].setAttribute("aria-invalid", msg ? "true" : "false");
    F[key].closest(".cf").classList.toggle("is-bad", !!msg);
  }
  function check(key) {
    var msg = CHECKS[key] && CHECKS[key](clean(key));
    show(key, msg);
    if (!$("co-errors").hidden) refreshSummary();
    return msg;
  }
  // The list at the top shrinks as each detail is fixed, and goes once all are
  function refreshSummary() {
    var box = $("co-errors"), ul = $("co-errors-list");
    var left = Array.prototype.filter.call(ul.children, function (li) {
      var key = li.dataset.key;
      if (key && !$(key + "-err").hidden) return true;
      li.remove();
      return false;
    });
    if (!left.length) box.hidden = true;
    else $("co-errors-n").textContent = left.length === 1 ? "one detail" : left.length + " details";
  }

  Object.keys(CHECKS).forEach(function (key) {
    var el = F[key];
    el.addEventListener("blur", function () { if (el.value) touched[key] = true; if (touched[key]) check(key); });
    el.addEventListener("input", function () { if (touched[key]) check(key); save(); });
  });
  form.addEventListener("change", save);

  // The postcode fills in the state, and says so
  F.postcode.addEventListener("input", function () {
    F.postcode.value = F.postcode.value.replace(/[^\d]/g, "").slice(0, 4);
    var note = $("state-note");
    if (country() !== "AU") { note.textContent = ""; return; }
    var st = stateFor(F.postcode.value);
    if (st && F.state.value !== st) {
      var had = F.state.value;
      F.state.value = st;
      note.textContent = had ? "We've changed the state to " + st + " to match the postcode." : "";
      if (touched.state) check("state");
    } else if (!st) note.textContent = "";
  });

  function onCountry() {
    var nz = country() === "NZ";
    $("state-wrap").hidden = nz;
    $("city-label").textContent = nz ? "Town or city" : "Suburb";
    LABELS.city = nz ? "Town or city" : "Suburb";
    $("state-note").textContent = "";
    if (touched.city) check("city");
    if (touched.postcode) check("postcode");
    show("state", "");
  }
  form.querySelectorAll("input[name=country]").forEach(function (r) { r.addEventListener("change", onCountry); });

  $("line2-add").addEventListener("click", function () {
    $("line2-wrap").hidden = false;
    this.hidden = true;
    this.setAttribute("aria-expanded", "true");
    F.line2.focus();
  });

  F.gift.addEventListener("change", function () {
    $("gift-wrap").hidden = !F.gift.checked;
    if (F.gift.checked) F.giftNote.focus();
  });
  function giftCount() { $("gift-count").textContent = F.giftNote.value.length + " of 240 characters"; }
  F.giftNote.addEventListener("input", giftCount);

  // A date sooner than we usually deliver gets an honest note, not a blocked form
  F.needed.min = plusDays(1).toISOString().slice(0, 10);
  F.needed.addEventListener("change", function () {
    var help = $("needed-help");
    if (!F.needed.value) { help.textContent = "For a wedding or an event. We'll tell you straight away if it's tight."; help.classList.remove("is-warn"); return; }
    var want = new Date(F.needed.value + "T12:00:00");
    var tight = want < etaTo;
    help.textContent = tight
      ? "That's sooner than our usual " + cfg.delivery.minDays + " to " + cfg.delivery.maxDays + " days. Send the order anyway; we'll tell you within one business day whether we can make it, before you pay."
      : "Good, that leaves enough time.";
    help.classList.toggle("is-warn", tight);
  });

  // ---------- Keep what's been typed if the page reloads (this tab only) ----------
  function save() {
    try {
      var d = {};
      Object.keys(F).forEach(function (k) { d[k] = F[k].type === "checkbox" ? F[k].checked : F[k].value; });
      d.country = country();
      sessionStorage.setItem(DRAFT, JSON.stringify(d));
    } catch (e) {}
  }
  (function restore() {
    var d;
    try { d = JSON.parse(sessionStorage.getItem(DRAFT) || "null"); } catch (e) {}
    if (!d) return;
    Object.keys(F).forEach(function (k) {
      if (d[k] === undefined) return;
      if (F[k].type === "checkbox") F[k].checked = !!d[k]; else F[k].value = d[k];
    });
    var r = form.querySelector("input[name=country][value=" + (d.country === "NZ" ? "NZ" : "AU") + "]");
    r.checked = true;
    onCountry();
    if (F.line2.value) { $("line2-wrap").hidden = false; $("line2-add").hidden = true; }
    $("gift-wrap").hidden = !F.gift.checked;
  })();
  giftCount();

  // ---------- Sending ----------
  function details() {
    return {
      customer: { email: clean("email").toLowerCase(), phone: clean("phone") },
      delivery: {
        country: country(), name: clean("name"), line1: clean("line1"), line2: clean("line2"),
        city: clean("city"), state: country() === "AU" ? F.state.value : "", postcode: clean("postcode")
      },
      gift: { on: F.gift.checked, note: F.gift.checked ? F.giftNote.value.trim() : "" },
      neededBy: F.needed.value
    };
  }

  function mailto(d) {
    var L = ["Hi Pinkaholic, I'd like to order:", ""];
    items.forEach(function (it, i) {
      var set = setOf(it.set);
      L.push((i + 1) + ". " + set.name + " × " + it.qty + " (" + money(set.price * it.qty) + ")");
      if (words(it)) L.push("   " + words(it));
      L.push("   " + FONT_NAMES[it.font] + " lettering, " + INK_NAMES[it.ink] + " ink");
      if (it.logo) L.push("   Logo " + (it.layout === "only" ? "only" : it.layout + " the words") + " (I'll attach the file)");
      L.push("");
    });
    L.push("Total: " + money(total) + " incl. GST and delivery", "", "Deliver to:", d.delivery.name, d.delivery.line1);
    if (d.delivery.line2) L.push(d.delivery.line2);
    L.push([d.delivery.city, d.delivery.state, d.delivery.postcode].filter(Boolean).join(" "), d.delivery.country === "NZ" ? "New Zealand" : "Australia", "");
    if (d.customer.phone) L.push("Mobile: " + d.customer.phone);
    if (d.neededBy) L.push("Needed by: " + d.neededBy);
    if (d.gift.on) L.push("Gift" + (d.gift.note ? ", note: " + d.gift.note : ""));
    return "mailto:" + cfg.contactEmail + "?subject=" + encodeURIComponent("Pinkaholic order") + "&body=" + encodeURIComponent(L.join("\n"));
  }

  function done(ref, d) {
    try {
      sessionStorage.setItem(LAST, JSON.stringify({
        ref: ref, email: d.customer.email, total: total, neededBy: d.neededBy,
        items: items.map(function (it) { return { set: setOf(it.set).name, qty: it.qty, words: words(it) || "Your logo", thumb: it.thumb }; })
      }));
      sessionStorage.removeItem(DRAFT);
      localStorage.removeItem(BAG);
    } catch (e) {}
    location.href = "thanks.html?ref=" + encodeURIComponent(ref);
  }

  // Email apps don't all show WebP pictures, so the previews travel as PNG
  function toPng(list) {
    return Promise.all(list.map(function (it) {
      if (!it.thumb || it.thumb.indexOf("data:image/png") === 0) return null;
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement("canvas");
          c.width = img.naturalWidth || 220; c.height = img.naturalHeight || 220;
          c.getContext("2d").drawImage(img, 0, 0);
          try { it.thumb = c.toDataURL("image/png"); } catch (e) {}
          resolve();
        };
        img.onerror = function () { resolve(); };
        img.src = it.thumb;
      });
    }));
  }

  var sending = false;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    $("co-fail").hidden = true;
    var bad = [];
    Object.keys(CHECKS).forEach(function (key) {
      if (key === "state" && country() !== "AU") return;
      touched[key] = true;
      var msg = check(key);
      if (msg) bad.push(key);
    });
    var box = $("co-errors");
    if (bad.length) {
      // One list at the top that links to each field; the field itself says how to fix it
      $("co-errors-n").textContent = bad.length === 1 ? "one detail" : bad.length + " details";
      var ul = $("co-errors-list"); ul.textContent = "";
      bad.forEach(function (key) {
        var li = document.createElement("li"), a = document.createElement("a");
        li.dataset.key = key;
        a.href = "#" + F[key].id; a.textContent = LABELS[key];
        a.addEventListener("click", function (ev) { ev.preventDefault(); F[key].focus(); });
        li.appendChild(a); ul.appendChild(li);
      });
      box.hidden = false;
      if (bad.length === 1) F[bad[0]].focus(); else box.focus();
      return;
    }
    box.hidden = true;

    var d = details();
    var payload = Object.assign({}, d, {
      website: $("website").value,
      items: items.map(function (it) {
        return { set: it.set, qty: it.qty, line1: it.line1, line2: it.line2, font: it.font, ink: it.ink, layout: it.layout,
          logoSize: it.logoSize, logoInk: it.logoInk, logo: it.logo || null, thumb: it.thumb || null };
      })
    });
    var btn = $("co-send");
    sending = true;
    btn.classList.add("is-busy");
    btn.textContent = "Sending your order…";
    btn.setAttribute("aria-disabled", "true");

    function fail(msg, retry) {
      sending = false;
      btn.classList.remove("is-busy");
      btn.removeAttribute("aria-disabled");
      btn.textContent = (retry ? "Try again · " : "Send my order · ") + money(total);
      $("co-fail-msg").textContent = msg;
      $("co-fail-mail").href = mailto(d);
      $("co-fail").hidden = false;
      $("co-fail").scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    toPng(payload.items)
      .then(function () {
        return fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.ok && data.ref) return done(data.ref, d);
          if (data.field && F[data.field === "email" ? "email" : data.field]) {
            sending = false; btn.classList.remove("is-busy"); btn.removeAttribute("aria-disabled");
            btn.textContent = "Send my order · " + money(total);
            show(data.field, data.error); F[data.field].focus();
            return;
          }
          fail((data.error || "We couldn't send your order from this page.") + " Nothing has been charged, and your bag is still here.", res.status >= 500 && res.status !== 503);
        });
      })
      .catch(function () {
        fail("We couldn't reach our server. Check your connection and try again, or email the order instead. Nothing has been charged.", true);
      });
  });

  // Stage the focus: the first empty field, so typing can start at once (not on a phone, where the keyboard would cover the summary)
  if (!window.matchMedia("(max-width: 820px)").matches) {
    var first = ["email", "name", "line1", "city", "postcode"].filter(function (k) { return !F[k].value; })[0];
    if (first) F[first].focus({ preventScroll: true });
  }
})();
