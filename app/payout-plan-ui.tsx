'use client';

import { useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Minus, PencilLine, Plus, SlidersHorizontal, Undo2 } from 'lucide-react';
import { TournamentNameText } from './tournament-wordmark';
import { FitLine } from './fit-title';
import { computePayouts, ordinal, planProblem, type PayoutMode, type PayoutPlan, type PayoutRule } from './lib/payout-plan';
import { formatMoney } from './lib/venmo';
import { ErrorText, Modal, primaryButton, secondaryButton, sectionLabel, useModalAccent } from './venmo-ui';
import type { PassPayback, PayoutInfo, TournamentId } from './lib/pool-store-shared';
import { PassPaybackDetails, PassPaybackNote } from './pass-payback-note';

// Commissioner tool: the league's payout plan (how the pot is split, for every tournament) and,
// for the current tournament, what it pays right now, with exact amounts as a one-off override.

type Amounts = { first: number; second: number; third: number };

// A clearly tappable outlined button for the actions inside the "right now" box.
const outlineButton: CSSProperties = { minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', padding: '11px 10px', background: '#fff', border: '1.5px solid #2f5f96', borderRadius: 12, color: '#2f5f96', fontWeight: 800, fontSize: 14, textAlign: 'center', lineHeight: 1.3, cursor: 'pointer', fontFamily: 'inherit' };

const MODE_LABELS: Record<PayoutMode, string> = {
  percent: '% of pot',
  fixed: '$ amount',
  fee: '× entry fee',
  rest: 'The rest',
};

// Starting points when the commissioner picks how many places pay. Top 3 is the recommended
// split: 3rd doubles their entry fee, then 1st gets 70% of what's left and 2nd the rest.
const DEFAULT_PLACES: Record<number, PayoutRule[]> = {
  // Winner only: 1st takes the whole pot (the only plan that pays it all out).
  1: [{ mode: 'percent', value: 100 }],
  2: [{ mode: 'percent', value: 65 }, { mode: 'rest', value: 0 }],
  3: [{ mode: 'percent', value: 70 }, { mode: 'rest', value: 0 }, { mode: 'fee', value: 2 }],
};

const input: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  borderRadius: 10,
  border: '1px solid #d7e0e8',
  padding: '10px 12px',
  fontSize: 16,
  background: '#fff',
  color: '#0f1720',
};

function Segmented<T extends string | number>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, 1fr)`, background: '#eef3f7', borderRadius: 12, padding: 3, gap: 3 }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            onClick={() => onChange(option.value)}
            style={{ border: 'none', borderRadius: 9, padding: '7px 6px', background: active ? '#fff' : 'transparent', boxShadow: active ? '0 1px 4px rgba(9,34,51,0.15)' : 'none', color: active ? '#0f1720' : '#5b6b79', fontSize: 13.5, fontWeight: 800, cursor: 'pointer' }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function AmountsRow({ amounts, places }: { amounts: Amounts; places: number }) {
  const list = [amounts.first, amounts.second, amounts.third].slice(0, places);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${places}, 1fr)`, gap: 8 }}>
      {list.map((amount, i) => (
        <div key={i} style={{ background: '#fff', border: '1px solid #e2e9ef', borderRadius: 10, padding: '5px 6px', textAlign: 'center' }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#5b6b79', textTransform: 'uppercase' }}>{ordinal(i + 1)}</div>
          <div style={{ fontSize: 16, fontWeight: 900, color: '#0f1720' }}>{formatMoney(amount)}</div>
        </div>
      ))}
    </div>
  );
}

async function patch<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const payload = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(payload.error ?? 'Something went wrong. Please try again.');
  return payload;
}


