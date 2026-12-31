# Checkout: the buying path and the UX laws behind it

Path: designer (tennis-balls.html) → bag drawer → **checkout.html** → **thanks.html?ref=**.
Until Stripe is switched on, nothing is charged online: the checkout page emails the order to the shop
through the site Worker (`edge/index.js`, `POST /api/order`) and the shop replies with a proof and a payment link.
If that route isn't set up or fails, the page offers a filled-in email instead, so no order is lost.

## Solomon's list (24 Dec)

| Rule | Where |
| --- | --- |
| Hick's law | Checkout header has no menu, only "Back to your bag". Three short groups (Contact, Delivery, Send). Apartment line and gift note stay folded until asked for. One delivery option (included), so no shipping choice. |
| Fitts's law | One wide pink button at the bottom of each step (bag, checkout), 56–60 px tall. Country is two big tap targets. |
| Doherty threshold | The send button changes to "Sending your order…" with a spinner the moment it's pressed; field checks run as you type, not on a server round trip. |
| Pulse to confirm | The bag count pulses once when a design is added. |
| Stage the focus | On a wide screen the first empty field is focused on arrival; the error list moves focus to the first problem. |
| Main button same spot | Bag and checkout both end with the same full-width pink button, showing the total. |
| Labels above inputs | Every field. |
| Errors explain the fix | "Postcodes have four digits, like 2000", "Choose the state, or type the postcode and we'll fill it in". A list at the top links to each field and shrinks as each is fixed. |
| Preserve position | Details typed on checkout survive a reload (this tab only); the bag keeps designs between visits. |
| Selected states | Country, sets, lettering and ink show a clear selected state. |
| Separate destructive actions | In the bag, Remove sits apart from Edit, in a quieter colour, with Undo. |
| Empty states teach | Empty bag and empty checkout say how to start and link to the designer. |
| Explain disabled buttons | The send button is never disabled; pressing it shows what's missing instead. |
| Readable line length | Form column capped at 620 px; copy at about 34 em. |

Left out on purpose: crossfade icons, rubber band, mask reveals and "expand the same element". They add motion without helping someone finish an order.

## Added by Claude (not on Solomon's list)

- **Jakob's law:** the familiar layout of form on the left and order summary on the right (folded at the top on a phone).
- **Tesler's law:** the shop absorbs complexity: the postcode fills in the state, delivery is included, no account needed.
- **Goal gradient:** a three-step bar (Bag, Your details, Done).
- **Peak-end rule:** the confirmation shows the customer's own balls, an order number, and dated next steps.
- **Postel's law:** spaces in phone numbers and postcodes, capitals in emails are accepted and tidied.

## Switching on order emails

1. Cloudflare dashboard → Workers → pinkaholic → Settings → Variables and Secrets → add a **Secret** `ORDER_INBOX`
   whose value is the verified Email Routing destination (the Gmail inbox that hello@ forwards to).
2. That's all: `wrangler.toml` already has the `ORDERS` send_email binding and sends from orders@pinkaholic.com.au.
Until step 1, the page shows "Email the order instead".
