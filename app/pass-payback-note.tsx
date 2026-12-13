'use client';

import type { CSSProperties as ReactCSS } from 'react';
import { RotateCcw } from 'lucide-react';
import { TournamentNameFit } from './tournament-wordmark';
import type { PassPayback, TournamentId } from './lib/pool-store-shared';
import { formatMoney } from './lib/venmo';
import { FitLine } from './fit-title';

// Tells the commissioner, in plain words, that the season pass they paid for comes back to them
// out of the tournament pots: how much, from which tournaments (only the ones the league plays),
// and that payouts already account for it. Shown on Entry Fees and Payouts.
export function PassPaybackNote({
  payback,
  leagueName,
  tournaments,
  current,
  compact = false,
  onDetails,
}: {
  payback: PassPayback | null | undefined;
  leagueName: string;
  tournaments: { id: TournamentId; label: string }[];
  // The tournament the modal is about, highlighted in the list.
  current?: TournamentId;
  // One line (the Payouts pop-up, which must fit on one screen; the pot line there shows this
  // tournament's share being taken out).
  compact?: boolean;
  // With `compact`: shows a "Details" button that opens PassPaybackDetails.
  onDetails?: () => void;
}) {
  if (!payback) return null;
  const played = tournaments.filter((t) => payback.shares[t.id] !== undefined);
  const notPlayed = tournaments.filter((t) => payback.shares[t.id] === undefined);
  if (!played.length) return null;
  const total = played.reduce((sum, t) => sum + (payback.shares[t.id] ?? 0), 0);
  const roundedUp = total > payback.paid + 0.001;
  const amounts = played.map((t) => payback.shares[t.id] ?? 0);
  const even = amounts.every((a) => a === amounts[0]);

  if (compact) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#eef6ff', border: '1px solid #c9dcf2', borderRadius: 12, padding: '9px 12px', color: '#173b63' }}>
        <RotateCcw size={15} strokeWidth={2.6} style={{ flex: '0 0 auto' }} aria-hidden="true" />
        <FitLine size={13.5} min={7} style={{ fontWeight: 600, flex: '1 1 0', width: 'auto' }}>
          <b>{formatMoney(payback.paid)}</b> season pass is paid back: <b>{even ? formatMoney(amounts[0]) : formatMoney((current && payback.shares[current]) || 0)}</b> {even ? 'from each pot' : 'from this pot'}
          {onDetails ? (
            <button type="button" onClick={onDetails} style={{ marginLeft: '0.5em', background: 'none', border: 'none', padding: 0, color: '#2f5f96', fontWeight: 600, fontSize: '0.82em', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit' }}>
              Details
            </button>
          ) : null}
        </FitLine>
      </div>
    );
  }

  return (
    <div style={{ background: '#eef6ff', border: '1px solid #c9dcf2', borderRadius: 14, padding: '12px 14px', display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, fontWeight: 800, color: '#173b63' }}>
        <RotateCcw size={16} strokeWidth={2.6} />
        Your season pass is paid back to you
      </div>
      <div style={{ fontSize: 13.5, color: '#2c3e50', lineHeight: 1.5 }}>
        You paid <b>{formatMoney(payback.paid)}</b> for {leagueName}&apos;s {payback.season} season pass. Before winners are paid, it comes out of the pots
        {' '}{even ? <>evenly: <b>{formatMoney(amounts[0])}</b> from each of the <b>{played.length}</b></> : <>of the <b>{played.length}</b></>}{' '}
        {played.length === 1 ? 'tournament' : 'tournaments'} your league plays{roundedUp ? <> ({formatMoney(total)} in all, rounded up to whole dollars)</> : null}.
        Every payout amount already takes it out, so there&apos;s nothing to do.
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {played.map((t) => (
          <span
            key={t.id}
            style={{
              fontSize: 12.5,
              fontWeight: 800,
              borderRadius: 999,
              padding: '4px 10px',
              background: t.id === current ? '#173b63' : '#fff',
              color: t.id === current ? '#fff' : '#173b63',
              border: '1px solid #c9dcf2',
              whiteSpace: 'nowrap',
            }}
          >
            {t.label} {formatMoney(payback.shares[t.id] ?? 0)}
          </span>
        ))}
      </div>
      <div style={{ fontSize: 12, color: '#5b6b79', lineHeight: 1.45 }}>
        {notPlayed.length ? <>Nothing comes out of {notPlayed.map((t) => t.label).join(', ')}, since your league isn&apos;t playing {notPlayed.length === 1 ? 'it' : 'them'}. </> : null}
        If a pot is too small to cover its share, the rest comes out of the next tournament.
      </div>
    </div>
  );
}

