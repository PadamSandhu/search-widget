import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import App from '../App';
import SearchWidget from '../components/SearchWidget';

const FIXED_REFERENCE_DATE = new Date(2019, 10, 27, 12, 0, 0);

describe('SearchWidget accessibility and user flows', () => {
  test('renders WAI-ARIA tablist and supports ArrowRight, ArrowLeft, Home, and End navigation', () => {
    const { getByRole, getAllByRole } = render(
      <SearchWidget initialValues={{ referenceDate: FIXED_REFERENCE_DATE }} />
    );

    const tablist = getByRole('tablist');
    expect(tablist).toHaveAttribute('aria-label', 'Travel search categories');

    const tabs = getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveTextContent('Flights');
    expect(tabs[1]).toHaveTextContent('Stays');
    expect(tabs[2]).toHaveTextContent('Trip Packages');

    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[0]).toHaveAttribute('aria-controls', 'sw-panel-flights');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(tabs[1]);
    expect(document.getElementById('sw-panel-stays')).not.toHaveAttribute(
      'hidden'
    );
    expect(document.getElementById('sw-panel-flights')).toHaveAttribute(
      'hidden'
    );

    fireEvent.keyDown(tabs[1], { key: 'ArrowRight' });
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(tabs[2]);

    fireEvent.keyDown(tabs[2], { key: 'ArrowRight' });
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(tabs[0]);

    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(tabs[2]);

    fireEvent.keyDown(tabs[2], { key: 'Home' });
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(tabs[0]);

    fireEvent.keyDown(tabs[0], { key: 'End' });
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(tabs[2]);
  });

  test('filters airports in combobox, selects via keyboard and click, and swaps origin with destination', () => {
    const { getByLabelText, getByText } = render(
      <SearchWidget initialValues={{ referenceDate: FIXED_REFERENCE_DATE }} />
    );

    const originInput = getByLabelText('From');
    const destinationInput = getByLabelText('To');

    fireEvent.focus(originInput);
    fireEvent.change(originInput, { target: { value: 'tor' } });
    expect(originInput).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(getByText('Toronto Pearson International, Canada'));
    expect(originInput.value).toBe('Toronto (YYZ)');
    expect(originInput).toHaveAttribute('aria-expanded', 'false');

    fireEvent.focus(destinationInput);
    fireEvent.change(destinationInput, { target: { value: 'van' } });
    fireEvent.keyDown(destinationInput, { key: 'Enter' });
    expect(destinationInput.value).toBe('Vancouver (YVR)');

    const swapButton = getByLabelText('Swap origin and destination');
    fireEvent.click(swapButton);

    expect(originInput.value).toBe('Vancouver (YVR)');
    expect(destinationInput.value).toBe('Toronto (YYZ)');
  });

  test('rejects same-city routes with aria-invalid and aria-describedby error binding', () => {
    const handleSearch = jest.fn();
    const { getByLabelText, getByRole } = render(
      <SearchWidget
        initialValues={{ referenceDate: FIXED_REFERENCE_DATE }}
        onSearch={handleSearch}
      />
    );

    const originInput = getByLabelText('From');
    const destinationInput = getByLabelText('To');

    fireEvent.change(originInput, { target: { value: 'YYZ' } });
    fireEvent.blur(originInput);
    fireEvent.change(destinationInput, { target: { value: 'Toronto' } });
    fireEvent.blur(destinationInput);

    fireEvent.click(getByRole('button', { name: 'Search Flights' }));

    expect(handleSearch).not.toHaveBeenCalled();
    expect(destinationInput).toHaveAttribute('aria-invalid', 'true');
    const describedById = destinationInput.getAttribute('aria-describedby');
    expect(describedById).toBe('sw-destination-error');
    expect(document.getElementById(describedById)).toHaveTextContent(
      'Origin and destination must be different cities.'
    );
    expect(document.activeElement).toBe(destinationInput);
  });

  test('validates round-trip return dates and permits one-way flight submission without return date', () => {
    const handleSearch = jest.fn();
    const { getByLabelText, queryByLabelText, getByRole } = render(
      <SearchWidget
        initialValues={{
          referenceDate: FIXED_REFERENCE_DATE,
          departureDate: '2019-12-12',
          returnDate: '2019-12-08'
        }}
        onSearch={handleSearch}
      />
    );

    fireEvent.change(getByLabelText('From'), { target: { value: 'YYZ' } });
    fireEvent.blur(getByLabelText('From'));
    fireEvent.change(getByLabelText('To'), { target: { value: 'YUL' } });
    fireEvent.blur(getByLabelText('To'));

    fireEvent.click(getByRole('button', { name: 'Search Flights' }));

    expect(handleSearch).not.toHaveBeenCalled();
    const returnInput = getByLabelText('Return date');
    expect(returnInput).toHaveAttribute('aria-invalid', 'true');
    const errorId = returnInput.getAttribute('aria-describedby');
    expect(document.getElementById(errorId)).toHaveTextContent(
      'Return date must be on or after the departure date.'
    );

    fireEvent.click(getByLabelText('One-way'));
    expect(queryByLabelText('Return date')).toBeNull();

    fireEvent.click(getByRole('button', { name: 'Search Flights' }));

    expect(handleSearch).toHaveBeenCalledTimes(1);
    expect(handleSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'flights',
        tripType: 'oneWay',
        departureDate: '2019-12-12',
        returnDate: null
      })
    );
  });

  test('enforces traveler counter buttons between 1 and 9 total travelers', () => {
    const { getByLabelText, getByTestId } = render(
      <SearchWidget initialValues={{ referenceDate: FIXED_REFERENCE_DATE }} />
    );

    const decreaseAdults = getByLabelText('Decrease adults');
    const increaseAdults = getByLabelText('Increase adults');
    const decreaseChildren = getByLabelText('Decrease children');
    const increaseChildren = getByLabelText('Increase children');

    expect(decreaseAdults).toBeDisabled();
    expect(decreaseChildren).toBeDisabled();

    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(increaseAdults);
    }
    expect(getByTestId('adults-count')).toHaveTextContent('6');

    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(increaseChildren);
    }
    expect(getByTestId('children-count')).toHaveTextContent('3');

    expect(increaseAdults).toBeDisabled();
    expect(increaseChildren).toBeDisabled();
  });

  test('emits structured payloads across Flights, Stays, and Trip Packages tabs', () => {
    const handleSearch = jest.fn();
    const { getByLabelText, getByRole, getByTestId } = render(
      <SearchWidget
        initialValues={{
          referenceDate: FIXED_REFERENCE_DATE,
          departureDate: '2019-12-10',
          returnDate: '2019-12-16'
        }}
        onSearch={handleSearch}
      />
    );

    fireEvent.change(getByLabelText('From'), { target: { value: 'YYZ' } });
    fireEvent.blur(getByLabelText('From'));
    fireEvent.change(getByLabelText('To'), { target: { value: 'YVR' } });
    fireEvent.blur(getByLabelText('To'));
    fireEvent.click(getByLabelText('Increase adults'));
    fireEvent.click(getByLabelText('Increase children'));
    fireEvent.change(getByLabelText(/Promo code/), {
      target: { value: 'winter19' }
    });

    fireEvent.click(getByRole('button', { name: 'Search Flights' }));

    expect(handleSearch).toHaveBeenCalledTimes(1);
    expect(handleSearch).toHaveBeenLastCalledWith({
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
      returnDate: '2019-12-16',
      travelers: {
        adults: 2,
        children: 1,
        total: 3
      },
      promoCode: 'WINTER19'
    });
    expect(getByTestId('search-submission-summary')).toHaveTextContent(
      'Flights: Toronto (YYZ) to Vancouver (YVR) · 2019-12-10 to 2019-12-16 · 3 travelers · Promo WINTER19'
    );

    fireEvent.click(getByRole('tab', { name: 'Stays' }));
    fireEvent.click(getByRole('button', { name: 'Search Stays' }));

    expect(handleSearch).toHaveBeenCalledTimes(2);
    expect(handleSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({
        category: 'stays',
        origin: null,
        destination: expect.objectContaining({ code: 'YVR' }),
        departureDate: '2019-12-10',
        returnDate: '2019-12-16'
      })
    );

    fireEvent.click(getByRole('tab', { name: 'Trip Packages' }));
    fireEvent.click(getByRole('button', { name: 'Search Packages' }));

    expect(handleSearch).toHaveBeenCalledTimes(3);
    expect(handleSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({
        category: 'packages',
        origin: expect.objectContaining({ code: 'YYZ' }),
        destination: expect.objectContaining({ code: 'YVR' })
      })
    );
  });

  test('navigates combobox options with ArrowDown, ArrowUp, and Escape and resolves unblurred code input on submit', () => {
    const handleSearch = jest.fn();
    const { getByLabelText, getByRole } = render(
      <SearchWidget
        initialValues={{
          referenceDate: FIXED_REFERENCE_DATE,
          departureDate: '2019-12-10',
          returnDate: '2019-12-14'
        }}
        onSearch={handleSearch}
      />
    );

    const originInput = getByLabelText('From');
    fireEvent.focus(originInput);
    fireEvent.change(originInput, { target: { value: 'ca' } });
    fireEvent.keyDown(originInput, { key: 'ArrowDown' });
    expect(originInput.getAttribute('aria-activedescendant')).toBeTruthy();

    fireEvent.keyDown(originInput, { key: 'ArrowUp' });
    fireEvent.keyDown(originInput, { key: 'Enter' });
    expect(originInput.value).toBe('Calgary (YYC)');

    fireEvent.keyDown(originInput, { key: 'ArrowDown' });
    expect(originInput).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(originInput, { key: 'Escape' });
    expect(originInput).toHaveAttribute('aria-expanded', 'false');
    expect(originInput.value).toBe('Calgary (YYC)');

    const destinationInput = getByLabelText('To');
    fireEvent.change(destinationInput, { target: { value: 'LHR' } });
    fireEvent.click(getByRole('button', { name: 'Search Flights' }));

    expect(handleSearch).toHaveBeenCalledTimes(1);
    expect(handleSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: expect.objectContaining({ code: 'YYC' }),
        destination: expect.objectContaining({ code: 'LHR' })
      })
    );
  });

  test('renders host App shell and supports isolated idPrefix across multiple embedded widgets', () => {
    const { getByRole, unmount } = render(<App />);
    expect(
      getByRole('heading', { level: 1, name: 'Travel & Route Search' })
    ).toBeInTheDocument();
    unmount();

    const { container } = render(
      <div>
        <SearchWidget
          idPrefix="hero"
          initialValues={{ referenceDate: FIXED_REFERENCE_DATE }}
        />
        <SearchWidget
          idPrefix="footer"
          initialValues={{ referenceDate: FIXED_REFERENCE_DATE }}
        />
      </div>
    );

    const allWithIds = Array.from(container.querySelectorAll('[id]')).map(
      el => el.id
    );
    expect(new Set(allWithIds).size).toBe(allWithIds.length);
  });
});
