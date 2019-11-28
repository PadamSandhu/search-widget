import React from 'react';
import SearchWidget from './components/SearchWidget';
import './App.css';

export function App() {
  return (
    <main className="app-shell">
      <header className="app-shell__header">
        <h1 className="app-shell__title">Travel &amp; Route Search</h1>
        <p className="app-shell__subtitle">
          Search flights, hotel stays, and bundled trip packages across global
          hubs.
        </p>
      </header>
      <SearchWidget />
    </main>
  );
}

export default App;
