import React, { useState } from 'react';

export default function ThemeToggle({ darkMode, onToggle }) {
  const [hasAnimated, setHasAnimated] = useState(false);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={darkMode}
      aria-label="Dark mode"
      className={`theme-toggle ${hasAnimated ? 'animated' : ''}`}
      onClick={() => {
        setHasAnimated(true);
        onToggle();
      }}
    >
      <svg className="theme-icon sun-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5" />
      </svg>
      <svg className="theme-icon moon-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.9 13.3A9 9 0 0 1 10.7 3.1A9 9 0 1 0 20.9 13.3Z" />
      </svg>
      <span className="toggle-thumb" aria-hidden="true" />
    </button>
  );
}
