// Shop settings. Change prices, packs and the checkout here; nothing else needs editing.
window.PINKAHOLIC = {
  currency: "AUD",
  contactEmail: "hello@pinkaholic.com.au",
  instagram: "",   // Full link to the account. While it is empty, the Instagram links stay hidden.

  // Delivery promise shown under the order button (calendar days from today).
  // Prices include shipping. To charge shipping on small orders, set shippingFee and freeShippingFrom (AUD).
  delivery: { minDays: 12, maxDays: 18, shippingFee: 0, freeShippingFrom: 0 },

  // Print limits for the ball's face.
  print: { maxLines: 2, maxChars: 14 },

  // Prices are AUD and include GST and tracked shipping (see docs/research/market-and-pricing.md).
  // The checkout Worker has its own copy in worker/src/prices.js; a test checks they match.
  packs: [
    { id: "can", name: "Three in a gift can", qty: 3, price: 39.95, note: "For a couple, or one good friend", featured: true },
    { id: "six", name: "Six balls", qty: 6, price: 69.95, note: "For a hens, a birthday, a doubles group" },
    { id: "twelve", name: "Twelve balls", qty: 12, price: 119.95, note: "For a club day or a long table" }
  ],

  // "none": the bag's checkout button builds an email order instead.
  // "worker": the bag is sent to the checkout Worker (worker/), which opens Stripe Checkout.
  checkout: { provider: "none", endpoint: "" }
};
