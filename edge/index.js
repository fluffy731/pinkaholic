// The website's own Worker. The files in site/ are served first; this code only runs for /api/*
// (see run_worker_first in wrangler.toml).
//
// POST /api/order   the checkout page's order -> an email to the shop, with logos and previews attached.
//                   Nothing is charged: the shop replies with a proof and a payment link.
//
// Settings
//   ORDERS        send_email binding (wrangler.toml)
//   ORDER_INBOX   secret: the verified Cloudflare Email Routing destination that receives orders.
//                 Set it once in the dashboard (Worker > Settings > Variables and Secrets).
//                 Until it is set, /api/order answers 503 and the page falls back to an email draft.
//   ORDER_FROM    var: the sender, an address on pinkaholic.com.au

import { validateBag } from "../worker/src/index.js";
import { SETS, FONTS, INKS } from "../worker/src/prices.js";

const MAX_BODY = 12_000_000;
const MAX_THUMB = 400_000;
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POSTCODE = { AU: /^\d{4}$/, NZ: /^\d{4}$/ };
const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/order") {
      if (request.method !== "POST") return json({ error: "Use POST." }, 405, { Allow: "POST" });
      try {
        return await order(request, env);
      } catch (err) {
        console.error(err);
        return json({ error: "We couldn't send your order just now.", fallback: true }, 502);
      }
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404 });
  }
};

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers }
  });
}

function clip(v, n) { return String(v ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, n); }

// Customer and delivery details. Returns { error, field } or { details }.
export function validateDetails(body) {
  const c = body && body.customer || {};
  const d = body && body.delivery || {};
  const email = clip(c.email, 200).toLowerCase();
  if (!EMAIL_OK.test(email)) return { error: "Check your email address.", field: "email" };
  const country = d.country === "NZ" ? "NZ" : "AU";
  const name = clip(d.name, 120);
  if (name.length < 2) return { error: "Add the name for the delivery.", field: "name" };
  const line1 = clip(d.line1, 160);
  if (line1.length < 3) return { error: "Add the street address.", field: "line1" };
  const city = clip(d.city, 80);
  if (city.length < 2) return { error: country === "NZ" ? "Add the town or city." : "Add the suburb.", field: "city" };
  const postcode = clip(d.postcode, 8).replace(/\s/g, "");
  if (!POSTCODE[country].test(postcode)) return { error: "Postcodes have four digits.", field: "postcode" };
  const state = country === "AU" ? clip(d.state, 3).toUpperCase() : "";
  if (country === "AU" && !STATES.includes(state)) return { error: "Choose the state.", field: "state" };
  const neededBy = /^\d{4}-\d{2}-\d{2}$/.test(String(body.neededBy || "")) ? body.neededBy : "";
  return {
    details: {
      email, phone: clip(c.phone, 30), country, name, line1, line2: clip(d.line2, 160), city, state, postcode,
      gift: !!(body.gift && body.gift.on), giftNote: body.gift && body.gift.on ? clip(body.gift.note, 240) : "",
      neededBy
    }
  };
}

export function reference(now = new Date()) {
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, "");
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let tail = "";
  const r = crypto.getRandomValues(new Uint8Array(4));
  for (const b of r) tail += abc[b % abc.length];
  return `PK-${ymd}-${tail}`;
}

function money(cents) { return "A$" + (cents / 100).toFixed(2); }