// Name sizes for the Season Pass rows: each lettering has a different shape (THE PLAYERS is long and
// thin, PGA short and heavy, THE/OPEN stacked), so each is tuned to read at about the same size.
const DETAIL_NAME_W = 140;
const DETAIL_NAME: Partial<Record<TournamentId, number>> = { players: 1, masters: 0.72, pga: 0.74, 'us-open': 0.68, open: 1.02 };

// The full story behind the one-line note in Payouts: what the pass cost, that it comes out of the
// pots automatically before winners are paid, and exactly how much from each tournament this
// league plays (names in their tab lettering).
export function PassPaybackDetails({
  payback,
  leagueName,
  tournaments,
  current,
}: {
  payback: PassPayback;
  leagueName: string;
  tournaments: { id: TournamentId; label: string }[];
  current?: TournamentId;
}) {
  const played = tournaments.filter((t) => payback.shares[t.id] !== undefined);
  const total = played.reduce((sum, t) => sum + (payback.shares[t.id] ?? 0), 0);
  const roundedUp = total > payback.paid + 0.001;
  const amounts = played.map((t) => payback.shares[t.id] ?? 0);
  const even = amounts.length > 0 && amounts.every((a) => a === amounts[0]);
  const line: ReactCSS = { fontSize: 12.5, color: '#5b6b79', lineHeight: 1.4 };
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ fontSize: 13.5, color: '#2c3e50', lineHeight: 1.45 }}>
        You paid <b>{formatMoney(payback.paid)}</b> for {leagueName}&apos;s {payback.season} season pass. It comes back to you
        automatically from {even ? <>each pot your league plays</> : <>the pots your league plays</>}, before winners are paid{roundedUp ? <> (rounded up to whole dollars)</> : null}:
      </div>
      <div style={{ border: '1px solid #e2e9ef', borderRadius: 12, overflow: 'hidden' }}>
        {tournaments.map((t, i) => {
          const share = payback.shares[t.id];
          // Not played this season: say why instead of an amount.
          const out = share === undefined ? (payback.excluded?.[t.id] === 'missed' ? 'Missed' : 'Skipped') : null;
          return (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, height: 42, padding: '0 12px', boxSizing: 'border-box', background: t.id === current ? '#dbeafe' : '#fff', boxShadow: t.id === current ? 'inset 4px 0 0 #2f5f96' : undefined, borderTop: i ? '1px solid #eef2f6' : 'none' }}>
              {/* Every name fitted to about the same visual size (DETAIL_NAME tunes each lettering). */}
              <TournamentNameFit id={t.id} width={DETAIL_NAME_W} height={30} scale={DETAIL_NAME[t.id] ?? 1} label={t.label} style={{ justifyContent: 'flex-start', opacity: out ? 0.45 : 1 }} />
              {out ? (
                <span style={{ fontSize: 13, fontWeight: 800, color: '#7a8794', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{out}</span>
              ) : (
                <span style={{ fontSize: 15, fontWeight: 900, color: '#173b63', whiteSpace: 'nowrap' }}>− {formatMoney(share ?? 0)}</span>
              )}
            </div>
          );
        })}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 12px', background: '#f7f9fb', borderTop: '1px solid #e2e9ef', fontSize: 13.5, fontWeight: 800, color: '#3d4b58' }}>
          <span>Back to you in all</span><span>{formatMoney(total)}</span>
        </div>
      </div>
      <div style={line}>Payouts already take it out; nothing to do. If a pot is too small, the rest comes out of the next tournament.</div>
    </div>
  );
}
