'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, Crown, Eraser, Mail, ShieldCheck, ShieldOff, Trash2, UserRound, Wallet, X } from 'lucide-react';
import { fieldStyle } from '../pool-data';
import { formatVenmo } from '../lib/venmo';
import { VenmoMark } from '../venmo-mark';
import type { PoolPage } from '../pool-page-state';

// The commissioner's options for one member. `p` is the page's state (usePoolPage()).
export function MemberEditModal({ p }: { p: PoolPage }) {
  const {
    pool,
    commissionerBusy,
    setCommissionerMemberModalOpen,
    commissionerMemberModalView,
    setCommissionerMemberModalView,
    memberEditForm,
    setMemberEditForm,
    isAppAdmin,
    openCommissionerMemberPicks,
    handleSaveCommissionerMember,
    handleDeleteCommissionerMember,
    handleHandOverCommissioner,
    handleSetCoCommissioner,
    handleClearCommissionerMemberPicks,
    selectedCommissionerMember,
    entriesTournamentBg,
    entriesTournamentDisplayName,
    commissionerMemberModalOpen,
    commissionerError,
    commissionerSuccess,
    sessionUser,
    commissionerMembers,
  } = p;
  const venmoOn = pool?.venmoEnabled !== false;
  // Which confirmation popup is up (hand over the role, delete the member, clear their picks).
  const [confirm, setConfirm] = useState<null | 'handover' | 'delete' | 'clear' | 'co'>(null);
  // Deleting the league's only commissioner (or its only member) asks whether the league goes too.
  const [deleteLeagueToo, setDeleteLeagueToo] = useState(false);
  // Shown only when this is true (checked in app/page.tsx too).
  if (!(commissionerMemberModalOpen && selectedCommissionerMember)) return null;
  const m = selectedCommissionerMember;
  const initials = (m.displayName || m.email || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
  const memberIsCommissioner = (pool?.commissioners ?? []).some((c) => c.id === m.id);
  // The commissioner (not a co-commissioner) hands over the role and picks co-commissioners.
  const isOwner = pool?.role === 'commissioner' && !pool?.coCommissioner;
  const canHandOver = !memberIsCommissioner && isOwner;
  const memberIsCo = (pool?.coCommissioners ?? []).some((c) => c.id === m.id);
  // A co-commissioner can't remove the commissioner.
  const canDelete = !(memberIsCommissioner && pool?.coCommissioner && !isAppAdmin);
  const leagueName = pool?.name ?? 'this league';
  const memberCount = pool?.memberCount ?? commissionerMembers.length;
  const isSelf = m.id === sessionUser?.id;
  const soleCommissioner = memberIsCommissioner && (pool?.commissioners ?? []).length <= 1;
  const othersCount = Math.max(0, memberCount - 1);
  const deleteMessage = !soleCommissioner
    ? `${isSelf ? 'You are' : `${m.displayName} is`} removed from this league along with ${isSelf ? 'your' : 'their'} picks. This can't be undone.`
    : `${isSelf ? "You're" : `${m.displayName} is`} the only commissioner${othersCount === 0 ? ' and the only member' : ''} of ${leagueName}. ` +
      (deleteLeagueToo
        ? othersCount > 0
          ? `${leagueName} is deleted for all ${memberCount} members, with every pick, standing and payout in it. The others keep their accounts; they're signed out and told it was deleted the next time they sign in.`
          : `${leagueName} is deleted too, with every pick, standing and payout in it.`
        : othersCount > 0
          ? `${leagueName} stays, and the member who's been in it longest becomes commissioner.`
          : `${leagueName} stays, with no members in it.`) +
      " This can't be undone.";
  // Removing yourself from your only league deletes your account too (and signs you out).
  const deleteMessageFull = isSelf ? `${deleteMessage} If this is your only league, your account is deleted too and you're signed out.` : deleteMessage;
  const subTitle: Record<string, string> = { displayName: 'Display name', venmo: 'Venmo', email: 'Email' };
  return (
    <div
      onClick={() => setCommissionerMemberModalOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(9,20,34,0.62)',
        backdropFilter: 'blur(7px)',
        WebkitBackdropFilter: 'blur(7px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 60,
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: 'min(460px, 100%)',
          maxHeight: 'calc(100dvh - 32px)',
          overflowY: 'auto',
          background: '#f6f8fb',
          borderRadius: 24,
          boxShadow: '0 28px 70px rgba(9, 34, 51, 0.35)',
        }}
      >
        {/* Header: who this is, on the same navy as the account menu. */}
        <div style={{ position: 'relative', overflow: 'hidden', padding: '20px 18px 18px', background: 'linear-gradient(135deg, #0f2a4a 0%, #1f4f82 100%)', color: '#fff', borderRadius: '24px 24px 0 0' }}>
          <div style={{ position: 'absolute', right: -40, top: -50, width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(90,190,255,0.3) 0%, rgba(90,190,255,0) 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 13 }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #5abeff 0%, #2f7fd0 100%)', border: '2px solid rgba(255,255,255,0.55)', boxShadow: '0 6px 16px rgba(0,0,0,0.25)', fontSize: 18, fontWeight: 900 }}>
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.65)' }}>
                {memberIsCommissioner ? 'Commissioner' : memberIsCo ? 'Co-commissioner' : 'Member'}
              </div>
              <div style={{ marginTop: 2, fontSize: 20, fontWeight: 900, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.displayName}</div>
              <div style={{ marginTop: 2, fontSize: 13, color: 'rgba(255,255,255,0.75)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.email}</div>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setCommissionerMemberModalOpen(false)}
              style={{ width: 38, height: 38, flexShrink: 0, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.12)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <style>{'.member-option-row + .member-option-row { border-top: 1px solid #eef2f6 !important; }'}</style>
        <div style={{ padding: 14, display: 'grid', gap: 14 }}>
          {commissionerMemberModalView !== 'menu' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setCommissionerMemberModalView('menu')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: '2px 6px 2px 0', background: 'none', border: 'none', cursor: 'pointer', color: '#2f5f96', fontSize: 13.5, fontWeight: 800 }}
              >
                <ChevronLeft size={17} /> Back
              </button>
              <div style={{ marginLeft: 'auto', fontSize: 15, fontWeight: 900, color: '#0f1720' }}>{subTitle[commissionerMemberModalView] ?? ''}</div>
            </div>
          ) : null}

          {commissionerMemberModalView === 'menu' ? (
            <>
              <Group label="Profile">
                <Row icon={<UserRound size={17} />} title="Display name" sub={m.displayName} onClick={() => setCommissionerMemberModalView('displayName')} />
                {venmoOn ? (
                  <Row
                    icon={<Wallet size={17} />}
                    tone="venmo"
                    title={<VenmoMark tone="blue" />}
                    sub={m.venmo ? formatVenmo(m.venmo) : 'Not set'}
                    onClick={() => setCommissionerMemberModalView('venmo')}
                  />
                ) : null}
                {/* A member's sign-in email is theirs; only the app admin can change it here. */}
                {isAppAdmin ? <Row icon={<Mail size={17} />} title="Email" sub={m.email} onClick={() => setCommissionerMemberModalView('email')} /> : null}
              </Group>

              <Group label="Picks">
                <Row icon={<ClipboardList size={17} />} title="Manage or submit picks" sub={`Their roster for ${entriesTournamentDisplayName.replace(/ Championship$/, "")}`} onClick={() => openCommissionerMemberPicks(m.id)} />
                <Row icon={<Eraser size={17} />} tone="amber" title="Clear picks" sub="Remove their roster for this tournament" disabled={commissionerBusy} onClick={() => setConfirm('clear')} />
              </Group>

              <Group label="Membership">
                {canHandOver ? (
                  <Row icon={<Crown size={17} />} title="Make commissioner" sub="Hand over the league: fees, payouts and season pass" disabled={commissionerBusy} onClick={() => setConfirm('handover')} />
                ) : null}
                {canHandOver ? (
                  memberIsCo ? (
                    <Row icon={<ShieldOff size={17} />} title="Remove co-commissioner" sub="Back to a regular member" disabled={commissionerBusy} onClick={() => setConfirm('co')} />
                  ) : (
                    <Row icon={<ShieldCheck size={17} />} title="Make co-commissioner" sub="Help run the league with you" disabled={commissionerBusy} onClick={() => setConfirm('co')} />
                  )
                ) : null}
                {canDelete ? (
                  <Row icon={<Trash2 size={17} />} tone="red" title="Delete member" sub="Remove them from this league" disabled={commissionerBusy} onClick={() => { setDeleteLeagueToo(soleCommissioner && othersCount === 0); setConfirm('delete'); }} />
                ) : null}
              </Group>
            </>
              ) : commissionerMemberModalView === 'displayName' ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  <input
                    value={memberEditForm.displayName}
                    onChange={(event) => setMemberEditForm({ ...memberEditForm, displayName: event.target.value })}
                    placeholder="Display name"
                    style={fieldStyle()}
                  />
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => setCommissionerMemberModalView('menu')}
                      style={{ border: '1px solid #d7e0e8', borderRadius: 14, background: '#fff', padding: '12px 16px', fontWeight: 800, cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveCommissionerMember}
                      disabled={commissionerBusy}
                      style={{
                        border: 'none',
                        borderRadius: 14,
                        padding: '12px 16px',
                        background: entriesTournamentBg,
                        color: '#fff',
                        fontWeight: 900,
                        cursor: commissionerBusy ? 'wait' : 'pointer',
                      }}
                    >
                      Save display name
                    </button>
                  </div>
                </div>
              ) : commissionerMemberModalView === 'venmo' ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #d7e0e8', borderRadius: 16, background: '#fff', padding: '0 14px' }}>
                    <span style={{ color: '#607282', fontWeight: 800, fontSize: 16 }}>@</span>
                    <input
                      value={memberEditForm.venmo.replace(/^@+/, '')}
                      onChange={(event) => setMemberEditForm({ ...memberEditForm, venmo: event.target.value })}
                      placeholder="Venmo username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      style={{ ...fieldStyle(), border: 'none', paddingLeft: 0, paddingRight: 0, fontSize: 16 }}
                    />
                  </div>
                  <div style={{ fontSize: 13, color: '#607282', lineHeight: 1.45 }}>
                    The @name on their Venmo profile, used for Pay Winners. Leave it blank to remove it.
                  </div>
                  {commissionerError || commissionerSuccess ? (
                    <div style={{ fontSize: 13, fontWeight: 700, color: commissionerError ? '#dc2626' : '#16a34a' }}>{commissionerError || commissionerSuccess}</div>
                  ) : null}
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => setCommissionerMemberModalView('menu')}
                      style={{ border: '1px solid #d7e0e8', borderRadius: 14, background: '#fff', padding: '12px 16px', fontWeight: 800, cursor: 'pointer' }}
                    >
                      Back
                    </button>
                    <button
                      onClick={handleSaveCommissionerMember}
                      disabled={commissionerBusy}
                      style={{
                        border: 'none',
                        borderRadius: 14,
                        padding: '12px 16px',
                        background: entriesTournamentBg,
                        color: '#fff',
                        fontWeight: 900,
                        cursor: commissionerBusy ? 'wait' : 'pointer',
                      }}
                    >
                      Save Venmo
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      border: '1px solid #d7e0e8',
                      borderRadius: 16,
                      background: '#fff',
                      padding: '0 14px',
                    }}
                  >
                    <Mail size={18} color="#607282" />
                    <input
                      value={memberEditForm.email}
                      onChange={(event) => setMemberEditForm({ ...memberEditForm, email: event.target.value })}
                      placeholder="Email"
                      style={{ ...fieldStyle(), border: 'none', paddingLeft: 0, paddingRight: 0 }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => setCommissionerMemberModalView('menu')}
                      style={{ border: '1px solid #d7e0e8', borderRadius: 14, background: '#fff', padding: '12px 16px', fontWeight: 800, cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveCommissionerMember}
                      disabled={commissionerBusy}
                      style={{
                        border: 'none',
                        borderRadius: 14,
                        padding: '12px 16px',
                        background: entriesTournamentBg,
                        color: '#fff',
                        fontWeight: 900,
                        cursor: commissionerBusy ? 'wait' : 'pointer',
                      }}
                    >
                      Save email
                    </button>
                  </div>
                </div>
          )}
        </div>
      </div>

      {confirm ? (
        <ConfirmDialog
          tone={confirm === 'clear' ? 'amber' : confirm === 'delete' ? 'red' : 'navy'}
          icon={confirm === 'handover' ? <Crown size={22} /> : confirm === 'co' ? (memberIsCo ? <ShieldOff size={22} /> : <ShieldCheck size={22} />) : confirm === 'delete' ? <Trash2 size={22} /> : <Eraser size={22} />}
          title={confirm === 'handover' ? `Make ${m.displayName} commissioner?` : confirm === 'co' ? (memberIsCo ? `Remove ${m.displayName} as co-commissioner?` : `Make ${m.displayName} a co-commissioner?`) : confirm === 'delete' ? (isSelf ? `Remove yourself from ${leagueName}?` : `Delete ${m.displayName}?`) : `Clear ${m.displayName}'s picks?`}
          message={
            confirm === 'handover'
              ? `${m.displayName} becomes the commissioner: entry fees go to them, they pay the winners and buy the season pass from now on. You stay on as a co-commissioner (you'll pay your entry fee like everyone else), and only ${m.displayName} can hand it back.`
              : confirm === 'co'
                ? memberIsCo
                  ? `${m.displayName} goes back to being a regular member and loses the Commish tab.`
                  : `${m.displayName} gets the Commish tab: picks, payouts, entry fees, messages and members. You stay the commissioner: only you can hand over the league, choose co-commissioners, buy passes or delete the league, and entry fees still go to your Venmo.`
              : confirm === 'delete'
                ? deleteMessageFull
                : `Their submitted roster for ${entriesTournamentDisplayName.replace(/ Championship$/, '')} is removed. They can make new picks until lock.`
          }
          confirmLabel={confirm === 'handover' ? 'Make commissioner' : confirm === 'co' ? (memberIsCo ? 'Remove' : 'Make co-commissioner') : confirm === 'delete' ? (deleteLeagueToo ? 'Delete league' : 'Delete member') : 'Clear picks'}
          extra={confirm === 'delete' && soleCommissioner ? (
            <label style={{ marginTop: 14, display: 'flex', alignItems: 'flex-start', gap: 8, textAlign: 'left', fontSize: 13.5, fontWeight: 700, color: '#b42318', cursor: 'pointer', lineHeight: 1.4, border: '1px solid #f4d4d0', background: '#fef6f5', borderRadius: 12, padding: '10px 12px' }}>
              <input type="checkbox" checked={deleteLeagueToo} disabled={commissionerBusy} onChange={(event) => setDeleteLeagueToo(event.target.checked)} style={{ marginTop: 2, width: 16, height: 16, flexShrink: 0 }} />
              <span>Also delete {leagueName}{othersCount > 0 ? ` for all ${memberCount} members` : ''}</span>
            </label>
          ) : null}
          busy={commissionerBusy}
          onCancel={() => setConfirm(null)}
          onConfirm={async () => {
            const which = confirm;
            setConfirm(null);
            if (which === 'handover') await handleHandOverCommissioner(m.id, m.displayName);
            else if (which === 'co') await handleSetCoCommissioner(m.id, m.displayName, !memberIsCo);
            else if (which === 'delete') await handleDeleteCommissionerMember({ deleteLeague: soleCommissioner && deleteLeagueToo });
            else await handleClearCommissionerMemberPicks();
          }}
        />
      ) : null}
    </div>
  );
}

