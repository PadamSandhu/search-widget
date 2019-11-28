import {
  isSameLocation,
  isValidLocation,
  normalizeLocation
} from '../data/locations';
import { addDaysIso, formatIsoDate, isValidIsoDate } from './dateUtils';

export const TABS = Object.freeze([
  Object.freeze({
    id: 'flights',
    label: 'Flights',
    heading: 'Search direct and connecting flights'
  }),
  Object.freeze({
    id: 'stays',
    label: 'Stays',
    heading: 'Find hotels and stays at your destination'
  }),
  Object.freeze({
    id: 'packages',
    label: 'Trip Packages',
    heading: 'Bundle round-trip flights with hotel stays'
  })
]);

export const TAB_IDS = Object.freeze(TABS.map(tab => tab.id));

export const TRIP_TYPES = Object.freeze({
  ROUND_TRIP: 'roundTrip',
  ONE_WAY: 'oneWay'
});

export const TRAVELER_LIMITS = Object.freeze({
  MIN_ADULTS: 1,
  MAX_ADULTS: 9,
  MIN_CHILDREN: 0,
  MAX_CHILDREN: 8,
  MIN_TOTAL: 1,
  MAX_TOTAL: 9
});

export const ActionTypes = Object.freeze({
  SET_ACTIVE_TAB: 'SET_ACTIVE_TAB',
  SET_TRIP_TYPE: 'SET_TRIP_TYPE',
  SET_ORIGIN: 'SET_ORIGIN',
  SET_DESTINATION: 'SET_DESTINATION',
  SWAP_LOCATIONS: 'SWAP_LOCATIONS',
  SET_DEPARTURE_DATE: 'SET_DEPARTURE_DATE',
  SET_RETURN_DATE: 'SET_RETURN_DATE',
  ADJUST_TRAVELERS: 'ADJUST_TRAVELERS',
  SET_TRAVELERS: 'SET_TRAVELERS',
  SET_PROMO_CODE: 'SET_PROMO_CODE',
  SUBMIT_SEARCH: 'SUBMIT_SEARCH',
  RESET_SEARCH: 'RESET_SEARCH'
});

const PROMO_CODE_PATTERN = /^[A-Za-z0-9-]{3,16}$/;

function clampInteger(value, min, max, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  const truncated = Math.trunc(numeric);
  return Math.min(max, Math.max(min, truncated));
}

export function clampTravelers(travelers = {}) {
  const adults = clampInteger(
    travelers.adults,
    TRAVELER_LIMITS.MIN_ADULTS,
    TRAVELER_LIMITS.MAX_ADULTS,
    TRAVELER_LIMITS.MIN_ADULTS
  );
  const maxRemainingChildren = TRAVELER_LIMITS.MAX_TOTAL - adults;
  const children = clampInteger(
    travelers.children,
    TRAVELER_LIMITS.MIN_CHILDREN,
    maxRemainingChildren,
    TRAVELER_LIMITS.MIN_CHILDREN
  );
  return { adults, children };
}

export function requiresOrigin(activeTab) {
  return activeTab !== 'stays';
}

export function requiresReturnDate(activeTab, tripType) {
  return activeTab !== 'flights' || tripType === TRIP_TYPES.ROUND_TRIP;
}

function omitErrorKeys(errors, keys) {
  if (!errors || Object.keys(errors).length === 0) {
    return errors;
  }
  const nextErrors = { ...errors };
  let changed = false;
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    if (Object.prototype.hasOwnProperty.call(nextErrors, key)) {
      delete nextErrors[key];
      changed = true;
    }
  }
  return changed ? nextErrors : errors;
}

export function createInitialState(overrides = {}) {
  const refDate =
    overrides.referenceDate instanceof Date &&
    !Number.isNaN(overrides.referenceDate.getTime())
      ? overrides.referenceDate
      : new Date();
  const baseIso = formatIsoDate(refDate);
  const defaultDeparture = addDaysIso(baseIso, 7);
  const defaultReturn = addDaysIso(baseIso, 14);

  const activeTab = TAB_IDS.includes(overrides.activeTab)
    ? overrides.activeTab
    : 'flights';
  const tripType =
    overrides.tripType === TRIP_TYPES.ONE_WAY
      ? TRIP_TYPES.ONE_WAY
      : TRIP_TYPES.ROUND_TRIP;

  return {
    activeTab,
    tripType,
    origin:
      overrides.origin !== undefined
        ? normalizeLocation(overrides.origin)
        : null,
    destination:
      overrides.destination !== undefined
        ? normalizeLocation(overrides.destination)
        : null,
    departureDate:
      typeof overrides.departureDate === 'string'
        ? overrides.departureDate.trim()
        : defaultDeparture,
    returnDate:
      typeof overrides.returnDate === 'string'
        ? overrides.returnDate.trim()
        : defaultReturn,
    travelers: clampTravelers(overrides.travelers),
    promoCode:
      typeof overrides.promoCode === 'string'
        ? overrides.promoCode.slice(0, 24)
        : '',
    errors: {},
    lastSubmittedSearch: null
  };
}

