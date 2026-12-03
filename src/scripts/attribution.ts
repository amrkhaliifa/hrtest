const KEYS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'fbclid', 'ttclid', 'ScCid', 'gclid', 'wbraid', 'gbraid',
] as const;
const STORE_KEY = 'attr_v1';
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type Attribution = Partial<Record<(typeof KEYS)[number], string>> & {
  landing_url?: string;
  referrer?: string;
  first_seen?: number;
};

function read(): Attribution {
  try {
    const o = JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Attribution;
    return Date.now() - (o.first_seen ?? 0) > TTL_MS ? {} : o;
  } catch {
    return {};
  }
}

export function captureAttribution(): Attribution {
  const next = read();
  const params = new URLSearchParams(location.search);
  for (const k of KEYS) {
    const v = params.get(k);
    if (v) next[k] = v.slice(0, 200); // newest click ID wins, empty values never overwrite
  }
  if (!next.first_seen) {
    next.first_seen = Date.now();
    next.landing_url = location.href.slice(0, 500);
    next.referrer = document.referrer.slice(0, 500);
  }
  try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  return next;
}