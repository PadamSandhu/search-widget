import {
  DEFAULT_LOCATIONS,
  filterLocations,
  formatLocationLabel,
  isSameLocation,
  resolveLocationInput
} from '../data/locations';
import {
  ActionTypes,
  TRAVELER_LIMITS,
  TRIP_TYPES,
  addDaysIso,
  buildSearchPayload,
  createInitialState,
  formatIsoDate,
  isValidIsoDate,
  validateSearchState,
  widgetReducer
} from '../store';

const TORONTO = DEFAULT_LOCATIONS.find(item => item.code === 'YYZ');
const VANCOUVER = DEFAULT_LOCATIONS.find(item => item.code === 'YVR');
const MONTREAL = DEFAULT_LOCATIONS.find(item => item.code === 'YUL');

describe('dateUtils', () => {
  test('validates calendar dates including leap years', () => {
    expect(isValidIsoDate('2019-11-27')).toBe(true);
    expect(isValidIsoDate('2020-02-29')).toBe(true);
    expect(isValidIsoDate('2019-02-29')).toBe(false);
    expect(isValidIsoDate('2019-04-31')).toBe(false);
    expect(isValidIsoDate('11/27/2019')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  test('adds days safely across DST and month boundaries', () => {
    expect(addDaysIso('2019-11-02', 5)).toBe('2019-11-07');
    expect(addDaysIso('2019-12-29', 5)).toBe('2020-01-03');
    expect(formatIsoDate(new Date(2019, 10, 27, 12, 0, 0))).toBe('2019-11-27');
  });
});

describe('location helpers', () => {
  test('ranks exact airport code ahead of prefix and substring matches', () => {
    const codeMatches = filterLocations('jfk', DEFAULT_LOCATIONS);
    expect(codeMatches[0].code).toBe('JFK');

    const cityMatches = filterLocations('van', DEFAULT_LOCATIONS);
    expect(cityMatches[0].code).toBe('YVR');

    const countryMatches = filterLocations('japan', DEFAULT_LOCATIONS);
    expect(countryMatches).toHaveLength(1);
    expect(countryMatches[0].code).toBe('HND');
  });

  test('resolves typed codes, city names, and formatted labels', () => {
    expect(resolveLocationInput('yyz')).toEqual(TORONTO);
    expect(resolveLocationInput('Vancouver')).toEqual(VANCOUVER);
    expect(resolveLocationInput(formatLocationLabel(MONTREAL))).toEqual(
      MONTREAL
    );
    expect(resolveLocationInput('Unknown Harbor')).toBeNull();
  });

  test('detects matching locations by IATA code or city name', () => {
    expect(isSameLocation(TORONTO, { code: 'yyz', city: 'Other' })).toBe(true);
    expect(isSameLocation(TORONTO, { code: 'YTZ', city: 'toronto' })).toBe(
      true
    );
    expect(isSameLocation(TORONTO, VANCOUVER)).toBe(false);
  });
});

describe('widgetStore reducer and validation', () => {
  const referenceDate = new Date(2019, 10, 27, 12, 0, 0);

  test('creates deterministic initial state from referenceDate and clamps travelers', () => {
    const state = createInitialState({
      referenceDate,
      travelers: { adults: 0, children: 14 }
    });

    expect(state.activeTab).toBe('flights');
    expect(state.tripType).toBe(TRIP_TYPES.ROUND_TRIP);
    expect(state.departureDate).toBe('2019-12-04');
    expect(state.returnDate).toBe('2019-12-11');
    expect(state.travelers).toEqual({
      adults: TRAVELER_LIMITS.MIN_ADULTS,
      children: TRAVELER_LIMITS.MAX_TOTAL - TRAVELER_LIMITS.MIN_ADULTS
    });
  });

  test('switches active tabs, ignores invalid tabs, and clears stale errors', () => {
    let state = createInitialState({ referenceDate });
    state = widgetReducer(state, { type: ActionTypes.SUBMIT_SEARCH });
    expect(Object.keys(state.errors).length).toBeGreaterThan(0);

    const unchanged = widgetReducer(state, {
      type: ActionTypes.SET_ACTIVE_TAB,
      payload: 'cruises'
    });
    expect(unchanged).toBe(state);

    state = widgetReducer(state, {
      type: ActionTypes.SET_ACTIVE_TAB,
      payload: 'stays'
    });
    expect(state.activeTab).toBe('stays');
    expect(state.errors).toEqual({});
  });

  test('swaps origin and destination including single-sided selections', () => {
    let state = createInitialState({
      referenceDate,
      origin: TORONTO,
      destination: VANCOUVER
    });

    state = widgetReducer(state, { type: ActionTypes.SWAP_LOCATIONS });
    expect(state.origin.code).toBe('YVR');
    expect(state.destination.code).toBe('YYZ');

    const oneSided = createInitialState({
      referenceDate,
      origin: TORONTO,
      destination: null
    });
    const swappedOneSided = widgetReducer(oneSided, {
      type: ActionTypes.SWAP_LOCATIONS
    });
    expect(swappedOneSided.origin).toBeNull();
    expect(swappedOneSided.destination.code).toBe('YYZ');
  });

  test('rejects identical origin and destination cities', () => {
    let state = createInitialState({
      referenceDate,
      origin: TORONTO,
      destination: { ...TORONTO }
    });

    state = widgetReducer(state, { type: ActionTypes.SUBMIT_SEARCH });
    expect(state.errors.destination).toBe(
      'Origin and destination must be different cities.'
    );
    expect(state.lastSubmittedSearch).toBeNull();
  });

  test('enforces returnDate >= departureDate for roundTrip and skips returnDate for oneWay', () => {
    let state = createInitialState({
      referenceDate,
      origin: TORONTO,
      destination: VANCOUVER,
      departureDate: '2019-12-15',
      returnDate: '2019-12-10'
    });

    state = widgetReducer(state, { type: ActionTypes.SUBMIT_SEARCH });
    expect(state.errors.returnDate).toBe(
      'Return date must be on or after the departure date.'
    );
    expect(state.lastSubmittedSearch).toBeNull();

    state = widgetReducer(state, {
      type: ActionTypes.SET_RETURN_DATE,
      payload: '2019-12-15'
    });
    expect(validateSearchState(state).isValid).toBe(true);

    let oneWayState = createInitialState({
      referenceDate,
      tripType: TRIP_TYPES.ONE_WAY,
      origin: TORONTO,
      destination: VANCOUVER,
      departureDate: '2019-12-15',
      returnDate: ''
    });
    oneWayState = widgetReducer(oneWayState, {
      type: ActionTypes.SUBMIT_SEARCH
    });
    expect(oneWayState.errors).toEqual({});
    expect(oneWayState.lastSubmittedSearch.returnDate).toBeNull();
    expect(oneWayState.lastSubmittedSearch.tripType).toBe(TRIP_TYPES.ONE_WAY);

    const backToRoundTrip = widgetReducer(oneWayState, {
      type: ActionTypes.SET_TRIP_TYPE,
      payload: TRIP_TYPES.ROUND_TRIP
    });
    expect(backToRoundTrip.returnDate).toBe('2019-12-20');
  });

  test('enforces traveler bounds between 1 and 9 across adults and children', () => {
    let state = createInitialState({ referenceDate });

    state = widgetReducer(state, {
      type: ActionTypes.ADJUST_TRAVELERS,
      payload: { type: 'adults', delta: -1 }
    });
    expect(state.travelers.adults).toBe(1);

    state = widgetReducer(state, {
      type: ActionTypes.ADJUST_TRAVELERS,
      payload: { type: 'children', delta: -1 }
    });
    expect(state.travelers.children).toBe(0);

    state = widgetReducer(state, {
      type: ActionTypes.ADJUST_TRAVELERS,
      payload: { type: 'adults', delta: 5 }
    });
    expect(state.travelers.adults).toBe(6);

    state = widgetReducer(state, {
      type: ActionTypes.ADJUST_TRAVELERS,
      payload: { type: 'children', delta: 6 }
    });
    expect(state.travelers).toEqual({ adults: 6, children: 3 });

    const invalidRaw = {
      ...state,
      origin: TORONTO,
      destination: VANCOUVER,
      travelers: { adults: 5, children: 5 }
    };
    const result = validateSearchState(invalidRaw);
    expect(result.isValid).toBe(false);
    expect(result.errors.travelers).toMatch(/between 1 and 9/);
  });

  test('validates optional promoCode and emits normalized search payloads', () => {
    let state = createInitialState({
      referenceDate,
      origin: TORONTO,
      destination: VANCOUVER,
      departureDate: '2019-12-10',
      returnDate: '2019-12-18',
      travelers: { adults: 2, children: 1 },
      promoCode: 'bad!'
    });

    state = widgetReducer(state, { type: ActionTypes.SUBMIT_SEARCH });
    expect(state.errors.promoCode).toBe(
      'Promo code must be 3 to 16 letters, numbers, or hyphens.'
    );

    state = widgetReducer(state, {
      type: ActionTypes.SET_PROMO_CODE,
      payload: ' save19 '
    });
    state = widgetReducer(state, { type: ActionTypes.SUBMIT_SEARCH });

    expect(state.errors).toEqual({});
    expect(state.lastSubmittedSearch).toEqual({
      category: 'flights',
      tripType: 'roundTrip',
      origin: {
        code: 'YYZ',
        city: 'Toronto',
        name: 'Toronto Pearson International',
        country: 'Canada'
      },
      destination: {
        code: 'YVR',
        city: 'Vancouver',
        name: 'Vancouver International',
        country: 'Canada'
      },
      departureDate: '2019-12-10',
      returnDate: '2019-12-18',
      travelers: {
        adults: 2,
        children: 1,
        total: 3
      },
      promoCode: 'SAVE19'
    });

    const staysPayload = buildSearchPayload({
      ...state,
      activeTab: 'stays',
      tripType: TRIP_TYPES.ONE_WAY
    });
    expect(staysPayload.category).toBe('stays');
    expect(staysPayload.origin).toBeNull();
    expect(staysPayload.tripType).toBe('roundTrip');
    expect(staysPayload.returnDate).toBe('2019-12-18');
  });
});
