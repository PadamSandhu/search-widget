import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import './tabs.css';

export function getTabId(idPrefix, tabId) {
  return `${idPrefix}-tab-${tabId}`;
}

export function getPanelId(idPrefix, tabId) {
  return `${idPrefix}-panel-${tabId}`;
}

export function Tabs({
  tabs,
  activeTab,
  onSelectTab,
  idPrefix = 'sw',
  ariaLabel = 'Travel search categories'
}) {
  const tabRefs = useRef({});

  const activateAndFocus = nextTabId => {
    onSelectTab(nextTabId);
    const targetNode = tabRefs.current[nextTabId];
    if (targetNode && typeof targetNode.focus === 'function') {
      targetNode.focus();
    }
  };

  const handleKeyDown = (event, currentIndex) => {
    const count = tabs.length;
    if (count === 0) {
      return;
    }

    let nextIndex = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      activateAndFocus(tabs[nextIndex].id);
    }
  };

  return (
    <div className="sw-tablist" role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab, index) => {
        const isSelected = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            ref={node => {
              tabRefs.current[tab.id] = node;
            }}
            id={getTabId(idPrefix, tab.id)}
            type="button"
            role="tab"
            className="sw-tab"
            aria-selected={isSelected}
            aria-controls={getPanelId(idPrefix, tab.id)}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelectTab(tab.id)}
            onKeyDown={event => handleKeyDown(event, index)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

Tabs.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired
    })
  ).isRequired,
  activeTab: PropTypes.string.isRequired,
  onSelectTab: PropTypes.func.isRequired,
  idPrefix: PropTypes.string,
  ariaLabel: PropTypes.string
};
