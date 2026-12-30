const USD_TO_INR = 84;

export function isIndiaUser() {
  if (typeof window === 'undefined') return false;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return true;
    const langs = navigator.languages || [navigator.language || ''];
    return langs.some((l) => /[-_]IN$/i.test(l) || /^(hi|ta|te|kn|ml|mr|bn|gu|pa)/i.test(l));
  } catch {
    return false;
  }
}

export function formatPrice(usdAmount, { inIndia = isIndiaUser() } = {}) {
  const amount = Number(usdAmount) || 0;
  if (inIndia) {
    const inr = Math.round(amount * USD_TO_INR);
    return `₹${new Intl.NumberFormat('en-IN').format(inr)}`;
  }
  return `$${new Intl.NumberFormat('en-US').format(amount)}`;
}