// A small "are you sure?" popup on top of the member options.
function ConfirmDialog({ tone, icon, title, message, extra, confirmLabel, busy, onCancel, onConfirm }: {
  tone: Tone;
  icon: React.ReactNode;
  title: string;
  message: string;
  extra?: React.ReactNode;
  confirmLabel: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = TONES[tone];
  const solid = tone === 'red' ? '#b42318' : tone === 'amber' ? '#a06000' : '#173b63';
  return (
    <div
      onClick={(event) => { event.stopPropagation(); onCancel(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(9,20,34,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        style={{ width: 'min(360px, 100%)', background: '#fff', borderRadius: 22, padding: '22px 20px 18px', boxShadow: '0 24px 60px rgba(9,34,51,0.35)', textAlign: 'center' }}
      >
        <div style={{ width: 52, height: 52, margin: '0 auto', borderRadius: '50%', display: 'grid', placeItems: 'center', background: t.bg, color: t.fg }}>{icon}</div>
        <div style={{ marginTop: 12, fontSize: 18, fontWeight: 900, color: '#0f1720', lineHeight: 1.25 }}>{title}</div>
        <div style={{ marginTop: 8, fontSize: 14, color: '#4d5d6b', lineHeight: 1.5 }}>{message}</div>
        {extra}
        <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
          <button type="button" onClick={onCancel} style={{ flex: 1, border: '1px solid #d7e0e8', borderRadius: 14, background: '#fff', padding: '12px 10px', fontSize: 15, fontWeight: 800, color: '#0f1720', cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} style={{ flex: 1, border: 'none', borderRadius: 14, background: solid, padding: '12px 10px', fontSize: 15, fontWeight: 900, color: '#fff', cursor: busy ? 'wait' : 'pointer', boxShadow: '0 6px 14px rgba(15,23,32,0.18)' }}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

type Tone = 'navy' | 'venmo' | 'amber' | 'red';
const TONES: Record<Tone, { bg: string; fg: string; title: string }> = {
  navy: { bg: '#edf3fa', fg: '#173b63', title: '#0f1720' },
  venmo: { bg: '#e6f3ff', fg: '#008CFF', title: '#0f1720' },
  amber: { bg: '#fff4e0', fg: '#a06000', title: '#8a5300' },
  red: { bg: '#fef3f2', fg: '#b42318', title: '#b42318' },
};

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ padding: '0 4px 6px', fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#5f6f7c' }}>{label}</div>
      <div style={{ border: '1px solid #e4ebf2', borderRadius: 16, overflow: 'hidden', background: '#fff', boxShadow: '0 1px 3px rgba(15,23,32,0.05)' }}>
        {children}
      </div>
    </div>
  );
}

function Row({ icon, title, sub, onClick, tone = 'navy', disabled }: {
  icon: React.ReactNode;
  title: React.ReactNode;
  sub: string;
  onClick: () => void;
  tone?: Tone;
  disabled?: boolean;
}) {
  const t = TONES[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="member-option-row"
      style={{ width: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', background: '#fff', border: 'none', cursor: disabled ? 'wait' : 'pointer', textAlign: 'left', font: 'inherit' }}
    >
      <span style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, display: 'grid', placeItems: 'center', background: t.bg, color: t.fg }}>{icon}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', alignItems: 'center', fontSize: 14.5, fontWeight: 800, color: t.title }}>{title}</span>
        <span style={{ display: 'block', marginTop: 1, fontSize: 12, color: '#5f6f7c', lineHeight: 1.35, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span>
      </span>
      <ChevronRight size={16} style={{ flexShrink: 0, color: '#a3b1bf' }} />
    </button>
  );
}