export function orderText(ref, details, items) {
  const total = items.reduce((n, it) => n + SETS[it.set].cents * it.qty, 0);
  const L = [`Order ${ref}`, ""];
  items.forEach((it, i) => {
    const s = SETS[it.set];
    L.push(`${i + 1}. ${s.name} x ${it.qty} (${s.balls * it.qty} balls)  ${money(s.cents * it.qty)}`);
    const words = [it.line1, it.line2].filter(Boolean).map((w) => `"${w}"`).join(" / ");
    if (words) L.push(`   Words: ${words}`);
    L.push(`   ${FONTS[it.font]} lettering, ${INKS[it.ink]} ink`);
    if (it.logo) L.push(`   Logo ${it.layout === "only" ? "only" : it.layout + " the words"}, size ${it.logoSize}, printed in ${it.logoInk === "original" ? "its own colours" : "the ink colour"} (logo-${i + 1}.png attached)`);
    L.push("");
  });
  L.push(`Total ${money(total)} incl. GST ${money(Math.round(total / 11))} and tracked delivery`, "");
  L.push("Deliver to", `   ${details.name}`, `   ${details.line1}`);
  if (details.line2) L.push(`   ${details.line2}`);
  L.push(`   ${details.city} ${details.state} ${details.postcode}`.replace(/\s+/g, " ").replace(/^ /, "   "), `   ${details.country === "NZ" ? "New Zealand" : "Australia"}`, "");
  L.push(`Email  ${details.email}`, `Phone  ${details.phone || "not given"}`);
  if (details.neededBy) L.push(`Needed by  ${details.neededBy}`);
  if (details.gift) L.push(`Gift  yes${details.giftNote ? `, note: "${details.giftNote}"` : ""}`);
  L.push("", "Next: reply to this email (it goes to the customer) with the proof and a payment link.");
  return { text: L.join("\n"), total };
}

// Attachments go as raw bytes, so there's no doubt about how the base64 is read
function bytes(dataUrl) {
  const bin = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function esc(s) { return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

// The plain-text order, with each design's picture above it
export function orderHtml(text, previews) {
  const pics = previews.map((cid, i) => cid
    ? `<td style="padding:0 12px 12px 0;text-align:center;font:13px sans-serif;color:#6E5E62"><img src="cid:${cid}" width="160" height="160" alt="Design ${i + 1}" style="display:block;background:#E9D3CF"><br>Design ${i + 1}</td>`
    : "").join("");
  return `<div>${pics ? `<table role="presentation" cellspacing="0" cellpadding="0"><tr>${pics}</tr></table>` : ""}` +
    `<pre style="font:14px/1.5 -apple-system,Segoe UI,Arial,sans-serif;white-space:pre-wrap;margin:0">${esc(text)}</pre></div>`;
}

async function order(request, env) {
  const size = Number(request.headers.get("content-length") || 0);
  if (size > MAX_BODY) return json({ error: "Your logo files are too large to send. Please email them to us instead.", fallback: true }, 413);
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Forbidden" }, 403);

  let body;
  try { body = await request.json(); } catch { return json({ error: "We couldn't read your order." }, 400); }
  if (body.website) return json({ ref: reference() });   // a bot filled the hidden field: say thanks, send nothing

  const bag = validateBag(body);
  if (bag.error) return json({ error: bag.error }, 400);
  const who = validateDetails(body);
  if (who.error) return json({ error: who.error, field: who.field }, 400);

  if (!env.ORDERS || !env.ORDER_INBOX) {
    return json({ error: "Orders from this page aren't switched on yet.", fallback: true }, 503);
  }

  const ref = reference();
  const { text, total } = orderText(ref, who.details, bag.items);
  const attachments = [];
  const previews = [];
  bag.items.forEach((it, i) => {
    if (it.logo) attachments.push({ filename: `logo-${i + 1}.png`, type: "image/png", disposition: "attachment", content: bytes(it.logo) });
    const thumb = body.items[i] && body.items[i].thumb;
    const m = typeof thumb === "string" && thumb.length < MAX_THUMB && /^data:image\/(webp|png);base64,/.exec(thumb);
    if (m) {
      // Shown in the email itself as well as attached, so each design can be seen at a glance
      attachments.push({ filename: `preview-${i + 1}.${m[1]}`, type: `image/${m[1]}`, disposition: "inline", contentId: `preview-${i + 1}`, content: bytes(thumb) });
      previews[i] = `preview-${i + 1}`;
    }
  });

  await env.ORDERS.send({
    from: { email: env.ORDER_FROM || "orders@pinkaholic.com.au", name: "Pinkaholic orders" },
    to: env.ORDER_INBOX,
    replyTo: { email: who.details.email, name: who.details.name },
    subject: `New order ${ref}: ${who.details.name}, ${money(total)}`,
    text,
    html: orderHtml(text, previews),
    attachments: attachments.slice(0, 32)
  });
  return json({ ref, total: total / 100 });
}
