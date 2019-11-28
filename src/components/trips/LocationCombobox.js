import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  DEFAULT_LOCATIONS,
  filterLocations,
  formatLocationLabel,
  resolveLocationInput
} from '../../data/locations';

export function LocationCombobox({
  id,
  name,
  label,
  placeholder,
  value,
  locations = DEFAULT_LOCATIONS,
  error,
  inputRef,
  onChange,
  onQueryChange
}) {
  const formattedValue = formatLocationLabel(value);
  const [inputValue, setInputValue] = useState(formattedValue);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const isEditingRef = useRef(false);

  useEffect(() => {
    if (formattedValue) {
      isEditingRef.current = false;
      setInputValue(formattedValue);
    } else if (!isEditingRef.current) {
      setInputValue('');
    }
  }, [formattedValue]);

  const activeQuery =
    !isEditingRef.current && value && inputValue === formattedValue
      ? ''
      : inputValue;
  const results = filterLocations(activeQuery, locations, 8);

  const listboxId = `${id}-listbox`;
  const errorId = `${id}-error`;

  const commitSelection = location => {
    const nextLabel = formatLocationLabel(location);
    isEditingRef.current = false;
    setInputValue(nextLabel);
    setIsOpen(false);
    setHighlightedIndex(-1);
    if (onQueryChange) {
      onQueryChange('');
    }
    onChange(location);
  };

  const handleInputChange = event => {
    const nextText = event.target.value;
    isEditingRef.current = true;
    setInputValue(nextText);
    setIsOpen(true);
    setHighlightedIndex(0);
    if (onQueryChange) {
      onQueryChange(nextText);
    }
    if (value !== null) {
      onChange(null);
    }
  };

  const handleFocus = () => {
    setIsOpen(true);
  };

  const handleBlur = () => {
    setIsOpen(false);
    setHighlightedIndex(-1);

    if (!value && inputValue.trim()) {
      const resolved = resolveLocationInput(inputValue, locations);
      if (resolved) {
        commitSelection(resolved);
        return;
      }
    } else if (!inputValue.trim()) {
      isEditingRef.current = false;
    }
  };

  const handleKeyDown = event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(results.length > 0 ? 0 : -1);
        return;
      }
      if (results.length > 0) {
        setHighlightedIndex(prev => (prev + 1) % results.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(results.length > 0 ? results.length - 1 : -1);
        return;
      }
      if (results.length > 0) {
        setHighlightedIndex(prev =>
          prev <= 0 ? results.length - 1 : prev - 1
        );
      }
    } else if (event.key === 'Enter') {
      if (isOpen && highlightedIndex >= 0 && results[highlightedIndex]) {
        event.preventDefault();
        commitSelection(results[highlightedIndex]);
      }
    } else if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        if (value) {
          isEditingRef.current = false;
          setInputValue(formattedValue);
        }
      }
    }
  };

  const activeOption =
    isOpen && highlightedIndex >= 0 ? results[highlightedIndex] : null;
  const activeDescendantId = activeOption
    ? `${id}-option-${activeOption.code}`
    : undefined;

  return (
    <div className="sw-field sw-combobox">
      <label htmlFor={id} className="sw-label">
        {label}
      </label>
      <div className="sw-combobox__control">
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          role="combobox"
          className={`sw-input${error ? ' sw-input--invalid' : ''}`}
          value={inputValue}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck="false"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendantId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="sw-combobox__listbox"
          hidden={!isOpen}
        >
          {isOpen && results.length > 0
            ? results.map((item, index) => {
                const isActive = index === highlightedIndex;
                return (
                  <li
                    key={item.code}
                    id={`${id}-option-${item.code}`}
                    role="option"
                    aria-selected={isActive}
                    className={`sw-combobox__option${
                      isActive ? ' sw-combobox__option--active' : ''
                    }`}
                    onMouseDown={e => e.preventDefault()}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => commitSelection(item)}
                  >
                    <span className="sw-combobox__primary">
                      <span className="sw-combobox__city">{item.city}</span>
                      <span className="sw-combobox__code">{item.code}</span>
                    </span>
                    <span className="sw-combobox__secondary">
                      {item.name}
                      {item.country ? `, ${item.country}` : ''}
                    </span>
                  </li>
                );
              })
            : null}
          {isOpen && results.length === 0 ? (
            <li
              role="option"
              aria-selected={false}
              aria-disabled="true"
              className="sw-combobox__empty"
            >
              No matching airports or cities found
            </li>
          ) : null}
        </ul>
      </div>
      {error ? (
        <p id={errorId} className="sw-field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

LocationCombobox.propTypes = {
  id: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  value: PropTypes.shape({
    code: PropTypes.string.isRequired,
    city: PropTypes.string.isRequired,
    name: PropTypes.string,
    country: PropTypes.string
  }),
  locations: PropTypes.arrayOf(
    PropTypes.shape({
      code: PropTypes.string.isRequired,
      city: PropTypes.string.isRequired,
      name: PropTypes.string,
      country: PropTypes.string
    })
  ),
  error: PropTypes.string,
  inputRef: PropTypes.func,
  onChange: PropTypes.func.isRequired,
  onQueryChange: PropTypes.func
};