// The plan editor (places paid, how each is paid, rounding, a live preview), shared by the
// tournament payout plan and the season championship.
// The way back from Payout Plan / Season Pass to the Payouts pop-up: a clear pill button, not a
// plain text link, so it's easy to spot.
function BackToPayouts({ tournamentId, onClick }: { tournamentId: TournamentId; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ justifySelf: 'start', display: 'inline-flex', alignItems: 'center', gap: 2, background: '#eef6ff', border: '1px solid #2f5f96', borderRadius: 999, padding: '3px 10px 3px 5px', color: '#2f5f96', fontWeight: 800, fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 1px 2px rgba(15, 23, 32, 0.08)' }}
    >
      <ChevronLeft size={14} strokeWidth={2.8} aria-hidden="true" />
      <span>Back to <TournamentNameText id={tournamentId} size="em" /> payouts</span>
    </button>
  );
}

export function PlanEditor({
  initialPlan,
  fee,
  defaultEntries,
  saveLabel,
  onSave,
  feeWord = 'entry fee',
  unitWord = 'entries',
  passShare = 0,
}: {
  initialPlan: PayoutPlan | null;
  fee: number;
  defaultEntries: number;
  saveLabel: string;
  onSave: (plan: PayoutPlan) => Promise<string>;
  feeWord?: string;
  unitWord?: string;
  // Comes off the top of each pot to pay the commissioner back for the season pass.
  passShare?: number;
}) {
  const accent = useModalAccent();
  const [places, setPlaces] = useState<PayoutRule[]>(initialPlan?.places ?? DEFAULT_PLACES[3]);
  const [roundTo, setRoundTo] = useState<1 | 5 | 10>(initialPlan?.roundTo ?? 5);
  // Value boxes as typed (so "67." can be typed on the way to "67.5").
  const [values, setValues] = useState<string[]>(() => (initialPlan?.places ?? DEFAULT_PLACES[3]).map((p) => (p.mode === 'rest' ? '' : String(p.value))));
  const [previewEntries, setPreviewEntries] = useState(Math.max(defaultEntries, 1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const draft: PayoutPlan = { places: places.map((p, i) => ({ mode: p.mode, value: p.mode === 'rest' ? 0 : Number(values[i]) || 0 })), roundTo };
  const problem = planProblem(draft) ?? (draft.places.some((p) => p.mode !== 'rest' && !(p.value > 0)) ? 'Fill in an amount for each place.' : null);
  const hasFixed = draft.places.some((p) => p.mode === 'fixed' || p.mode === 'fee');
  const previewPot = previewEntries * fee;
  const paidPlaces = places.length;

  const setCount = (count: number) => {
    if (count === 1) {
      setPlaces(DEFAULT_PLACES[1]);
      setValues(['100']);
      setSaved('');
      return;
    }
    // Coming from Winner only (1st = 100%), start from the defaults rather than carry the 100% over.
    const from = places.length === 1 ? [] : places;
    const next = DEFAULT_PLACES[count].map((fallback, i) => from[i] ?? fallback);
    // Keep exactly one "the rest" when there's room for it.
    if (!next.some((p) => p.mode === 'rest') && !next.some((p) => p.mode === 'percent')) next[0] = { mode: 'rest', value: 0 };
    setPlaces(next.slice(0, count));
    setValues((current) => next.slice(0, count).map((p, i) => (p.mode === 'rest' ? '' : (from.length ? current[i] : undefined) ?? String(p.value))));
    setSaved('');
  };

  const setMode = (index: number, mode: PayoutMode) => {
    setPlaces((current) => current.map((p, i) => (i === index ? { ...p, mode } : p)));
    setSaved('');
  };

  const recommended = DEFAULT_PLACES[3];
  const usingRecommended = roundTo === 5 && draft.places.length === 3 && draft.places.every((p, i) => p.mode === recommended[i].mode && (p.mode === 'rest' || p.value === recommended[i].value));
  const useRecommended = () => {
    setPlaces(recommended);
    setValues(recommended.map((p) => (p.mode === 'rest' ? '' : String(p.value))));
    setRoundTo(5);
    setSaved('');
  };

  const save = async () => {
    setBusy(true);
    setError('');
    setSaved('');
    try {
      setSaved(await onSave(draft));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 10 }}>
        {/* Our recommended plan (the one the Golf Majors Pool founder league plays): one tap fills it in. */}
        <div style={{ background: '#f1f7ff', border: '1px solid #cfe3fb', borderRadius: 12, padding: '9px 12px', fontSize: 13, color: '#1d3a5c', lineHeight: 1.45, display: 'grid', gap: 6 }}>
          <div>
            <b>{initialPlan ? 'Our recommended plan:' : 'Recommended to start:'}</b> 3rd doubles their {feeWord}, then 1st gets 70% of what&apos;s left and 2nd gets the rest, to the nearest $5. It&apos;s what we play in our own league. Change anything you like.
          </div>
          {usingRecommended ? (
            <div style={{ fontSize: 12.5, fontWeight: 800, color: '#2c6449' }}>✓ Filled in below</div>
          ) : (
            <button type="button" onClick={useRecommended} style={{ justifySelf: 'start', background: '#173b63', color: '#fff', border: 'none', borderRadius: 999, padding: '6px 12px', fontSize: 12.5, fontWeight: 800, cursor: 'pointer' }}>
              Use this plan
            </button>
          )}
        </div>
        <Segmented
          options={[{ value: 1, label: 'Winner only' }, { value: 2, label: 'Top 2' }, { value: 3, label: 'Top 3' }]}
          value={paidPlaces}
          onChange={setCount}
        />

        <div style={{ display: 'grid', gap: 6 }}>
          {places.length === 1 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '38px 1fr', gap: 8, alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720' }}>1st</div>
              <div style={{ ...input, padding: '8px 12px', background: '#f5f8fb', fontWeight: 700 }}>100% of pot</div>
            </div>
          ) : places.map((rule, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '38px 1fr 104px', gap: 8, alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720' }}>{ordinal(i + 1)}</div>
              <select aria-label={`How ${ordinal(i + 1)} place is paid`} value={rule.mode} onChange={(e) => setMode(i, e.target.value as PayoutMode)} style={{ ...input, padding: '8px 8px' }}>
                {(Object.keys(MODE_LABELS) as PayoutMode[]).map((mode) => (
                  <option key={mode} value={mode}>{MODE_LABELS[mode]}</option>
                ))}
              </select>
              {rule.mode === 'rest' ? (
                <div style={{ fontSize: 13, color: '#5f6f7c', textAlign: 'center' }}>what&apos;s left</div>
              ) : (
                <span style={{ position: 'relative' }}>
                  {rule.mode === 'fixed' ? <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#5f6f7c', fontWeight: 700 }}>$</span> : null}
                  <input
                    inputMode="decimal"
                    aria-label={`${ordinal(i + 1)} place ${MODE_LABELS[rule.mode]}`}
                    value={values[i] ?? ''}
                    onChange={(e) => { setValues((v) => v.map((x, j) => (j === i ? e.target.value.replace(/[^0-9.]/g, '') : x))); setSaved(''); }}
                    style={{ ...input, paddingTop: 8, paddingBottom: 8, paddingLeft: rule.mode === 'fixed' ? 22 : 12, paddingRight: rule.mode === 'fixed' ? 12 : 28, textAlign: 'right' }}
                  />
                  {rule.mode !== 'fixed' ? <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#5f6f7c', fontWeight: 700 }}>{rule.mode === 'percent' ? '%' : '×'}</span> : null}
                </span>
              )}
            </div>
          ))}
        </div>

        {places.length === 1 ? null : <div style={{ fontSize: 12, color: '#5f6f7c', lineHeight: 1.4 }}>
          <b>× {feeWord}</b>: 2× doubles their money.{' '}{hasFixed ? <><b>%</b> splits what&apos;s left after those.{' '}</> : null}<b>The rest</b>: what&apos;s left. A small pot always pays 1st the most.
        </div>}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: '#3d4b58', flex: 1 }}>Round to the nearest</span>
          <div style={{ width: 170 }}>
            <Segmented options={[{ value: 1, label: '$1' }, { value: 5, label: '$5' }, { value: 10, label: '$10' }]} value={roundTo} onChange={(v) => { setRoundTo(v); setSaved(''); }} />
          </div>
        </div>

        {/* Preview */}
        <div style={{ background: '#f4f8fb', border: '1px solid #e2e9ef', borderRadius: 12, padding: 10, display: 'grid', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ ...sectionLabel, marginBottom: 0, flex: 1 }}>Try it</span>
            <button type="button" aria-label={`Fewer ${unitWord}`} onClick={() => setPreviewEntries((n) => Math.max(1, n - 1))} style={{ ...secondaryButton, padding: 5, display: 'grid', placeItems: 'center' }}><Minus size={15} /></button>
            <span style={{ fontSize: 13.5, fontWeight: 800, color: '#0f1720', textAlign: 'center', whiteSpace: 'nowrap' }}>
              {previewEntries} {previewEntries === 1 ? unitWord.replace(/ies$/, 'y').replace(/s$/, '') : unitWord}{fee > 0 ? <span style={{ fontWeight: 600, color: '#3d4b58' }}>{' '}= {formatMoney(previewPot)}</span> : null}
            </span>
            <button type="button" aria-label={`More ${unitWord}`} onClick={() => setPreviewEntries((n) => n + 1)} style={{ ...secondaryButton, padding: 5, display: 'grid', placeItems: 'center' }}><Plus size={15} /></button>
          </div>
          {fee > 0 ? (
            <>
              {passShare > 0 ? <div style={{ fontSize: 12.5, color: '#5f6f7c' }}>{formatMoney(passShare)} of the pot goes back to you for the season pass first.</div> : null}
              {problem ? null : <AmountsRow amounts={computePayouts(draft, previewPot - passShare, fee)} places={paidPlaces} />}
            </>
          ) : (
            <div style={{ fontSize: 13, color: '#5f6f7c' }}>Set {feeWord === 'buy-in' ? 'a buy-in' : 'an entry fee'} to see amounts.</div>
          )}
        </div>

        <ErrorText>{problem ?? error}</ErrorText>
        {saved ? <div style={{ fontSize: 13, color: '#1f7a4a', fontWeight: 700 }}>{saved}</div> : null}
        <button type="button" disabled={busy || !!problem} onClick={() => void save()} style={{ ...primaryButton(busy, accent), padding: '11px 16px', opacity: busy || problem ? 0.55 : 1 }}>
          {busy ? 'Saving…' : saveLabel}
        </button>
    </div>
  );
}

