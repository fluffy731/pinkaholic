# Hosting pinkaholic.com.au on Cloudflare

**Decision (29 December 2026):** the site moves from GitHub Pages to Cloudflare. GitHub's terms don't allow Pages to host an online shop ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). The code stays in this repo, and the domain stays registered at GoDaddy.

Cloudflare's dashboard now sets new sites up as a **Worker with static files** instead of a Pages project. For this site that means the same files, still free, with slightly different screens.

**Status (31 December 2026):** done. pinkaholic.com.au runs on Cloudflare, and GitHub Pages is unpublished, with `.github/workflows/pages.yml` removed. The `_github-pages-challenge-fluffy731` TXT record stays, so nobody else can claim the domain on GitHub.

The order matters: done in sequence, these steps keep the site up apart from a possible short gap in step 4.

## 1. Create the project

In the Cloudflare dashboard, open **Workers & Pages** → **Create application** → **From Git repository**, and choose `fluffy731/pinkaholic`. Fill the form in like this:

| Field | Value |
|---|---|
| Project name | `pinkaholic` |
| Build command | leave blank |
| Deploy command | `npx wrangler deploy --assets ./site --name pinkaholic --compatibility-date 2026-12-01` |
| Preview command | `npx wrangler preview` |
| Enable Preview builds | On |
| Protect with Cloudflare Access | Off |

If it asks for a production branch, use `main`. If it asks for a root directory, leave it blank or `/`.

Select **Deploy**, then open the `workers.dev` address it gives you. It shows whatever is on `main`.

The long deploy command works even before the settings file `wrangler.toml` reaches `main`. After that it can be shortened to `npx wrangler deploy`, but it doesn't have to be.

Every push to `main` now publishes to Cloudflare as well as GitHub Pages. Other branches that contain `wrangler.toml` get their own preview address, which anyone with the link can open. `site/_headers` keeps the `workers.dev` addresses out of search results.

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

Only after the domain is **Active**, and once step 1's `workers.dev` address works. Do 1 to 3 in one sitting, because the site is down between deleting the old records and adding the domain:

1. **DNS** → **Records**: delete the four `A` and four `AAAA` records for `@` that point to GitHub, and the `www` `CNAME` that points to `fluffy731.github.io`. Cloudflare [won't add a domain that still has a `CNAME`](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). Leave `MX` and `TXT` records alone.
2. **Workers & Pages** → `pinkaholic` → **Settings** → **Domains & Routes** → **Add** → **Custom Domain** → `pinkaholic.com.au`. Cloudflare creates the DNS record and the certificate.
3. Do the same for `www.pinkaholic.com.au`.
4. **Rules** → **Redirect Rules** → use the **Redirect from WWW to root** template, so there's one address.
5. **SSL/TLS** → **Edge Certificates** → turn on **Always Use HTTPS**.

## 5. Check, then retire GitHub Pages

Check on a phone using mobile data as well as on a computer:

- https://pinkaholic.com.au opens with a padlock
- https://www.pinkaholic.com.au goes to the address without www
- the ball designer, the bag and "Email my order" work
- email at the domain still arrives

Done on 31 December 2026: Pages unpublished and `pages.yml` removed.

## Undoing the move

Put GoDaddy's original nameservers back (ns59/ns60.domaincontrol.com). GitHub Pages is now unpublished, so it would also need re-publishing in the repo's Pages settings and `pages.yml` restoring from git history.

## Good to know

- Cloudflare drops `.html` from addresses: `/tennis-balls.html` becomes `/tennis-balls`, and anything after `?` or `#` is kept. The links work on both hosts.
- Unknown addresses show `site/404.html`.
- The checkout Worker accepts orders only from the domains listed in `worker/wrangler.toml` (`ALLOWED_ORIGINS`). To test card checkout from a `workers.dev` address, add that address there first.
- `hello@pinkaholic.com.au` only works if email is set up for the domain. If it isn't, Cloudflare **Email Routing** can forward it to Gmail for free. Don't turn that on if the domain already has a mailbox, because it replaces the `MX` records.
