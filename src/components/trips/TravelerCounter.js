import React from 'react';
import PropTypes from 'prop-types';
import { TRAVELER_LIMITS } from '../../store';

export function TravelerCounter({
  adults,
  childrenCount,
  error,
  idPrefix = 'sw',
  onAdjust
}) {
  const total = adults + childrenCount;
  const atMaxCapacity = total >= TRAVELER_LIMITS.MAX_TOTAL;
  const hintId = `${idPrefix}-travelers-hint`;
  const errorId = `${idPrefix}-travelers-error`;

  return (
    <fieldset
      className="sw-field sw-travelers"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
    >
      <legend className="sw-label">Travelers</legend>
      <div className="sw-travelers__groups">
        <div className="sw-travelers__item">
          <div className="sw-travelers__meta">
            <span className="sw-travelers__title">Adults</span>
            <span className="sw-travelers__caption">Ages 12+</span>
          </div>
          <div className="sw-travelers__stepper">
            <button
              type="button"
              className="sw-stepper-btn"
              aria-label="Decrease adults"
              disabled={adults <= TRAVELER_LIMITS.MIN_ADULTS}
              onClick={() => onAdjust('adults', -1)}
            >
              &minus;
            </button>
            <span
              className="sw-travelers__count"
              data-testid="adults-count"
              aria-live="polite"
            >
              {adults}
            </span>
            <button
              type="button"
              className="sw-stepper-btn"
              aria-label="Increase adults"
              disabled={atMaxCapacity}
              onClick={() => onAdjust('adults', 1)}
            >
              +
            </button>
          </div>
        </div>

        <div className="sw-travelers__item">
          <div className="sw-travelers__meta">
            <span className="sw-travelers__title">Children</span>
            <span className="sw-travelers__caption">Ages 2-11</span>
          </div>
          <div className="sw-travelers__stepper">
            <button
              type="button"
              className="sw-stepper-btn"
              aria-label="Decrease children"
              disabled={childrenCount <= TRAVELER_LIMITS.MIN_CHILDREN}
              onClick={() => onAdjust('children', -1)}
            >
              &minus;
            </button>
            <span
              className="sw-travelers__count"
              data-testid="children-count"
              aria-live="polite"
            >
              {childrenCount}
            </span>
            <button
              type="button"
              className="sw-stepper-btn"
              aria-label="Increase children"
              disabled={atMaxCapacity}
              onClick={() => onAdjust('children', 1)}
            >
              +
            </button>
          </div>
        </div>
      </div>
      <span id={hintId} className="sw-field-hint">
        {total} {total === 1 ? 'traveler' : 'travelers'} selected (1 to 9)
      </span>
      {error ? (
        <p id={errorId} className="sw-field-error" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

TravelerCounter.propTypes = {
  adults: PropTypes.number.isRequired,
  childrenCount: PropTypes.number.isRequired,
  error: PropTypes.string,
  idPrefix: PropTypes.string,
  onAdjust: PropTypes.func.isRequired
};
