import type { APIRoute } from 'astro';
import { normalizeSaPhone } from '../../lib/phone';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

export const POST: APIRoute = async ({ request }) => {
  // Same-origin only
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ ok: false }, 403);
  }

  const raw = await request.text();
  if (raw.length > 10_000) return json({ ok: false }, 413);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false }, 400);
  }

  const name = String(body.name ?? '').trim();
  const phone = normalizeSaPhone(String(body.phone ?? ''));
  const eventId = String(body.event_id ?? '');

  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 100) errors.name = 'invalid';
  if (!phone) errors.phone = 'invalid';
  if (body.consent !== true) errors.consent = 'required';
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(eventId)) errors.event_id = 'invalid';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  // Bots that fill the hidden field get a fake success and nothing else happens
  if (body.hp_field) return json({ ok: true, counted: false });

  // DEV ONLY: masked log. Never log full phone numbers in production.
  console.log('[lead]', {
    event_id: eventId,
    name,
    phone: `${phone!.slice(0, 5)}*****`,
    package: body.package,
    language: body.language,
    attribution: body.attribution,
    cookies: body.cookies,
  });

  return json({ ok: true, counted: true, event_id: eventId });
};