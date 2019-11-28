# Travel Search Widget

A set of 3 tabs (Flights, Stays, Packages) to search for and book travel, built using React 16.12. All state is managed using `useReducer`; no other libraries are used. Tabs are keyboard navigable, following the WAI-ARIA roving `tabIndex` pattern, with support for `ArrowLeft`, `ArrowRight`, `Home` and `End` keys. All ARIA attributes will optionally take an `idPrefix`, allowing more than one set of components on a page.

```text
╭─────────────────────────────────────────────────────────────────────────╮
│ SearchWidget (idPrefix="sw")                                            │
╰──┬──────────────────────────────────────────────────────────────────────╯
   │
   ├──╭───────────────────────────────────────────────────────────────────╮
   │  │ Tabs (ARIA tablist, roving tabIndex: ArrowLeft/Right, Home/End)   │
   │  │  [ Flights ]   [ Stays ]   [ Packages ]  ──▶  SET_ACTIVE_TAB      │
   │  ╰───────────────────────────────────────────────────────────────────╯
   │
   ├──╭───────────────────────────────────────────────────────────────────╮
   │  │ TabPanel + TripSearchForm                                         │
   │  │  ├── LocationCombobox (ARIA listbox filter, SWAP_LOCATIONS)       │
   │  │  ├── Date Inputs (dateUtils.js mid-day local base dates)          │
   │  │  └── TravelerCounter (bounds: 1..9 total travelers)               │
   │  ╰──┬────────────────────────────────────────────────────────────────╯
   │     │ dispatch(ActionTypes.*)
   │     ▼
   └──╭───────────────────────────────────────────────────────────────────╮
      │ useReducer(widgetReducer) -- src/store/widgetStore.js             │
      │  └── validateSearchState() -> errors{} OR lastSubmittedSearch     │
      ╰───────────────────────────────────────────────────────────────────╯
```

## Date handling & local dev

Check in and return times default to midday, to avoid issues with DST changing the date out by 1 day. The number of passengers can be set to any value from 1 to 9.

Tests can be run using Jest, or the components viewed locally via `webpack-dev-server`:

```bash
npm install
npm test
npm start
```
