// Signup endpoint for the Run Amok site. Saves the address as a Resend contact
// and, when configured, sends one welcome email to new contacts only, so the
// form can't be used to send repeated mail to someone else's address.

const RESEND = 'https://api.resend.com';
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean);
    const cors = allowed.includes(origin)
      ? {'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin'}
      : {};
    const reply = (status, body) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json', ...cors}});

    if (!cors['Access-Control-Allow-Origin']) return reply(403, {error: 'origin'});
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    if (request.method !== 'POST') return reply(405, {error: 'method'});
    if (!env.RESEND_API_KEY) return reply(500, {error: 'config'});

    let data;
    try { data = await request.json(); } catch { return reply(400, {error: 'body'}); }
    // Bots fill the hidden "website" field; pretend success and do nothing.
    if (data?.website) return reply(200, {ok: true});
    const email = String(data?.email || '').trim().toLowerCase();
    if (email.length > 320 || !EMAIL.test(email)) return reply(422, {error: 'email'});

    const resend = (path, body, headers = {}) => fetch(RESEND + path, {
      method: 'POST',
      headers: {'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', ...headers},
      body: JSON.stringify(body),
    });

    const contact = {email, unsubscribed: false};
    if (env.RESEND_SEGMENT_ID) contact.segments = [{id: env.RESEND_SEGMENT_ID}];
    const created = await resend('/contacts', contact);
    if (!created.ok) {
      const detail = await created.text();
      // Someone already on the list: confirm again, but don't email them twice.
      if ([409, 422].includes(created.status) && /exist/i.test(detail)) return reply(200, {ok: true});
      console.error('Resend contact', created.status, detail);
      return reply(502, {error: 'contact'});
    }

    if (env.WELCOME_FROM) {
      const sent = await resend('/emails', {
        from: env.WELCOME_FROM,
        to: [email],
        subject: env.WELCOME_SUBJECT || "You're in the loop",
        ...(env.WELCOME_REPLY_TO ? {reply_to: env.WELCOME_REPLY_TO} : {}),
        html: welcomeHTML(),
        text: welcomeText(),
      }, {'Idempotency-Key': `welcome-${email}`.slice(0, 256)});
      // The address is saved either way; a failed welcome email is only logged.
      if (!sent.ok) console.error('Resend email', sent.status, await sent.text());
    }
    return reply(200, {ok: true});
  },
};

function welcomeText() {
  return [
    'Thanks for signing up for news about Run Amok.',
    "We'll write when there are new screenings and updates on the film.",
  ].join('\n\n');
}

// The cast picture is served by the site (email apps can't show AVIF, so it's a JPEG).
const CAST_IMAGE = 'https://runamokmovie.com/assets/email/welcome-cast.jpg';

function welcomeHTML() {
  return `<!doctype html><html><body style="margin:0;background:#f0b22b;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#202019">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding-bottom:20px"><a href="https://runamokmovie.com"><img src="${CAST_IMAGE}" width="520" alt="The cast of Run Amok" style="display:block;width:100%;max-width:520px;height:auto;border:0"></a></td></tr>
<tr><td style="background:#f6efe0;border-radius:6px;padding:36px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:28px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding-bottom:16px">You're in the loop</td></tr>
<tr><td style="font-size:16px;line-height:1.5;padding-bottom:12px">Thanks for signing up for news about <strong>Run Amok</strong>.</td></tr>
<tr><td style="font-size:16px;line-height:1.5">We'll write when there are new screenings and updates on the film.</td></tr>
</table></td></tr>
</table></td></tr></table></body></html>`;
}
