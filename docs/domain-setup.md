# Hosting pinkaholic.com.au on Cloudflare

**Decision (29 December 2026):** the site moves from GitHub Pages to Cloudflare Pages. GitHub's terms don't allow Pages to host an online shop ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). The code stays in this repo, and the domain stays registered at GoDaddy.

**Status:** GitHub Pages is still serving the live site. It stays on until the domain is confirmed working on Cloudflare (step 5).

The order matters: nothing here takes the site offline if the steps are done in sequence.

## 1. Create the Cloudflare Pages project

1. In the Cloudflare dashboard, open **Workers & Pages** → **Create application**. The screen offers Workers first; use the link at the bottom to continue to **Pages**, then **Import an existing Git repository**.
2. Connect GitHub and give Cloudflare access to `fluffy731/pinkaholic` only.
3. Use these settings:

| Setting | Value |
|---|---|
| Project name | `pinkaholic` |
| Production branch | `main` |
| Framework preset | None |
| Build command | leave blank |
| Build output directory | `site` |
| Root directory | leave blank |

4. **Save and Deploy**, then open the `pages.dev` address it gives you. It shows whatever is on `main`.

Every push to `main` now publishes to Cloudflare as well as GitHub Pages. Other branches get their own preview address, which anyone with the link can open. `site/_headers` keeps the `pages.dev` addresses out of search results.

## 2. Copy the DNS records

1. At GoDaddy, open the domain's **DNS** page and take a screenshot of every record. This is the backup.
2. In Cloudflare, add the domain `pinkaholic.com.au` on the Free plan. It scans for the existing records, but [the scan can miss some](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/).
3. Compare the result with the screenshot and add anything missing. **Email depends on the `MX` records and the `TXT` records** (SPF, DKIM, DMARC), so check those first. They must be exactly the same.
4. Keep the four GitHub `A` records, the `AAAA` records and the `www` record for now, set to **DNS only** (grey cloud). They keep the current site up during the move.

## 3. Change the nameservers

1. At GoDaddy, check **DNSSEC** is off for the domain. If it's on, turn it off and wait a day before continuing. Changing nameservers with it on can take the domain offline.
2. In GoDaddy → the domain → **Nameservers** → **Change**, choose to use your own, and enter the two names Cloudflare shows. Copy them exactly.
3. Wait for Cloudflare's email saying the domain is **Active**. It can take up to 24 hours.
4. Send an email to and from an address at the domain, if there is one, to check it still works.

## 4. Point the domain at the Cloudflare site

Only after the domain is **Active**, and once step 1's `pages.dev` address works:

1. **Workers & Pages** → `pinkaholic` → **Custom domains** → **Set up a custom domain** → `pinkaholic.com.au`. If Cloudflare says a record already exists, delete the four `A` and four `AAAA` records for `@` that point to GitHub, then add it again straight away. Don't add the `CNAME` by hand first; that causes a 522 error.
2. Do the same for `www.pinkaholic.com.au`, removing the old `www` record that points to `fluffy731.github.io`.
3. **Rules** → **Redirect Rules** → use the **Redirect from WWW to root** template, so there's one address.
4. **SSL/TLS** → **Edge Certificates** → turn on **Always Use HTTPS**.

## 5. Check, then retire GitHub Pages

Check on a phone using mobile data as well as on a computer:

- https://pinkaholic.com.au opens with a padlock
- https://www.pinkaholic.com.au goes to the address without www
- the ball designer, the bag and "Email my order" work
- email at the domain still arrives

Once Solomon confirms, remove `.github/workflows/pages.yml` and turn Pages off in the repo's settings. Until then, leave both alone.

## Undoing the move

Put GoDaddy's original nameservers back (they're on the backup screenshot). The old records at GoDaddy still point to GitHub Pages, so the site returns there within a day.

## Good to know

- Cloudflare drops `.html` from addresses: `/tennis-balls.html` becomes `/tennis-balls`, and anything after `?` or `#` is kept. The links work on both hosts.
- Unknown addresses show `site/404.html`.
- The checkout Worker accepts orders only from the domains listed in `worker/wrangler.toml` (`ALLOWED_ORIGINS`). To test card checkout from a `pages.dev` address, add that address there first.
- `hello@pinkaholic.com.au` only works if email is set up for the domain. If it isn't, Cloudflare **Email Routing** can forward it to Gmail for free. Don't turn that on if the domain already has a mailbox, because it replaces the `MX` records.
