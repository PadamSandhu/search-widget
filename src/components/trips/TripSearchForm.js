import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { DEFAULT_LOCATIONS, resolveLocationInput } from '../../data/locations';
import {
  ActionTypes,
  TRIP_TYPES,
  buildSearchPayload,
  requiresOrigin,
  requiresReturnDate,
  validateSearchState
} from '../../store';
import { LocationCombobox } from './LocationCombobox';
import { TravelerCounter } from './TravelerCounter';
import './trips.css';

const SUBMIT_LABELS = {
  flights: 'Search Flights',
  stays: 'Search Stays',
  packages: 'Search Packages'
};

export function TripSearchForm({
  state,
  dispatch,
  locations = DEFAULT_LOCATIONS,
  minDate,
  idPrefix = 'sw',
  onValidSubmit
}) {
  const fieldRefs = useRef({});
  const draftQueriesRef = useRef({ origin: '', destination: '' });

  const showOrigin = requiresOrigin(state.activeTab);
  const showReturnDate = requiresReturnDate(state.activeTab, state.tripType);
  const showTripTypeToggle = state.activeTab === 'flights';

  const registerRef = key => node => {
    fieldRefs.current[key] = node;
  };

  const focusFirstInvalidField = errors => {
    const orderedKeys = [
      'origin',
      'destination',
      'departureDate',
      'returnDate',
      'promoCode'
    ];
    for (let i = 0; i < orderedKeys.length; i += 1) {
      const key = orderedKeys[i];
      if (errors[key] && fieldRefs.current[key]) {
        fieldRefs.current[key].focus();
        break;
      }
    }
  };

  const handleSwap = () => {
    draftQueriesRef.current = { origin: '', destination: '' };
    dispatch({ type: ActionTypes.SWAP_LOCATIONS });
  };

  const handleSubmit = event => {
    event.preventDefault();

    let resolvedOrigin = state.origin;
    let resolvedDestination = state.destination;

    if (showOrigin && !resolvedOrigin && draftQueriesRef.current.origin) {
      const candidate = resolveLocationInput(
        draftQueriesRef.current.origin,
        locations
      );
      if (candidate) {
        resolvedOrigin = candidate;
        draftQueriesRef.current.origin = '';
        dispatch({ type: ActionTypes.SET_ORIGIN, payload: candidate });
      }
    }

    if (!resolvedDestination && draftQueriesRef.current.destination) {
      const candidate = resolveLocationInput(
        draftQueriesRef.current.destination,
        locations
      );
      if (candidate) {
        resolvedDestination = candidate;
        draftQueriesRef.current.destination = '';
        dispatch({ type: ActionTypes.SET_DESTINATION, payload: candidate });
      }
    }

    const candidateState = {
      ...state,
      origin: resolvedOrigin,
      destination: resolvedDestination
    };

    const options = minDate ? { minDate } : {};
    const validation = validateSearchState(candidateState, options);

    dispatch({ type: ActionTypes.SUBMIT_SEARCH, payload: options });

    if (!validation.isValid) {
      focusFirstInvalidField(validation.errors);
      return;
    }

    if (typeof onValidSubmit === 'function') {
      const payload = buildSearchPayload(candidateState, options);
      if (payload) {
        onValidSubmit(payload);
      }
    }
  };

  const departureId = `${idPrefix}-departure-date`;
  const departureErrorId = `${departureId}-error`;
  const returnId = `${idPrefix}-return-date`;
  const returnErrorId = `${returnId}-error`;
  const promoId = `${idPrefix}-promo-code`;
  const promoErrorId = `${promoId}-error`;

  return (
    <form className="sw-form" onSubmit={handleSubmit} noValidate>
      {showTripTypeToggle ? (
        <fieldset className="sw-trip-type">
          <legend className="sw-visually-hidden">Trip type</legend>
          <div className="sw-trip-type__options">
            <label className="sw-radio-label">
              <input
                type="radio"
                name={`${idPrefix}-tripType`}
                value={TRIP_TYPES.ROUND_TRIP}
                checked={state.tripType === TRIP_TYPES.ROUND_TRIP}
                onChange={() =>
                  dispatch({
                    type: ActionTypes.SET_TRIP_TYPE,
                    payload: TRIP_TYPES.ROUND_TRIP
                  })
                }
              />
              <span>Round-trip</span>
            </label>
            <label className="sw-radio-label">
              <input
                type="radio"
                name={`${idPrefix}-tripType`}
                value={TRIP_TYPES.ONE_WAY}
                checked={state.tripType === TRIP_TYPES.ONE_WAY}
                onChange={() =>
                  dispatch({
                    type: ActionTypes.SET_TRIP_TYPE,
                    payload: TRIP_TYPES.ONE_WAY
                  })
                }
              />
              <span>One-way</span>
            </label>
          </div>
        </fieldset>
      ) : null}

      <div
        className={`sw-route-row${
          showOrigin ? '' : ' sw-route-row--single'
        }`}
      >
        {showOrigin ? (
          <>
            <LocationCombobox
              id={`${idPrefix}-origin`}
              name="origin"
              label="From"
              placeholder="Origin city or airport"
              value={state.origin}
              locations={locations}
              error={state.errors.origin}
              inputRef={registerRef('origin')}
              onQueryChange={text => {
                draftQueriesRef.current.origin = text;
              }}
              onChange={location =>
                dispatch({ type: ActionTypes.SET_ORIGIN, payload: location })
              }
            />
            <div className="sw-swap-cell">
              <button
                type="button"
                className="sw-swap-btn"
                aria-label="Swap origin and destination"
                onClick={handleSwap}
              >
                &#8644;
              </button>
            </div>
          </>
        ) : null}

        <LocationCombobox
          id={`${idPrefix}-destination`}
          name="destination"
          label={state.activeTab === 'stays' ? 'Destination' : 'To'}
          placeholder="Destination city or airport"
          value={state.destination}
          locations={locations}
          error={state.errors.destination}
          inputRef={registerRef('destination')}
          onQueryChange={text => {
            draftQueriesRef.current.destination = text;
          }}
          onChange={location =>
            dispatch({ type: ActionTypes.SET_DESTINATION, payload: location })
          }
        />
      </div>

      <div
        className={`sw-dates-row${
          showReturnDate ? '' : ' sw-dates-row--single'
        }`}
      >
        <div className="sw-field">
          <label htmlFor={departureId} className="sw-label">
            {state.activeTab === 'stays' ? 'Check-in date' : 'Departure date'}
          </label>
          <input
            ref={registerRef('departureDate')}
            id={departureId}
            name="departureDate"
            type="date"
            className={`sw-input${
              state.errors.departureDate ? ' sw-input--invalid' : ''
            }`}
            value={state.departureDate}
            min={minDate || undefined}
            aria-invalid={Boolean(state.errors.departureDate)}
            aria-describedby={
              state.errors.departureDate ? departureErrorId : undefined
            }
            onChange={event =>
              dispatch({
                type: ActionTypes.SET_DEPARTURE_DATE,
                payload: event.target.value
              })
            }
          />
          {state.errors.departureDate ? (
            <p id={departureErrorId} className="sw-field-error" role="alert">
              {state.errors.departureDate}
            </p>
          ) : null}
        </div>

        {showReturnDate ? (
          <div className="sw-field">
            <label htmlFor={returnId} className="sw-label">
              {state.activeTab === 'stays' ? 'Check-out date' : 'Return date'}
            </label>
            <input
              ref={registerRef('returnDate')}
              id={returnId}
              name="returnDate"
              type="date"
              className={`sw-input${
                state.errors.returnDate ? ' sw-input--invalid' : ''
              }`}
              value={state.returnDate}
              min={state.departureDate || minDate || undefined}
              aria-invalid={Boolean(state.errors.returnDate)}
              aria-describedby={
                state.errors.returnDate ? returnErrorId : undefined
              }
              onChange={event =>
                dispatch({
                  type: ActionTypes.SET_RETURN_DATE,
                  payload: event.target.value
                })
              }
            />
            {state.errors.returnDate ? (
              <p id={returnErrorId} className="sw-field-error" role="alert">
                {state.errors.returnDate}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="sw-options-row">
        <TravelerCounter
          adults={state.travelers.adults}
          childrenCount={state.travelers.children}
          error={state.errors.travelers}
          idPrefix={idPrefix}
          onAdjust={(type, delta) =>
            dispatch({
              type: ActionTypes.ADJUST_TRAVELERS,
              payload: { type, delta }
            })
          }
        />

        <div className="sw-field">
          <label htmlFor={promoId} className="sw-label">
            Promo code{' '}
            <span className="sw-label__optional">(optional)</span>
          </label>
          <input
            ref={registerRef('promoCode')}
            id={promoId}
            name="promoCode"
            type="text"
            className={`sw-input${
              state.errors.promoCode ? ' sw-input--invalid' : ''
            }`}
            value={state.promoCode}
            placeholder="e.g. WINTER19"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck="false"
            aria-invalid={Boolean(state.errors.promoCode)}
            aria-describedby={state.errors.promoCode ? promoErrorId : undefined}
            onChange={event =>
              dispatch({
                type: ActionTypes.SET_PROMO_CODE,
                payload: event.target.value
              })
            }
          />
          {state.errors.promoCode ? (
            <p id={promoErrorId} className="sw-field-error" role="alert">
              {state.errors.promoCode}
            </p>
          ) : null}
        </div>
      </div>

      <div className="sw-actions">
        <button type="submit" className="sw-submit-btn">
          {SUBMIT_LABELS[state.activeTab] || 'Search'}
        </button>
      </div>
    </form>
  );
}

TripSearchForm.propTypes = {
  state: PropTypes.shape({
    activeTab: PropTypes.string.isRequired,
    tripType: PropTypes.string.isRequired,
    origin: PropTypes.object,
    destination: PropTypes.object,
    departureDate: PropTypes.string.isRequired,
    returnDate: PropTypes.string.isRequired,
    travelers: PropTypes.shape({
      adults: PropTypes.number.isRequired,
      children: PropTypes.number.isRequired
    }).isRequired,
    promoCode: PropTypes.string.isRequired,
    errors: PropTypes.object.isRequired
  }).isRequired,
  dispatch: PropTypes.func.isRequired,
  locations: PropTypes.array,
  minDate: PropTypes.string,
  idPrefix: PropTypes.string,
  onValidSubmit: PropTypes.func
};
