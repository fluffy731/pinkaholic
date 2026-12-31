// The website Worker's order endpoint (edge/index.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import edge, { validateDetails, orderText, orderHtml, reference } from "../../edge/index.js";

const good = {
  customer: { email: " Chloe@Example.com ", phone: "0400 000 000" },
  delivery: { country: "AU", name: "Chloe Tran", line1: "12 Rathdowne St", city: "Carlton", state: "vic", postcode: "3053" },
  items: [{ set: "can", qty: 2, line1: "Chloe & Jack", line2: "", font: "script", ink: "wine" }]
};

test("details are cleaned and checked", () => {
  const r = validateDetails(good);
  assert.equal(r.details.email, "chloe@example.com");
  assert.equal(r.details.state, "VIC");
  assert.equal(validateDetails({ ...good, customer: { email: "nope" } }).field, "email");
  assert.equal(validateDetails({ ...good, delivery: { ...good.delivery, postcode: "305" } }).field, "postcode");
  assert.equal(validateDetails({ ...good, delivery: { ...good.delivery, state: "" } }).field, "state");
  assert.equal(validateDetails({ ...good, delivery: { ...good.delivery, country: "NZ", state: "" } }).details.state, "");
});

test("order email totals come from the price list, with GST", () => {
  const { text, total } = orderText("PK-1", validateDetails(good).details, [{ ...good.items[0], layout: "none" }]);
  assert.equal(total, 7990);
  assert.match(text, /GST A\$7\.26/);
  assert.match(text, /Carlton VIC 3053/);
});

test("reference looks like PK-YYMMDD-XXXX", () => {
  assert.match(reference(new Date("2026-12-31T00:00:00Z")), /^PK-261231-[A-Z2-9]{4}$/);
});

async function post(body, env) {
  const req = new Request("https://pinkaholic.com.au/api/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const res = await edge.fetch(req, env);
  return [res.status, await res.json()];
}

test("without the inbox secret the page is told to fall back to email", async () => {
  const [status, data] = await post(good, { ORDERS: { send() {} } });
  assert.equal(status, 503);
  assert.equal(data.fallback, true);
});

test("a valid order is sent once, replying to the customer", async () => {
  const sent = [];
  const [status, data] = await post(good, { ORDERS: { send: async (m) => sent.push(m) }, ORDER_INBOX: "shop@example.com" });
  assert.equal(status, 200);
  assert.match(data.ref, /^PK-/);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "shop@example.com");
  assert.equal(sent[0].replyTo.email, "chloe@example.com");
});

test("a filled honeypot is thanked but not sent", async () => {
  const sent = [];
  const [status] = await post({ ...good, website: "spam" }, { ORDERS: { send: async (m) => sent.push(m) }, ORDER_INBOX: "x@example.com" });
  assert.equal(status, 200);
  assert.equal(sent.length, 0);
});

test("previews go inline as PNG, shown in the email body", async () => {
  const sent = [];
  const png = "data:image/png;base64,iVBORw0KGgo=";
  await post({ ...good, items: [{ ...good.items[0], thumb: png }] }, { ORDERS: { send: async (m) => sent.push(m) }, ORDER_INBOX: "x@example.com" });
  const a = sent[0].attachments[0];
  assert.ok(a.content instanceof Uint8Array && a.content[1] === 0x50);
  assert.equal(a.filename, "preview-1.png");
  assert.equal(a.disposition, "inline");
  assert.match(sent[0].html, /cid:preview-1/);
  assert.match(orderHtml("<b>&", []), /&lt;b&gt;&amp;/);
});
