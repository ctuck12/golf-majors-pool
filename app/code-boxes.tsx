'use client';

import { useRef, useState } from 'react';

// Six boxes for an emailed code, one digit each (the same look as the sign-up "Check your email"
// step). A single hidden input underneath takes the typing, paste and iOS code autofill.
export function CodeBoxes({ value, onChange, error = false, disabled = false, autoFocus = true, size = 'normal', id = 'code-boxes' }: {
  value: string;
  onChange: (code: string) => void;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  size?: 'normal' | 'compact';
  id?: string;
}) {
  const LENGTH = 6;
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = Math.min(value.length, LENGTH - 1);
  const h = size === 'compact' ? 50 : 58;
  return (
    <label htmlFor={id} style={{ position: 'relative', display: 'block', width: '100%', cursor: 'text' }}>
      <style>{'@keyframes gmpCaret{0%,49%{opacity:1}50%,100%{opacity:0}}'}</style>
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>6-digit code</span>
      <input
        id={id}
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={LENGTH}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-label="Code"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, fontSize: 16, border: 'none', padding: 0, zIndex: 1, caretColor: 'transparent' }}
      />
      <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${LENGTH}, minmax(0, 1fr))`, gap: size === 'compact' ? 6 : 8 }}>
        {Array.from({ length: LENGTH }, (_, i) => {
          const digit = value[i] ?? '';
          const isActive = focused && i === active && !disabled;
          const borderColor = error ? '#d64545' : isActive ? '#2f5f96' : digit ? '#173b63' : '#d7e0e8';
          return (
            <div
              key={i}
              style={{
                height: h,
                borderRadius: size === 'compact' ? 12 : 14,
                border: `2px solid ${borderColor}`,
                background: digit ? '#f4f8fc' : '#ffffff',
                boxShadow: isActive ? '0 0 0 4px rgba(47,95,150,0.15)' : 'none',
                display: 'grid',
                placeItems: 'center',
                fontSize: size === 'compact' ? 22 : 26,
                fontWeight: 800,
                color: '#0f1720',
                fontVariantNumeric: 'tabular-nums',
                transition: 'border-color 0.15s, box-shadow 0.15s',
              }}
            >
              {digit || (isActive && value.length < LENGTH ? <span style={{ width: 2, height: size === 'compact' ? 22 : 26, background: '#2f5f96', animation: 'gmpCaret 1s step-end infinite' }} /> : null)}
            </div>
          );
        })}
      </div>
    </label>
  );
}
