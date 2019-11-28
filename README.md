# Travel Search Widget

React 16.12 component allowing selection of Flights, Stays, or Packages, and entry of trip details. Uses roving tabindex and ARIA attributes to allow keyboard navigation between the 3 tabs and associated controls, mid-day base date calculations, and traveler count bounds. An id prefix may be supplied to avoid clashes of ARIA attributes if more than one instance of the component is used on a page.

## Quick Start

```bash
npm install
npm test
npm run build
npm start
```

## Scripts

| Script | Command |
| --- | --- |
| `npm start` | `webpack-dev-server --mode development --open` |
| `npm run build` | `webpack --mode production` |
| `npm test` | `jest` |
| `npm run test:watch` | `jest --watch` |

## License

MIT
