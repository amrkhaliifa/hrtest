import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { normalizeSaPhone } from '../../lib/phone';
import { packages } from '../../i18n/packages';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const clip = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

type SheetResult = { ok: boolean; duplicate?: boolean; duplicate_of?: string; existing?: boolean };

async function writeToSheet(lead: Record<string, unknown>): Promise<SheetResult | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(env.SHEET_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ secret: env.SHEET_SECRET, lead }),
        redirect: 'follow',
      });
      const data = (await res.json()) as SheetResult;
      if (data.ok) return data;
    } catch {
      /* retry once, then give up */
    }
  }
  return null;
}

// Plain text on purpose (no parse_mode), so user input can never inject markup.
async function sendTelegram(text: string): Promise<boolean> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export const POST: APIRoute = async ({ request, locals }) => {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ ok: false }, 403);

  const raw = await request.text();
  if (raw.length > 10_000) return json({ ok: false }, 413);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false }, 400);
  }

  const name = clip(body.name, 100);
  const phone = normalizeSaPhone(String(body.phone ?? ''));
  const eventId = String(body.event_id ?? '');

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = 'invalid';
  if (!phone) errors.phone = 'invalid';
  if (body.consent !== true) errors.consent = 'required';
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(eventId)) errors.event_id = 'invalid';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  // Bots that fill the hidden field get a fake success and nothing else happens
  if (body.hp_field) return json({ ok: true, counted: false });

  const a = (body.attribution ?? {}) as Record<string, unknown>;
  const lead = {
    created_at: new Date().toISOString(),
    event_id: eventId,
    status: 'New',
    name,
    phone: phone!,
    wa_link: `https://wa.me/${phone}`,
    business_name: clip(body.business_name, 120),
    package: packages.some((p) => p.id === body.package) ? String(body.package) : '',
    message: clip(body.message, 500),
    language: clip(body.language, 5),
    page_url: clip(body.page_url, 500),
    utm_source: clip(a.utm_source, 100),
    utm_medium: clip(a.utm_medium, 100),
    utm_campaign: clip(a.utm_campaign, 150),
    utm_content: clip(a.utm_content, 150),
    utm_term: clip(a.utm_term, 150),
    fbclid: clip(a.fbclid, 200),
    ttclid: clip(a.ttclid, 200),
    scclid: clip(a.ScCid, 200),
    gclid: clip(a.gclid, 200),
    ip_country: request.headers.get('cf-ipcountry') ?? '',
  };

  const summary = (dup: boolean) =>
    [
      `🔔 طلب جديد${dup ? ' (مكرر)' : ''}`,
      `الاسم: ${lead.name}`,
      `الجوال: ${lead.phone}`,
      `واتساب: ${lead.wa_link}`,
      `الباقة: ${lead.package || '-'}`,
      `المنشأة: ${lead.business_name || '-'}`,
      `اللغة: ${lead.language}`,
      `المصدر: ${lead.utm_source || 'direct'} / ${lead.utm_campaign || '-'}`,
    ].join('\n');

  const sheet = await writeToSheet(lead);

  // The Sheet is down: the lead must still reach a human
  if (!sheet) {
    const saved = await sendTelegram('⚠️ تعذّر الحفظ في الشيت، سجّل هذا الطلب يدوياً\n' + summary(false));
    console.error('[lead] sheet_failed', { event_id: eventId, telegram_fallback: saved });
    if (!saved) return json({ ok: false }, 502);
    return json({ ok: true, counted: true, event_id: eventId });
  }

  const duplicate = Boolean(sheet.duplicate);
  if (!sheet.existing) {
    const p = sendTelegram(summary(duplicate));
    try {
      locals.cfContext.waitUntil(p);
    } catch {
      /* no execution context locally; the promise still runs */
    }
  }

  // No PII in logs
  console.log('[lead] saved', { event_id: eventId, duplicate, retry: Boolean(sheet.existing) });
  return json({ ok: true, counted: !duplicate, event_id: eventId });
};