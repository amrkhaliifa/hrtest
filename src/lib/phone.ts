const AR = '٠١٢٣٤٥٦٧٨٩';
const FA = '۰۱۲۳۴۵۶۷۸۹';

// Returns '9665XXXXXXXX' for a valid Saudi mobile, otherwise null.
export function normalizeSaPhone(input: string): string | null {
  let s = input
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/\D/g, '');
  if (s.startsWith('00966')) s = s.slice(2);
  let rest: string;
  if (s.startsWith('966')) rest = s.slice(3);
  else if (s.startsWith('0')) rest = s.slice(1);
  else rest = s;
  return /^5\d{8}$/.test(rest) ? `966${rest}` : null;
}