import { PGA_CLUB_PROFESSIONALS } from './pool-data';
import { canonicalNameKey } from './lib/name-match';

// PGA Championship club professionals: the hand-kept list plus the flags from /api/player-tags
// (uploads, and each year's field checked automatically by app/lib/club-pro-detect.ts).
export function isClubPro(name: string, clubProKeys: Set<string>): boolean {
  return PGA_CLUB_PROFESSIONALS.has(name) || clubProKeys.has(canonicalNameKey(name));
}

// Every league but the founder league marks a club pro with a small pill in the PGA header gold,
// holding the PGA tab lettering in white (no PGA of America seal). `h`: the lettering height.
export function PgaProPill({ h = 8 }: { h?: number }) {
  return (
    <span
      aria-label="PGA club professional"
      title="PGA club professional"
      style={{ display: 'inline-flex', alignItems: 'center', verticalAlign: 'middle', background: '#B09963', borderRadius: 3, padding: `${Math.round(h * 0.3)}px ${Math.round(h * 0.42)}px`, marginLeft: Math.round(h * 0.5), flexShrink: 0, lineHeight: 0 }}
    >
      <img src="/tab-names/pga.png" alt="PGA" style={{ display: 'block', height: h, width: 'auto', filter: 'brightness(0) invert(1)' }} />
    </span>
  );
}
