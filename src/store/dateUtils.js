const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(value) {
  return String(value).padStart(2, '0');
}

export function formatIsoDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return '';
  }
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )}`;
}

export function parseIsoDate(isoString) {
  if (typeof isoString !== 'string') {
    return null;
  }
  const match = ISO_DATE_PATTERN.exec(isoString.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  // Construct at local noon so DST transitions never shift the calendar day.
  const candidate = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return candidate;
}

export function isValidIsoDate(isoString) {
  return parseIsoDate(isoString) !== null;
}

export function addDaysIso(isoString, days) {
  const parsed = parseIsoDate(isoString);
  if (!parsed || !Number.isFinite(days)) {
    return '';
  }
  const next = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate() + Math.trunc(days),
    12,
    0,
    0,
    0
  );
  return formatIsoDate(next);
}
