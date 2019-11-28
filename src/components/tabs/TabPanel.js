import React from 'react';
import PropTypes from 'prop-types';
import { getPanelId, getTabId } from './Tabs';

export function TabPanel({ tabId, activeTab, idPrefix = 'sw', children }) {
  const isSelected = tabId === activeTab;

  return (
    <div
      id={getPanelId(idPrefix, tabId)}
      role="tabpanel"
      aria-labelledby={getTabId(idPrefix, tabId)}
      hidden={!isSelected}
      className="sw-tabpanel"
    >
      {isSelected ? <div className="sw-tabpanel__inner">{children}</div> : null}
    </div>
  );
}

TabPanel.propTypes = {
  tabId: PropTypes.string.isRequired,
  activeTab: PropTypes.string.isRequired,
  idPrefix: PropTypes.string,
  children: PropTypes.node
};