export function validateSearchState(state, options = {}) {
  const errors = {};
  if (!state || typeof state !== 'object') {
    return {
      isValid: false,
      errors: { form: 'Invalid search state.' }
    };
  }

  const needOrigin = requiresOrigin(state.activeTab);
  const needReturn = requiresReturnDate(state.activeTab, state.tripType);

  if (needOrigin && !isValidLocation(state.origin)) {
    errors.origin = 'Select an origin airport or city.';
  }

  if (!isValidLocation(state.destination)) {
    errors.destination = 'Select a destination airport or city.';
  } else if (
    needOrigin &&
    isValidLocation(state.origin) &&
    isSameLocation(state.origin, state.destination)
  ) {
    errors.destination = 'Origin and destination must be different cities.';
  }

  const departureValid = isValidIsoDate(state.departureDate);
  if (!departureValid) {
    errors.departureDate = 'Enter a valid departure date (YYYY-MM-DD).';
  } else if (
    options.minDate &&
    isValidIsoDate(options.minDate) &&
    state.departureDate.trim() < options.minDate.trim()
  ) {
    errors.departureDate = `Departure date cannot be earlier than ${options.minDate.trim()}.`;
  }

  if (needReturn) {
    const returnValid = isValidIsoDate(state.returnDate);
    if (!returnValid) {
      errors.returnDate = 'Enter a valid return date (YYYY-MM-DD).';
    } else if (
      departureValid &&
      state.returnDate.trim() < state.departureDate.trim()
    ) {
      errors.returnDate =
        'Return date must be on or after the departure date.';
    }
  }

  const adults = state.travelers ? state.travelers.adults : NaN;
  const children = state.travelers ? state.travelers.children : NaN;
  const totalTravelers = adults + children;

  if (
    !Number.isInteger(adults) ||
    !Number.isInteger(children) ||
    adults < TRAVELER_LIMITS.MIN_ADULTS ||
    adults > TRAVELER_LIMITS.MAX_ADULTS ||
    children < TRAVELER_LIMITS.MIN_CHILDREN ||
    children > TRAVELER_LIMITS.MAX_CHILDREN ||
    totalTravelers < TRAVELER_LIMITS.MIN_TOTAL ||
    totalTravelers > TRAVELER_LIMITS.MAX_TOTAL
  ) {
    errors.travelers =
      'Total travelers must be between 1 and 9 with at least 1 adult.';
  }

  const trimmedPromo = String(state.promoCode || '').trim();
  if (trimmedPromo.length > 0 && !PROMO_CODE_PATTERN.test(trimmedPromo)) {
    errors.promoCode =
      'Promo code must be 3 to 16 letters, numbers, or hyphens.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export function buildSearchPayload(state, options = {}) {
  const validation = validateSearchState(state, options);
  if (!validation.isValid) {
    return null;
  }

  const includeOrigin = requiresOrigin(state.activeTab);
  const includeReturn = requiresReturnDate(state.activeTab, state.tripType);
  const effectiveTripType =
    state.activeTab === 'flights' ? state.tripType : TRIP_TYPES.ROUND_TRIP;
  const trimmedPromo = String(state.promoCode || '').trim();

  return {
    category: state.activeTab,
    tripType: effectiveTripType,
    origin: includeOrigin ? normalizeLocation(state.origin) : null,
    destination: normalizeLocation(state.destination),
    departureDate: state.departureDate.trim(),
    returnDate: includeReturn ? state.returnDate.trim() : null,
    travelers: {
      adults: state.travelers.adults,
      children: state.travelers.children,
      total: state.travelers.adults + state.travelers.children
    },
    promoCode: trimmedPromo ? trimmedPromo.toUpperCase() : null
  };
}

export function widgetReducer(state, action) {
  if (!action || typeof action.type !== 'string') {
    return state;
  }

  switch (action.type) {
    case ActionTypes.SET_ACTIVE_TAB: {
      const nextTab = action.payload;
      if (!TAB_IDS.includes(nextTab) || nextTab === state.activeTab) {
        return state;
      }
      let nextReturnDate = state.returnDate;
      if (
        requiresReturnDate(nextTab, state.tripType) &&
        isValidIsoDate(state.departureDate) &&
        (!isValidIsoDate(nextReturnDate) || nextReturnDate < state.departureDate)
      ) {
        nextReturnDate = addDaysIso(state.departureDate, 5);
      }
      return {
        ...state,
        activeTab: nextTab,
        returnDate: nextReturnDate,
        errors: {}
      };
    }

    case ActionTypes.SET_TRIP_TYPE: {
      const nextType = action.payload;
      if (
        nextType !== TRIP_TYPES.ROUND_TRIP &&
        nextType !== TRIP_TYPES.ONE_WAY
      ) {
        return state;
      }
      if (nextType === state.tripType) {
        return state;
      }
      let nextReturnDate = state.returnDate;
      if (
        nextType === TRIP_TYPES.ROUND_TRIP &&
        isValidIsoDate(state.departureDate) &&
        (!isValidIsoDate(nextReturnDate) || nextReturnDate < state.departureDate)
      ) {
        nextReturnDate = addDaysIso(state.departureDate, 5);
      }
      return {
        ...state,
        tripType: nextType,
        returnDate: nextReturnDate,
        errors: omitErrorKeys(state.errors, ['returnDate'])
      };
    }

    case ActionTypes.SET_ORIGIN: {
      const nextOrigin = normalizeLocation(action.payload);
      const clearedKeys = ['origin'];
      if (
        !nextOrigin ||
        !state.destination ||
        !isSameLocation(nextOrigin, state.destination)
      ) {
        if (
          state.errors.destination ===
          'Origin and destination must be different cities.'
        ) {
          clearedKeys.push('destination');
        }
      }
      return {
        ...state,
        origin: nextOrigin,
        errors: omitErrorKeys(state.errors, clearedKeys)
      };
    }

    case ActionTypes.SET_DESTINATION: {
      return {
        ...state,
        destination: normalizeLocation(action.payload),
        errors: omitErrorKeys(state.errors, ['destination'])
      };
    }

    case ActionTypes.SWAP_LOCATIONS: {
      return {
        ...state,
        origin: state.destination,
        destination: state.origin,
        errors: omitErrorKeys(state.errors, ['origin', 'destination'])
      };
    }

    case ActionTypes.SET_DEPARTURE_DATE: {
      const nextDeparture = String(action.payload || '').trim();
      const clearedKeys = ['departureDate'];
      if (
        isValidIsoDate(nextDeparture) &&
        isValidIsoDate(state.returnDate) &&
        state.returnDate >= nextDeparture
      ) {
        clearedKeys.push('returnDate');
      }
      return {
        ...state,
        departureDate: nextDeparture,
        errors: omitErrorKeys(state.errors, clearedKeys)
      };
    }

    case ActionTypes.SET_RETURN_DATE: {
      const nextReturn = String(action.payload || '').trim();
      return {
        ...state,
        returnDate: nextReturn,
        errors: omitErrorKeys(state.errors, ['returnDate'])
      };
    }

    case ActionTypes.ADJUST_TRAVELERS: {
      const payload = action.payload || {};
      const delta = Number(payload.delta);
      if (!Number.isFinite(delta) || delta === 0) {
        return state;
      }
      const step = Math.trunc(delta);
      let nextAdults = state.travelers.adults;
      let nextChildren = state.travelers.children;

      if (payload.type === 'adults') {
        nextAdults = clampInteger(
          nextAdults + step,
          TRAVELER_LIMITS.MIN_ADULTS,
          TRAVELER_LIMITS.MAX_TOTAL - nextChildren,
          nextAdults
        );
      } else if (payload.type === 'children') {
        nextChildren = clampInteger(
          nextChildren + step,
          TRAVELER_LIMITS.MIN_CHILDREN,
          TRAVELER_LIMITS.MAX_TOTAL - nextAdults,
          nextChildren
        );
      } else {
        return state;
      }

      if (
        nextAdults === state.travelers.adults &&
        nextChildren === state.travelers.children
      ) {
        return state;
      }

      return {
        ...state,
        travelers: { adults: nextAdults, children: nextChildren },
        errors: omitErrorKeys(state.errors, ['travelers'])
      };
    }

    case ActionTypes.SET_TRAVELERS: {
      return {
        ...state,
        travelers: clampTravelers(action.payload),
        errors: omitErrorKeys(state.errors, ['travelers'])
      };
    }

    case ActionTypes.SET_PROMO_CODE: {
      const sanitized = String(action.payload || '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .slice(0, 24);
      return {
        ...state,
        promoCode: sanitized,
        errors: omitErrorKeys(state.errors, ['promoCode'])
      };
    }

    case ActionTypes.SUBMIT_SEARCH: {
      const options = action.payload || {};
      const validation = validateSearchState(state, options);
      if (!validation.isValid) {
        return {
          ...state,
          errors: validation.errors
        };
      }
      return {
        ...state,
        errors: {},
        lastSubmittedSearch: buildSearchPayload(state, options)
      };
    }

    case ActionTypes.RESET_SEARCH: {
      return createInitialState(action.payload);
    }

    default:
      return state;
  }
}
