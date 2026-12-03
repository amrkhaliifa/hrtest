import { captureAttribution, type Attribution } from './attribution';
import { normalizeSaPhone } from '../lib/phone';

type Field = 'name' | 'phone' | 'consent';

const newId = () =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;

function cookie(name: string): string | undefined {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : undefined;
}

function platformCookies(a: Attribution) {
  const fbc = cookie('_fbc') ?? (a.fbclid ? `fb.1.${a.first_seen ?? Date.now()}.${a.fbclid}` : undefined);
  return { fbp: cookie('_fbp'), fbc, ttp: cookie('_ttp'), scid: cookie('_scid') };
}

const form = document.querySelector<HTMLFormElement>('#lead-form');
if (form) init(form);

function init(form: HTMLFormElement) {
  const attribution = captureAttribution();
  const startedAt = Date.now();
  let eventId = newId(); // reused on retries, renewed only after a success
  let sending = false;

  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const success = document.getElementById('lead-success')!;
  const select = form.querySelector('select[name="package"]');
  if (!(select instanceof HTMLSelectElement)) throw new Error('Package select not found');

  document.querySelectorAll<HTMLElement>('[data-package]').forEach((el) => {
    el.addEventListener('click', () => { select.value = el.dataset.package ?? ''; });
  });

  const setError = (field: Field, on: boolean) => {
    form.querySelector<HTMLElement>(`[data-error-for="${field}"]`)!.hidden = !on;
    form.querySelector<HTMLElement>(`[name="${field}"]`)?.setAttribute('aria-invalid', String(on));
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;

    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const rawPhone = String(data.get('phone') ?? '');
    const consent = data.get('consent') === 'on';

    const bad = { name: name.length < 2, phone: !normalizeSaPhone(rawPhone), consent: !consent };
    (Object.keys(bad) as Field[]).forEach((f) => setError(f, bad[f]));
    status.textContent = '';
    if (bad.name || bad.phone || bad.consent) return;

    sending = true;
    button.disabled = true;
    status.textContent = form.dataset.sending ?? '';

    const payload = {
      event_id: eventId,
      name,
      phone: rawPhone,
      business_name: String(data.get('business_name') ?? '').trim(),
      package: String(data.get('package') ?? ''),
      message: String(data.get('message') ?? '').trim(),
      language: document.documentElement.lang,
      consent: true,
      page_url: location.href,
      form_started_at: startedAt,
      hp_field: String(data.get('hp_field') ?? ''),
      attribution,
      cookies: platformCookies(attribution),
    };

    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; counted?: boolean };

      if (res.ok && json.ok) {
        if (json.counted) {
          const w = window as unknown as { dataLayer?: unknown[] };
          (w.dataLayer ??= []).push({ event: 'lead_submit_success', event_id: eventId });
        }
          eventId = newId();
           status.textContent = '';
        form.hidden = true;
        success.hidden = false;
        success.focus();
        return;
      }
      status.textContent = form.dataset.network ?? '';
    } catch {
      status.textContent = form.dataset.network ?? '';
    } finally {
      sending = false;
      if (form.hidden === false) button.disabled = false;
    }
  });
}