export const DEFAULT_LOCATIONS = Object.freeze([
  Object.freeze({
    code: 'YYZ',
    city: 'Toronto',
    name: 'Toronto Pearson International',
    country: 'Canada'
  }),
  Object.freeze({
    code: 'YVR',
    city: 'Vancouver',
    name: 'Vancouver International',
    country: 'Canada'
  }),
  Object.freeze({
    code: 'YUL',
    city: 'Montreal',
    name: 'Montreal-Trudeau International',
    country: 'Canada'
  }),
  Object.freeze({
    code: 'YYC',
    city: 'Calgary',
    name: 'Calgary International',
    country: 'Canada'
  }),
  Object.freeze({
    code: 'YOW',
    city: 'Ottawa',
    name: 'Ottawa Macdonald-Cartier International',
    country: 'Canada'
  }),
  Object.freeze({
    code: 'YHZ',
    city: 'Halifax',
    name: 'Halifax Stanfield International',
    country: 'Canada'
  }),
  Object.freeze({
    code: 'JFK',
    city: 'New York',
    name: 'John F. Kennedy International',
    country: 'United States'
  }),
  Object.freeze({
    code: 'LAX',
    city: 'Los Angeles',
    name: 'Los Angeles International',
    country: 'United States'
  }),
  Object.freeze({
    code: 'SFO',
    city: 'San Francisco',
    name: 'San Francisco International',
    country: 'United States'
  }),
  Object.freeze({
    code: 'ORD',
    city: 'Chicago',
    name: "O'Hare International",
    country: 'United States'
  }),
  Object.freeze({
    code: 'SEA',
    city: 'Seattle',
    name: 'Seattle-Tacoma International',
    country: 'United States'
  }),
  Object.freeze({
    code: 'BOS',
    city: 'Boston',
    name: 'Logan International',
    country: 'United States'
  }),
  Object.freeze({
    code: 'LHR',
    city: 'London',
    name: 'Heathrow Airport',
    country: 'United Kingdom'
  }),
  Object.freeze({
    code: 'CDG',
    city: 'Paris',
    name: 'Charles de Gaulle Airport',
    country: 'France'
  }),
  Object.freeze({
    code: 'FRA',
    city: 'Frankfurt',
    name: 'Frankfurt Airport',
    country: 'Germany'
  }),
  Object.freeze({
    code: 'HND',
    city: 'Tokyo',
    name: 'Haneda Airport',
    country: 'Japan'
  })
]);

export function isValidLocation(location) {
  return Boolean(
    location &&
      typeof location === 'object' &&
      typeof location.code === 'string' &&
      location.code.trim().length > 0 &&
      typeof location.city === 'string' &&
      location.city.trim().length > 0
  );
}

export function normalizeLocation(location) {
  if (!isValidLocation(location)) {
    return null;
  }
  return {
    code: location.code.trim().toUpperCase(),
    city: location.city.trim(),
    name: typeof location.name === 'string' ? location.name.trim() : '',
    country: typeof location.country === 'string' ? location.country.trim() : ''
  };
}

export function formatLocationLabel(location) {
  if (!isValidLocation(location)) {
    return '';
  }
  return `${location.city.trim()} (${location.code.trim().toUpperCase()})`;
}

export function isSameLocation(first, second) {
  if (!isValidLocation(first) || !isValidLocation(second)) {
    return false;
  }
  if (first.code.trim().toUpperCase() === second.code.trim().toUpperCase()) {
    return true;
  }
  return first.city.trim().toLowerCase() === second.city.trim().toLowerCase();
}

export function filterLocations(
  query,
  locations = DEFAULT_LOCATIONS,
  limit = 8
) {
  const source = Array.isArray(locations) ? locations : DEFAULT_LOCATIONS;
  const maxItems = Number.isInteger(limit) && limit > 0 ? limit : 8;
  const normalizedQuery = String(query || '')
    .trim()
    .toLowerCase();

  if (!normalizedQuery) {
    return source.slice(0, maxItems);
  }

  const scored = [];

  for (let i = 0; i < source.length; i += 1) {
    const item = source[i];
    if (!isValidLocation(item)) {
      continue;
    }

    const code = item.code.toLowerCase();
    const city = item.city.toLowerCase();
    const name = String(item.name || '').toLowerCase();
    const country = String(item.country || '').toLowerCase();
    const label = formatLocationLabel(item).toLowerCase();

    let rank = -1;
    if (code === normalizedQuery || label === normalizedQuery) {
      rank = 0;
    } else if (
      code.startsWith(normalizedQuery) ||
      city.startsWith(normalizedQuery)
    ) {
      rank = 1;
    } else if (
      city.includes(normalizedQuery) ||
      name.includes(normalizedQuery) ||
      country.includes(normalizedQuery) ||
      label.includes(normalizedQuery)
    ) {
      rank = 2;
    }

    if (rank !== -1) {
      scored.push({ item, rank, index: i });
    }
  }

  scored.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return scored.slice(0, maxItems).map(entry => entry.item);
}

export function resolveLocationInput(rawInput, locations = DEFAULT_LOCATIONS) {
  const source = Array.isArray(locations) ? locations : DEFAULT_LOCATIONS;
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return null;
  }

  const lower = trimmed.toLowerCase();
  const parenCodeMatch = /\(([a-z]{3})\)$/i.exec(trimmed);
  const extractedCode = parenCodeMatch
    ? parenCodeMatch[1].toLowerCase()
    : null;

  for (let i = 0; i < source.length; i += 1) {
    const item = source[i];
    if (!isValidLocation(item)) {
      continue;
    }
    const code = item.code.trim().toLowerCase();
    const city = item.city.trim().toLowerCase();
    const label = formatLocationLabel(item).toLowerCase();

    if (
      code === lower ||
      city === lower ||
      label === lower ||
      (extractedCode && code === extractedCode)
    ) {
      return item;
    }
  }

  return null;
}
