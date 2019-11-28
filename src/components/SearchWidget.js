import React, { useReducer } from 'react';
import PropTypes from 'prop-types';
import { DEFAULT_LOCATIONS, formatLocationLabel } from '../data/locations';
import { ActionTypes, TABS, createInitialState, widgetReducer } from '../store';
import { TabPanel, Tabs } from './tabs';
import { TripSearchForm } from './trips';
import './SearchWidget.css';

const CATEGORY_LABELS = {
  flights: 'Flights',
  stays: 'Stays',
  packages: 'Trip Packages'
};

function formatSubmissionSummary(submission) {
  if (!submission) {
    return '';
  }

  const categoryLabel =
    CATEGORY_LABELS[submission.category] || submission.category;
  const routeText = submission.origin
    ? `${formatLocationLabel(submission.origin)} to ${formatLocationLabel(
        submission.destination
      )}`
    : formatLocationLabel(submission.destination);
  const dateText = submission.returnDate
    ? `${submission.departureDate} to ${submission.returnDate}`
    : `${submission.departureDate} (one-way)`;
  const travelerCount = submission.travelers.total;
  const travelerText = `${travelerCount} ${
    travelerCount === 1 ? 'traveler' : 'travelers'
  }`;
  const promoText = submission.promoCode
    ? ` · Promo ${submission.promoCode}`
    : '';

  return `${categoryLabel}: ${routeText} · ${dateText} · ${travelerText}${promoText}`;
}

export function SearchWidget({
  initialValues,
  locations = DEFAULT_LOCATIONS,
  minDate,
  idPrefix = 'sw',
  onSearch
}) {
  const [state, dispatch] = useReducer(
    widgetReducer,
    initialValues,
    createInitialState
  );

  const handleSelectTab = tabId => {
    dispatch({ type: ActionTypes.SET_ACTIVE_TAB, payload: tabId });
  };

  return (
    <section className="sw-widget" aria-label="Travel search">
      <Tabs
        tabs={TABS}
        activeTab={state.activeTab}
        onSelectTab={handleSelectTab}
        idPrefix={idPrefix}
      />

      {TABS.map(tab => (
        <TabPanel
          key={tab.id}
          tabId={tab.id}
          activeTab={state.activeTab}
          idPrefix={idPrefix}
        >
          <p className="sw-widget__subheading">{tab.heading}</p>
          <TripSearchForm
            state={state}
            dispatch={dispatch}
            locations={locations}
            minDate={minDate}
            idPrefix={idPrefix}
            onValidSubmit={onSearch}
          />
        </TabPanel>
      ))}

      {state.lastSubmittedSearch ? (
        <div
          className="sw-submission-banner"
          role="status"
          aria-live="polite"
          data-testid="search-submission-summary"
        >
          <span className="sw-submission-banner__badge">Ready</span>
          <span className="sw-submission-banner__text">
            {formatSubmissionSummary(state.lastSubmittedSearch)}
          </span>
        </div>
      ) : null}
    </section>
  );
}

SearchWidget.propTypes = {
  initialValues: PropTypes.object,
  locations: PropTypes.array,
  minDate: PropTypes.string,
  idPrefix: PropTypes.string,
  onSearch: PropTypes.func
};

export default SearchWidget;
