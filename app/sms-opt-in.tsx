'use client';

// "Text me league reminders": the member's own agreement to texts the app sends itself (Message Your
// Pool → Send texts for me). Carriers require it from the person being texted, in these words: what
// they'll get, how often, that rates may apply, and STOP / HELP. Used in Settings → Mobile number and
// on the add-your-mobile step.
export function SmsOptIn({ checked, onChange, disabled = false }: { checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: disabled ? 'default' : 'pointer', textAlign: 'left' }}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        style={{ width: 20, height: 20, marginTop: 1, flexShrink: 0, accentColor: '#173b63' }}
      />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: '#0f1720' }}>Text me league reminders</span>
        <span style={{ fontSize: 12, color: '#5b6b79', lineHeight: 1.45 }}>
          Golf Majors Pool texts you when your league&apos;s picks open and before they lock (about 2 texts per tournament). Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.{' '}
          <a href="https://golfmajorspool.com/terms.html#texts" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Terms</a>
          {' · '}
          <a href="https://golfmajorspool.com/privacy.html#texts" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Privacy</a>
        </span>
      </span>
    </label>
  );
}