export function PayoutPlanModal<P>({
  plan,
  tournamentId,
  tournamentLabel,
  entryFee,
  info,
  payouts,
  memberCount,
  onPool,
  onOpenEntryFees,
  onClose,
  passPayback,
  leagueName = 'Your league',
  tournaments = [],
  commissionerId = null,
}: {
  passPayback?: PassPayback | null;
  // The league's commissioner: their entry counts in the pot, but they don't pay it to themselves.
  commissionerId?: string | null;
  leagueName?: string;
  tournaments?: { id: TournamentId; label: string }[];
  plan: PayoutPlan | null;
  tournamentId: TournamentId;
  tournamentLabel: string;
  entryFee: number;
  info: PayoutInfo | null;
  payouts: Amounts | null;
  memberCount: number;
  onPool: (pool: P) => void;
  onOpenEntryFees: () => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manual, setManual] = useState<string[]>(() => [payouts?.first, payouts?.second, payouts?.third].map((n) => (n ? String(n) : '')));

  const run = async (action: () => Promise<{ pool: P }>, done: string) => {
    setError('');
    setSaved('');
    setBusy(true);
    try {
      const payload = await action();
      onPool(payload.pool);
      setSaved(done);
      return done;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(message);
      throw new Error(message);
    } finally {
      setBusy(false);
    }
  };

  const saveManual = () => {
    const [first, second, third] = manual.map((v) => Number(v.replace(/[$,\s]/g, '')) || 0);
    return run(() => patch('/api/commissioner/payouts', { tournamentId, first, second, third }), `${tournamentLabel} amounts saved.`);
  };
  const switchToPlan = () => run(() => patch('/api/commissioner/payouts', { tournamentId, usePlan: true }), `${tournamentLabel} is back on the payout plan.`);

  const current = info;
  // Exact amounts are paid out of what's left once the season-pass share comes out of the pot.
  const manualPassShare = current?.passShare || 0;
  const manualAvailable = Math.max(0, (current?.pot ?? 0) - manualPassShare);
  const manualTotal = manual.reduce((sum, v) => sum + (Number(v.replace(/[$,\s]/g, '')) || 0), 0);
  // Two views so each fits on a phone screen: this tournament's payouts, and the plan editor.
  const [planOpen, setPlanOpen] = useState(!plan);
  const [passDetailsOpen, setPassDetailsOpen] = useState(false);

  if (planOpen) {
    return (
      <Modal compact title="Payout Plan" onClose={onClose}>
        <BackToPayouts tournamentId={tournamentId} onClick={() => setPlanOpen(false)} />
        <div style={{ fontSize: 13, color: '#3d4b58', lineHeight: 1.4 }}>Set once; every tournament&apos;s payouts work out from it.</div>
        <PlanEditor
          initialPlan={plan}
          fee={entryFee}
          passShare={current?.passShare || passPayback?.shares[tournamentId] || 0}
          defaultEntries={Math.max(info?.entries || memberCount || 10, 1)}
          saveLabel="Save payout plan"
          onSave={async (draft) => {
            const payload = await patch<{ pool: P }>('/api/commissioner/payout-plan', { plan: draft });
            onPool(payload.pool);
            return 'Payout plan saved. Every tournament now uses it.';
          }}
        />
      </Modal>
    );
  }

  if (passDetailsOpen && passPayback) {
    return (
      <Modal compact title="Season Pass" onClose={onClose}>
        <BackToPayouts tournamentId={tournamentId} onClick={() => setPassDetailsOpen(false)} />
        <PassPaybackDetails payback={passPayback} leagueName={leagueName} tournaments={tournaments} current={tournamentId} />
      </Modal>
    );
  }

  return (
    <Modal compact title="Payouts" onClose={onClose}>
      <PassPaybackNote compact onDetails={() => setPassDetailsOpen(true)} payback={passPayback} leagueName={leagueName} tournaments={tournaments} current={tournamentId} />

      {/* ── Right now ─────────────────────────────────────────────── */}
      <div style={{ background: '#f4f8fb', border: '1px solid #e2e9ef', borderRadius: 14, padding: 14, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }}>
        <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720', lineHeight: 1.3 }}>
          <TournamentNameText id={tournamentId} size="em" /> right now
        </div>
        {entryFee > 0 ? (
          <div style={{ fontSize: 14, color: '#3d4b58' }}>
            <b>{current?.entries ?? 0}</b> {current?.entries === 1 ? 'entry' : 'entries'} × {formatMoney(entryFee)}
            {current?.passShare ? <> − {formatMoney(current.passShare)}</> : null} = <b>{formatMoney(Math.max(0, (current?.pot ?? 0) - (current?.passShare ?? 0)))}</b> pot
            {commissionerId && current?.entrants?.includes(commissionerId) ? (
              <div style={{ fontSize: 12.5, color: '#5b6b79', lineHeight: 1.4, marginTop: 4 }}>
                Includes the commissioner&apos;s own entry, which counts in the pot even though they don&apos;t pay it to themselves.
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ fontSize: 13.5, color: '#5c4310', lineHeight: 1.45 }}>
            No entry fee is set for <TournamentNameText id={tournamentId} size="em" />, so there&apos;s no pot to split.{' '}
            <button type="button" onClick={onOpenEntryFees} style={{ background: 'none', border: 'none', padding: 0, color: '#2f5f96', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' }}>Set entry fees</button>
          </div>
        )}
        {payouts ? (
          <AmountsRow amounts={payouts} places={payouts.third ? 3 : payouts.second ? 2 : 1} />
        ) : (
          <div style={{ fontSize: 13, color: '#5f6f7c' }}>Amounts show here once picks are in.</div>
        )}
        <div style={{ fontSize: 12.5, color: '#5f6f7c', lineHeight: 1.4 }}>
          {current?.manual
            ? 'You typed these amounts in for this tournament.'
            : plan
              ? 'From your plan. Updates as picks come in.'
              : 'Set a plan below and these work themselves out from the pot.'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
          {current?.manual && plan ? (
            <button type="button" disabled={busy} onClick={() => void switchToPlan().catch(() => {})} style={outlineButton}>
              <span><Undo2 size={15} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 7 }} />Use the plan instead</span>
            </button>
          ) : null}
          <button type="button" aria-expanded={manualOpen} onClick={() => setManualOpen((open) => !open)} style={outlineButton}>
            <FitLine size={14.5} min={8}><PencilLine size="1.05em" aria-hidden="true" style={{ verticalAlign: '-0.15em', marginRight: '0.45em' }} />{manualOpen ? 'Hide exact amounts' : <>Set exact amounts for <TournamentNameText id={tournamentId} size="em" middle /></>}</FitLine>
          </button>
        </div>
        {manualOpen ? (
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[0, 1, 2].map((i) => (
                <label key={i} style={{ display: 'grid', gap: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#5b6b79', textTransform: 'uppercase' }}>{ordinal(i + 1)}</span>
                  <input inputMode="decimal" aria-label={`${ordinal(i + 1)} place amount`} value={manual[i]} placeholder="0" onChange={(e) => setManual((m) => m.map((v, j) => (j === i ? e.target.value : v)))} style={input} />
                </label>
              ))}
            </div>
            <div style={{ fontSize: 12.5, color: '#5f6f7c', lineHeight: 1.4 }}>
              For this tournament only; they stay as typed even if more picks come in. Leave a place at 0 if it doesn&apos;t pay.
              {manualPassShare > 0 ? <> {formatMoney(manualPassShare)} still comes out of the pot first for your season pass, so <b>{formatMoney(manualAvailable)}</b> is left to pay out right now.</> : null}
            </div>
            {manualTotal > manualAvailable && entryFee > 0 ? (
              <div role="alert" style={{ fontSize: 12.5, color: '#8a5a00', background: '#fff6e0', border: '1px solid #f1d9a0', borderRadius: 10, padding: '8px 10px', lineHeight: 1.4 }}>
                These add up to {formatMoney(manualTotal)}, more than the {formatMoney(manualAvailable)} in the pot{manualPassShare > 0 ? ' after the season pass' : ''} right now. The pot grows as more picks come in.
              </div>
            ) : null}
            <button type="button" disabled={busy} onClick={() => void saveManual().catch(() => {})} style={secondaryButton}>Save exact amounts</button>
          </div>
        ) : null}
        <ErrorText>{error}</ErrorText>
        {saved ? <div style={{ fontSize: 13, color: '#1f7a4a', fontWeight: 700 }}>{saved}</div> : null}
      </div>

      <button type="button" onClick={() => setPlanOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minWidth: 0, textAlign: 'left', padding: '12px 12px', background: '#fff', border: '1px solid #d6e0ea', borderRadius: 14, boxShadow: '0 4px 14px rgba(9,34,51,0.08)', cursor: 'pointer', font: 'inherit' }}>
        <span aria-hidden="true" style={{ flex: '0 0 auto', width: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', color: '#fff' }}>
          <SlidersHorizontal size={17} />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 900, color: '#0f1720' }}>Payout Plan</span>
          <FitLine size={12.5} min={7} style={{ fontWeight: 600, color: '#5b6b79', marginTop: 1 }}>{plan ? 'How every pot is split. Tap to change' : 'Not set yet. Tap to set it for every tournament.'}</FitLine>
        </span>
        <ChevronRight size={18} aria-hidden="true" style={{ flex: '0 0 auto', color: '#2f5f96' }} />
      </button>
    </Modal>
  );
}
