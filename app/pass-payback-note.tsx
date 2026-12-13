'use client';

import type { CSSProperties as ReactCSS } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { TournamentNameText } from './tournament-wordmark';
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#eef6ff', border: '1px solid #c9dcf2', borderRadius: 12, padding: '7px 8px 7px 12px', color: '#173b63' }}>
        <FitLine size={13.5} min={8} style={{ fontWeight: 600, flex: '1 1 0', width: 'auto' }}>
          Season pass <b>{formatMoney(payback.paid)}</b>: <b>{even ? formatMoney(amounts[0]) : formatMoney((current && payback.shares[current]) || 0)}</b> {even ? 'per pot' : 'from this pot'}
        </FitLine>
        {onDetails ? (
          <button type="button" onClick={onDetails} style={{ flex: '0 0 auto', display: 'inline-flex', alignItems: 'center', gap: 2, background: '#fff', border: '1px solid #9fbbe0', borderRadius: 999, padding: '3px 6px 3px 9px', color: '#2f5f96', fontWeight: 800, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
            Details <ChevronRight size={13} aria-hidden="true" />
          </button>
        ) : null}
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
  const notPlayed = tournaments.filter((t) => payback.shares[t.id] === undefined);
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
        {played.map((t, i) => (
          <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '6px 12px', background: t.id === current ? '#eef6ff' : '#fff', borderTop: i ? '1px solid #eef2f6' : 'none' }}>
            <span style={{ fontSize: 15, fontWeight: 900, color: '#0f1720', minWidth: 0 }}>
              <TournamentNameText id={t.id} size="em" middle />
              {t.id === current ? <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 800, color: '#2f5f96', textTransform: 'uppercase', letterSpacing: '0.04em' }}>This one</span> : null}
            </span>
            <span style={{ fontSize: 15, fontWeight: 900, color: '#173b63', whiteSpace: 'nowrap' }}>− {formatMoney(payback.shares[t.id] ?? 0)}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 12px', background: '#f7f9fb', borderTop: '1px solid #e2e9ef', fontSize: 13.5, fontWeight: 800, color: '#3d4b58' }}>
          <span>Back to you in all</span><span>{formatMoney(total)}</span>
        </div>
      </div>
      <div style={line}>Payouts already take it out; nothing to do. If a pot is too small, the rest comes out of the next tournament.</div>
      {notPlayed.length ? (
        <div style={line}>Nothing comes out of {notPlayed.map((t, i) => <span key={t.id}>{i ? ', ' : null}<TournamentNameText id={t.id} size="em" middle /></span>)}, since your league isn&apos;t playing {notPlayed.length === 1 ? 'it' : 'them'}.</div>
      ) : null}
    </div>
  );
}
