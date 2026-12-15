# Signup worker

Takes addresses from the "Stay in the Loop" envelope and saves them as Resend
contacts. New contacts get one welcome email if `WELCOME_FROM` is set. The
Resend API key lives only in Cloudflare as a secret, never in this repository.

## Set up

1. In Resend (ideally a team just for Run Amok), add and verify the sending
   domain, then create an API key with sending and contacts access. Optionally
   create a segment and copy its ID.
2. In `wrangler.toml`, set `ALLOWED_ORIGINS` to the site's address(es),
   `RESEND_SEGMENT_ID`, and `WELCOME_FROM` on the verified domain.
3. From this folder (the key needs Full access, since it creates contacts):

   ```sh
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put RESEND_API_KEY
   ```

4. Put the URL Wrangler prints into `data-endpoint` on `#newsletter-form` in
   `dist/index.html`. Until then the form stays a local simulation.

## Behavior

- Addresses already on the list get a normal "thanks", with no second email.
- Requests from other sites are refused; a hidden field turns away basic bots.
- Broadcasts sent from Resend must include `{{{RESEND_UNSUBSCRIBE_URL}}}`.
