'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { PgaProPill, isClubPro } from '../pga-pro-pill';
import { VenmoMark } from '../venmo-mark';
import { formatVenmo } from '@/app/lib/venmo';
import { currentTournamentMeta, effectiveLockTime } from '@/app/lib/tournament-config';
import { AlertCircle, ArrowLeft, ArrowUpDown, Award, BarChart3, ClipboardList, Layers, BookOpen, ChevronDown, ChevronRight, Calendar, CircleUserRound, CheckCircle2, DollarSign, Eye, Lock, LogOut, Mail, Megaphone, MessageSquareText, Pencil, RefreshCw, Save, Search, Send, ShieldCheck, Trophy, UserPlus, Users, Flag } from 'lucide-react';
import { SALARY_CAP, REQUIRED_GOLFERS, totalParFor, TOURNAMENTS, getFlagSrc, getCountryLabel, TOURNAMENT_TAB_LOGOS, FOUNDER_TAB_FULL_LOGOS, TOURNAMENT_EVENT_LOGOS, eventLogoStyle, pickSheetTrophyStyle, PickSheetArt, pickSheetFieldName, cardArtSrc, pgaPhoto, playerPhotoSrc, photoOnError, MOBILE_TWO_LINE_NAMES, MOBILE_CUSTOM_SPLITS, utcToCentralInput, shouldShowPreTournamentView, fieldStyle, resetViewAfterMainTabChange } from '../pool-data';
import type { PoolPage } from '../pool-page-state';
import { TournamentNameText, TournamentWordmark } from '../tournament-wordmark';
import { GmpBadge } from '../gmp-badge';
import { FounderPopupLogo } from '../founder-popup-logo';
import { AdminSetupCard } from '../admin-setup-card';
import { isNativeApp } from '../native-bridge';
import { TipSpot, type TipId } from '../tips';
import { reportSupportTap, supportMailto, useSupportRef } from '../contact-us';
import { SeasonEventsModal } from '../season-events-ui';
import { eventName, playedTournaments } from '@/app/lib/season-events';

// Moved out of app/page.tsx unchanged. `p` is the page's state (usePoolPage()).
export function CommissionerScreen({ p }: { p: PoolPage }) {
  const {
    selectedTournament,
    nowTick,
    lockTimeOverrides,
    preTournamentTick,
    preTournamentBusy,
    savePreTournamentOverride,
    pool,
    setLeagueModalOpen,
    authBusy,
    commissionerMembers,
    submittedRosterMemberId,
    setSubmittedRosterMemberId,
    pickPopularityOpen,
    setPickPopularityOpen,
    pickPopularityPlayer,
    setPickPopularityPlayer,
    poolLockModalOpen,
    setPoolLockModalOpen,
    poolLockInput,
    setPoolLockInput,
    poolLockBusy,
    poolLockMsg,
    setPoolLockMsg,
    savePoolLockTime,
    commissionerPicksSort,
    setCommissionerPicksSort,
    commissionerEditReturnRef,
    commissionerBusy,
    commissionerError,
    setCommissionerError,
    commissionerSuccess,
    commissionerConsoleView,
    setCommissionerConsoleView,
    commissionerMemberSearch,
    setCommissionerMemberSearch,
    commissionerMemberSort,
    setCommissionerMemberSort,
    setEntryFeesOpen,
    setAdminLeaguesOpen,
    setPayWinnersOpen,
    setPoolMessageOpen,
    setAnnouncementOpen,
    setPayoutPlanOpen,
    setGuideOpen,
    setFeeTrackerOpen,
    setSeasonSettingsOpen,
    commissionerPlayerSearch,
    setCommissionerPlayerSearch,
    setCommissionerRosterMemberId,
    commissionerRosterSelection,
    commissionerTieBreakInput,
    setCommissionerTieBreakInput,
    winnerScoreInput,
    setWinnerScoreInput,
    clearLeaderBusy,
    clearLeaderMsg,
    poolToolModal,
    setPoolToolModal,
    poolToolConfirm,
    setPoolToolConfirm,
    playerStatusInput,
    setPlayerStatusInput,
    playerStatusBusy,
    playerStatusMsg,
    setShowAddMemberForm,
    isMobile,
    isLandscapePhone,
    tournament,
    isAppAdmin,
    canManagePool,
    entriesTournamentId,
    entriesTournament,
    commissionerTournamentWinnerScore,
    commissionerTournamentLabel,
    commissionerAutoDetected,
    tiebreakResolved,
    entriesTournamentCourseName,
    entriesTournamentPar,
    handleLogout,
    handleToggleLineupLock,
    handleTogglePicksOpen,
    handleClearRoundLeader,
    handleMarkPlayerStatus,
    handleSaveWinnerScore,
    openCommissionerMemberModal,
    setCommissionerMemberModalView,
    openCommissionerMemberPicks,
    toggleCommissionerRosterPlayer,
    handleSaveCommissionerRoster,
    salaryListMissing,
    playersById,
    filteredCommissionerMembers,
    commissionerRosterMember,
    filteredCommissionerPlayers,
    submittedCommissionerMembers,
    pendingCommissionerMembers,
    commissionerOrderedRosterPlayers,
    commissionerSalaryRemaining,
    commissionerAverageRemainingPerPlayer,
    canSaveCommissionerRoster,
    locked,
    openPlayerPopup,
    headerSolid,
    entriesTournamentBg,
    entriesTournamentSolid,
    entriesTournamentDisplayName,
    entriesWarningPalette,
    salaryColor,
    setPool,
    setPaywallMode,
  } = p;
  const supportRef = useSupportRef(p.sessionUser?.id);
  // Contact us / Sign out: black words, icon in the tournament's header color (founder league keeps navy).
  const footerFounder = p.isFounderPool;
  const footerInk = footerFounder ? '#173b63' : '#111111';
  const footerChip = footerFounder ? 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)' : entriesTournamentBg;
  const footerShadow = footerFounder ? '0 8px 20px rgba(23, 59, 99, 0.14), inset 0 1px 0 #fff' : '0 8px 20px rgba(15, 23, 42, 0.12), inset 0 1px 0 #fff';
  // Pick Submissions: both columns start collapsed (just the counts); one tap opens both.
  const [submissionsOpen, setSubmissionsOpen] = useState(false);
  // Pick Submissions / Pick Popularity open as pop-ups from their rows under "This Week".
  const [weekPanel, setWeekPanel] = useState<'submissions' | 'popularity' | null>(null);
  const [seasonEventsOpen, setSeasonEventsOpen] = useState(false);
  const [pendingSort, setPendingSort] = useState<'az' | 'za'>('az');
  // Member Management on phones: the swipe hint shows until the table has been scrolled sideways once.
  const [memberTableScrolled, setMemberTableScrolled] = useState(false);
  // True while the table is swiped away from its left edge (the name column then shows an edge shadow).
  const [memberTableOffset, setMemberTableOffset] = useState(false);
  // Member Management: a Venmo column between Email and # of tournaments, only when the league uses Venmo.
  const memberVenmoOn = pool?.venmoEnabled !== false;
  const memberGridColumns = isMobile
    ? (memberVenmoOn ? '150px 200px 140px 118px 46px' : '150px 200px 118px 46px')
    : (memberVenmoOn
      ? 'minmax(200px, 1fr) minmax(230px, 1.15fr) minmax(170px, 0.85fr) minmax(150px, 0.7fr) 90px'
      : 'minmax(220px, 1.1fr) minmax(260px, 1.25fr) minmax(180px, 0.8fr) 90px');
  const answerNoSeasonPool = async () => {
    const res = await fetch('/api/commissioner/season', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: false, fee: null, plan: null }) });
    const payload = (await res.json().catch(() => ({}))) as { pool?: NonNullable<typeof pool>; error?: string };
    if (!res.ok || !payload.pool) throw new Error(payload.error ?? 'That didn’t save. Try again.');
    setPool((current) => (current ? { ...current, ...payload.pool } : payload.pool!));
  };
  const isCommissioner = pool?.role === 'commissioner';
  // One tool tile (same look for every group).
  const sectionHeading: CSSProperties = { fontSize: 13, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#5b6b79' };
  // One tool: a tile on wider screens, a row in a tidy list on phones.
  const toolTile = (t: { key: string; title: ReactNode; sub: ReactNode; Icon: typeof Trophy; open: () => void; href?: string; tip?: TipId }, index = 0) => {
    const Icon = t.Icon;
    const inner = (
      <>
        <div style={{ width: isMobile ? 32 : 40, height: isMobile ? 32 : 40, borderRadius: isMobile ? 9 : 10, background: entriesTournamentBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={isMobile ? 17 : 22} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: isMobile ? 14 : 15, fontWeight: 800, color: '#0f1720' }}>{t.title}</div>
          <div style={{ marginTop: 1, fontSize: isMobile ? 11.5 : 12, color: '#5b6b79', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isMobile ? 'nowrap' : 'normal' }}>{t.sub}</div>
        </div>
        {isMobile ? <ChevronRight size={17} color="#9aa9b6" style={{ flexShrink: 0 }} /> : null}
      </>
    );
    const style: CSSProperties = isMobile
      ? { textAlign: 'left', textDecoration: 'none', border: 'none', borderTop: index ? '1px solid #edf1f5' : 'none', borderRadius: 0, padding: '10px 4px', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, width: '100%', color: 'inherit' }
      : { textAlign: 'left', textDecoration: 'none', border: '1px solid #e6edf1', borderRadius: 14, padding: '14px 16px', background: 'linear-gradient(180deg, #ffffff 0%, #f7fafc 100%)', boxShadow: '0 4px 12px rgba(9, 34, 51, 0.05)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 13 };
    const tile = t.href ? <a key={t.key} href={t.href} style={style}>{inner}</a> : <button key={t.key} type="button" onClick={t.open} style={style}>{inner}</button>;
    // First visit to the hub: tips point commissioners at their most important tools.
    return t.tip && isCommissioner && !isAppAdmin ? <TipSpot key={t.key} id={t.tip} style={{ display: 'grid' }}>{tile}</TipSpot> : tile;
  };
  const toolGroup = (title: ReactNode, tools: Parameters<typeof toolTile>[0][], note?: string, key = String(title)) => (
    <section key={key} style={{ background: '#fff', borderRadius: 20, padding: isMobile ? '12px 14px 6px' : 20, boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)' }}>
      <div style={{ ...sectionHeading, display: 'flex', alignItems: 'center', gap: 8 }}>{title}</div>
      {note ? <div style={{ fontSize: 12, color: '#627280', marginTop: 2 }}>{note}</div> : null}
      <div style={{ marginTop: isMobile ? 4 : 12, display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(280px, 1fr))', gap: isMobile ? 0 : 12 }}>
        {tools.map((t, index) => toolTile(t, index))}
      </div>
    </section>
  );
  // The banner that starts each part of the app admin's page: their own league (light blue, like the logo), then the
  // whole-app tools (navy, inside a gray-blue panel) so the two read as different places.
  // The header across the top of each part's panel (edge to edge, flush with the panel's rounded
  // top), so it reads as the section's title rather than another card.
  const partBanner = (kind: 'league' | 'app') => {
    const app = kind === 'app';
    const inset = isMobile ? 8 : 12; // the panel's padding
    return (
      <div style={{ margin: `-${inset}px -${inset}px 0`, borderRadius: '22px 22px 0 0', padding: isMobile ? '14px 18px 13px' : '16px 22px 15px', background: app ? 'linear-gradient(135deg, #0f2744 0%, #173b63 100%)' : 'linear-gradient(135deg, #1d8fe0 0%, #4cb4f5 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: isMobile ? 17 : 19, fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#fff' }}>
          {app ? <ShieldCheck size={isMobile ? 18 : 20} color="#7cc4ff" /> : <Flag size={isMobile ? 18 : 20} color="#fff" />}
          {app ? 'App admin' : 'Your league'}
        </div>
        <div style={{ fontSize: isMobile ? 12.5 : 13.5, fontWeight: 600, color: app ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.92)', marginTop: 2 }}>
          {app ? 'Affects every league · only you see this' : 'Settings for just this league'}
        </div>
      </div>
    );
  };
  const openMembers = () => { setCommissionerRosterMemberId(null); setCommissionerMemberSearch(''); setShowAddMemberForm(false); setCommissionerConsoleView('members'); setMemberTableScrolled(false); setMemberTableOffset(false);
    // Open at the top (header, search) wherever the hub was scrolled to; wait a frame so the new view has rendered.
    requestAnimationFrame(() => resetViewAfterMainTabChange());
  };
  const openPoolTool = (key: 'tiebreak' | 'roundLeader' | 'markStatus') => { setPoolToolConfirm(null); setPoolToolModal(key); };
  const openPoolLock = () => {
    const current = effectiveLockTime(lockTimeOverrides[entriesTournamentId], currentTournamentMeta(entriesTournamentId)?.lockAtUtc);
    setPoolLockInput(current ? utcToCentralInput(current) : '');
    setPoolLockMsg('');
    setPoolLockModalOpen(true);
  };
  const seasonNow = pool?.poolSeason;
  // Tournaments this season: which majors the league plays (see SeasonEventsModal).
  const playedNow = seasonNow ? playedTournaments(pool?.seasonEvents, seasonNow) : [];
  const skippedNames = seasonNow ? TOURNAMENTS.filter((t) => !playedNow.includes(t.id)).map((t) => t.name) : [];
  // The next event's tools have nothing to do when the league isn't playing it.
  const nextSkipped = p.entriesExclusion ? `${eventName(entriesTournamentId, true)} isn't in your season` : null;
  const seasonPoolNow = seasonNow ? pool?.seasonPools?.[seasonNow] : undefined;
  // Live status under the This Week / Season Setup rows, so the hub answers "where am I?" at a glance.
  const weekFee = pool?.entryFees?.[entriesTournamentId] ?? 0;
  const weekInfo = pool?.payoutInfo?.[entriesTournamentId];
  const weekPayouts = pool?.payouts?.[entriesTournamentId];
  // The commissioner's own entry is in the pot but doesn't owe a fee, so it's left out of "X of Y paid".
  const leagueOwnerId = pool?.commissioners?.[0]?.id ?? null;
  const weekOwing = (weekInfo?.entrants ?? []).filter((id) => id !== leagueOwnerId);
  const weekPayments = pool?.entryPayments?.[entriesTournamentId] ?? {};
  const weekPaid = weekOwing.filter((id) => weekPayments[id]).length;
  const feeTrackerSub = !weekFee ? 'No entry fee set yet' : weekOwing.length ? `${weekPaid} of ${weekOwing.length} paid` : 'Who has paid their entry fee';
  const payoutsSub = weekPayouts && weekPayouts.first > 0
    ? `1st ${'$'}${weekPayouts.first} · 2nd ${'$'}${weekPayouts.second} · 3rd ${'$'}${weekPayouts.third}`
    : pool?.payoutPlan ? 'How the pot is split' : 'Set how the pot is split';
  const weekPickedCount = new Set(commissionerMembers.flatMap((m) => m.rosters[entriesTournamentId] ?? [])).size;
  // Golfers picked for this week's tournament, most picked first (Pick Popularity).
  const popularityRows = (() => {
    const counts = new Map<number, number>();
    for (const member of commissionerMembers) {
      for (const pid of member.rosters[entriesTournamentId] ?? []) counts.set(pid, (counts.get(pid) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([pid, count]) => ({ player: playersById[pid], count }))
      .filter((r): r is { player: (typeof playersById)[number]; count: number } => !!r.player)
      .sort((a, b) => b.count - a.count || a.player.name.localeCompare(b.player.name));
  })();
  // For commissioners, Pick Submissions / Pick Popularity live under "This Week" and open in a pop-up
  // styled like the app's other pop-ups (tournament-colored header, logo, close button). Anyone else
  // on this screen still sees them as cards.
  const weekPopupView = () => {
    if (!isCommissioner || !weekPanel) return null;
    const close = () => setWeekPanel(null);
    const total = submittedCommissionerMembers.length + pendingCommissionerMembers.length;
    const sortChip = (label: string, onClick: () => void) => (
      <button type="button" onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#fff', border: '1px solid #d7e0e8', borderRadius: 999, padding: '2px 8px', cursor: 'pointer', fontSize: 11, fontWeight: 700, color: '#4b5d70', flexShrink: 0, whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
        <ArrowUpDown size={11} /> {label}
      </button>
    );
    // Top of the body: the tournament in its tab font, and the count on the right.
    const eventLine = (stat: ReactNode) => (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        {p.isFounderPool && TOURNAMENT_TAB_LOGOS[entriesTournamentId] ? (
          <TournamentWordmark id={entriesTournamentId} alt={entriesTournament.name} width={isMobile ? 150 : 190} height={isMobile ? 34 : 42} />
        ) : (
          <TournamentNameText id={entriesTournamentId} size={isMobile ? 21 : 24} />
        )}
        <span style={{ fontSize: 12.5, fontWeight: 800, color: '#36485a', background: '#eef3f8', borderRadius: 999, padding: '4px 10px', whiteSpace: 'nowrap' }}>{stat}</span>
      </div>
    );
    const column: CSSProperties = { flex: '1 1 0', minWidth: 0, border: '1px solid #d7e0e8', borderRadius: 14, padding: isMobile ? 10 : 14, background: '#f8fbfd', display: 'grid', gap: 6, alignContent: 'start' };
    const columnHead = (label: string, n: number, tone: { bg: string; fg: string }, chip: ReactNode) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2, minWidth: 0 }}>
        <span style={{ fontSize: isMobile ? 13 : 15, fontWeight: 900, color: '#0f1720', whiteSpace: 'nowrap' }}>{label}</span>
        <span style={{ fontSize: 11.5, fontWeight: 800, color: tone.fg, background: tone.bg, borderRadius: 999, padding: '1px 7px', lineHeight: 1.45 }}>{n}</span>
        <span style={{ marginLeft: 'auto' }}>{chip}</span>
      </div>
    );
    const chipRow: CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, width: '100%', boxSizing: 'border-box', borderRadius: 9, background: '#fff', border: '1px solid #e6edf2', padding: isMobile ? '7px 8px' : '9px 12px', color: '#0f1720', fontWeight: 700, fontSize: isMobile ? 12.5 : 14, textAlign: 'left', fontFamily: 'inherit' };
    const ellipsis: CSSProperties = { minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
    let title: string;
    let body: ReactNode;
    if (weekPanel === 'submissions') {
      title = 'Pick Submissions';
      const pct = total ? Math.round((submittedCommissionerMembers.length / total) * 100) : 0;
      const pending = pendingSort === 'az' ? pendingCommissionerMembers : [...pendingCommissionerMembers].reverse();
      body = (
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'grid', gap: 8 }}>
            {eventLine(`${submittedCommissionerMembers.length} of ${total} in`)}
            <div style={{ height: 6, borderRadius: 999, background: '#eef2f6', overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: entriesTournamentSolid, borderRadius: 999 }} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: isMobile ? 8 : 14 }}>
            <div style={column}>
              {columnHead('Submitted', submittedCommissionerMembers.length, { bg: '#e3f1e8', fg: '#1f6b40' }, submittedCommissionerMembers.length > 1 ? sortChip(commissionerPicksSort === 'alpha' ? 'A–Z' : 'Newest', () => setCommissionerPicksSort((v) => (v === 'alpha' ? 'newest' : 'alpha'))) : null)}
              {submittedCommissionerMembers.length ? submittedCommissionerMembers.map((m) => (
                <button key={`submitted-${m.id}`} type="button" onClick={() => setSubmittedRosterMemberId(m.id)} style={{ ...chipRow, cursor: 'pointer' }}>
                  <span style={ellipsis}>{m.displayName}</span>
                  <ChevronRight size={14} color="#9aa9b6" style={{ flexShrink: 0 }} />
                </button>
              )) : <div style={{ fontSize: 12.5, color: '#5f6f7c', padding: '4px 2px' }}>No one yet.</div>}
            </div>
            <div style={column}>
              {columnHead('Still need', pendingCommissionerMembers.length, pendingCommissionerMembers.length ? { bg: '#fbeedd', fg: '#9a5212' } : { bg: '#eef2f6', fg: '#5b6b79' }, pendingCommissionerMembers.length > 1 ? sortChip(pendingSort === 'az' ? 'A–Z' : 'Z–A', () => setPendingSort((v) => (v === 'az' ? 'za' : 'az'))) : null)}
              {pending.length ? pending.map((m) => (
                <div key={`pending-${m.id}`} style={chipRow}>
                  <span style={ellipsis}>{m.displayName}</span>
                </div>
              )) : <div style={{ fontSize: 12.5, color: '#5f6f7c', padding: '4px 2px' }}>Everyone&apos;s in.</div>}
            </div>
          </div>
          {submittedCommissionerMembers.length ? <div style={{ fontSize: 12, color: '#5f6f7c' }}>Tap a submitted name to see their picks.</div> : null}
        </div>
      );
    } else {
      title = 'Pick Popularity';
      const teams = submittedCommissionerMembers.length;
      const maxCount = popularityRows[0]?.count ?? 0;
      body = (
        <div style={{ display: 'grid', gap: 12 }}>
          {eventLine(popularityRows.length ? `${popularityRows.length} golfer${popularityRows.length === 1 ? '' : 's'} · ${teams} team${teams === 1 ? '' : 's'}` : 'No picks yet')}
          {popularityRows.length ? (
            <>
              <div style={{ border: '1px solid #e6edf2', borderRadius: 14, overflow: 'hidden' }}>
                {popularityRows.map(({ player, count }, index) => (
                  <div key={`pop-${player.id}`} style={{ display: 'grid', gridTemplateColumns: isMobile ? '16px 28px minmax(0, 1fr) 64px 20px' : '20px 30px minmax(0, 1fr) 160px 26px', alignItems: 'center', gap: isMobile ? 8 : 10, padding: isMobile ? '7px 10px' : '8px 14px', background: index % 2 ? '#fbfcfe' : '#fff', borderTop: index ? '1px solid #eef2f6' : 'none' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 800, color: '#9aa9b6', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{index + 1}</span>
                    <img
                      src={playerPhotoSrc(player.name, player.pgaTourId, player.photoUrl)} data-fb={player.photoUrl ?? pgaPhoto(player.pgaTourId)} onError={photoOnError}
                      alt={player.name}
                      onClick={() => openPlayerPopup({ id: player.id, name: player.name, pgaTourId: player.pgaTourId, photoUrl: player.photoUrl, worldRank: player.worldRank })}
                      style={{ width: isMobile ? 28 : 30, height: isMobile ? 28 : 30, borderRadius: '50%', objectFit: 'cover', background: '#f0f4f8', cursor: 'pointer' }}
                    />
                    <button type="button" onClick={() => setPickPopularityPlayer({ id: player.id, name: player.name })} style={{ background: 'none', border: 'none', padding: 0, fontFamily: 'inherit', fontSize: isMobile ? 13 : 14, fontWeight: 700, color: '#0f1720', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'pointer', minWidth: 0 }}>{player.name}</button>
                    <div style={{ background: '#eef2f6', borderRadius: 999, height: 8, overflow: 'hidden' }}>
                      <div style={{ width: `${maxCount > 0 ? Math.max(8, Math.round((count / maxCount) * 100)) : 0}%`, height: '100%', background: entriesTournamentSolid, borderRadius: 999 }} />
                    </div>
                    <span style={{ fontSize: 13.5, fontWeight: 900, color: entriesTournamentSolid, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{count}</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 12, color: '#5f6f7c' }}>Tap a name to see who picked them, or a photo for the golfer card.</div>
            </>
          ) : (
            <div style={{ border: '1px dashed #d7e0e8', borderRadius: 14, padding: '18px 14px', textAlign: 'center', background: '#fafcfd' }}>
              <BarChart3 size={22} color={entriesTournamentSolid} style={{ marginBottom: 6 }} />
              <div style={{ fontSize: 13.5, color: '#5b6b79', lineHeight: 1.5 }}>Once members submit their picks, the most-picked golfers show here.</div>
            </div>
          )}
        </div>
      );
    }
    const header = (
      <div style={{ background: entriesTournamentSolid, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <div style={{ color: '#fff', fontSize: 18, fontWeight: 900, minWidth: 0 }}>{title}</div>
        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
          {p.isFounderPool ? <FounderPopupLogo id={entriesTournamentId} isMobile={isMobile} /> : <GmpBadge height={34} />}
        </div>
        <button type="button" aria-label="Close" onClick={close} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', fontSize: 15, flexShrink: 0 }}>&#10005;</button>
      </div>
    );
    return (
      <div onClick={close} style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: isMobile ? 10 : 16, zIndex: 120 }}>
        <div onClick={(e) => e.stopPropagation()} style={{ width: isMobile ? 'calc(100vw - 20px)' : 'min(640px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 40px - var(--safe-y))', background: '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(9,34,51,0.35)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {header}
          <div style={{ padding: isMobile ? 12 : 18, overflowY: 'auto', minHeight: 0 }}>{body}</div>
        </div>
      </div>
    );
  };
  const feeText = weekFee ? `${'$'}${weekFee} per tournament` : 'No fee set yet';
  const entryFeesSub = pool?.venmoEnabled !== false && pool?.venmo ? `${feeText} · pay ${formatVenmo(pool.venmo.handle)}` : feeText;
  return (
    <main style={{ marginTop: isMobile ? 12 : 24, display: 'grid', gap: isMobile ? 12 : 20 }}>
            {commissionerConsoleView === 'dashboard' ? (
              <>
              {/* App admin: everything for their own league sits in a light-blue panel under its own
                  banner, like the navy "App admin" panel below. Commissioners see no panel. */}
              {/* App admin only: switch the founder league between its own look and the one every
                  other league sees. This device only; nothing about the league changes. */}
              {isAppAdmin && p.inFounderLeague ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={p.standardLook}
                  onClick={p.toggleStandardLook}
                  style={{ width: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 12, padding: isMobile ? '10px 12px' : '12px 16px', marginBottom: isMobile ? 10 : 16, borderRadius: 18, border: '1px solid #d7e0e8', background: '#fff', boxShadow: '0 8px 20px rgba(9,34,51,0.06)', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                >
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: p.standardLook ? entriesTournamentBg : 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Eye size={17} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 14.5, fontWeight: 800, color: '#0f1720' }}>See it as other leagues do</span>
                    <span style={{ display: 'block', fontSize: 12, color: '#5f6f7c', marginTop: 1 }}>{p.standardLook ? 'On: the look every other league has' : 'Off: the founder league look'}</span>
                  </span>
                  <span style={{ width: 46, height: 28, borderRadius: 999, background: p.standardLook ? '#2c9a5a' : '#cfd8e2', position: 'relative', flexShrink: 0, transition: 'background 0.15s' }}>
                    <span style={{ position: 'absolute', top: 3, left: p.standardLook ? 21 : 3, width: 22, height: 22, borderRadius: 999, background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.25)', transition: 'left 0.15s' }} />
                  </span>
                </button>
              ) : null}
              <div style={isAppAdmin ? { background: '#e7f4fe', border: '1.5px solid #9fd0f5', borderRadius: 24, padding: isMobile ? 8 : 12, display: 'grid', gap: isMobile ? 10 : 16 } : { display: 'contents' }}>
              {isAppAdmin ? partBanner('league') : null}
              {pool ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 12, background: '#fff', border: '1px solid #dbe5ef', borderRadius: 16, padding: isMobile ? '10px 10px 10px 12px' : '12px 14px', boxShadow: '0 6px 18px rgba(23,59,99,0.08)' }}>
                  <div style={{ width: isMobile ? 36 : 40, height: isMobile ? 36 : 40, borderRadius: 11, background: 'linear-gradient(135deg, #e8f1fb 0%, #d6e6f7 100%)', color: '#173b63', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Trophy size={isMobile ? 18 : 20} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#627280' }}>Viewing league</div>
                    <div style={{ marginTop: 1, fontSize: isMobile ? 16 : 17, fontWeight: 900, color: '#173b63', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pool.name}</div>
                  </div>
                  {/* Leagues: switch, invite (code and link), join, create, and Delete League. */}
                  <TipSpot id="commish-invite" when={isCommissioner && !isAppAdmin} style={{ flexShrink: 0 }}>
                    <button type="button" onClick={() => setLeagueModalOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, background: '#173b63', color: '#fff', border: 'none', borderRadius: 999, padding: isMobile ? '8px 13px' : '9px 15px', fontWeight: 800, fontSize: isMobile ? 13 : 14, cursor: 'pointer', boxShadow: '0 4px 10px rgba(23,59,99,0.22)' }}>
                      <Layers size={15} />
                      Leagues
                    </button>
                  </TipSpot>
                </div>
              ) : null}
              {pool?.role === 'commissioner' && !isAppAdmin ? (
                <TipSpot id="commish-guide" style={{ display: 'grid' }}>
                  <button
                    type="button"
                    onClick={() => setGuideOpen(true)}
                    style={{ width: '100%', textAlign: 'left', border: 'none', borderRadius: 16, padding: isMobile ? '13px 14px' : '16px 18px', background: 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 10px 24px rgba(23,59,99,0.25)' }}
                  >
                    <div style={{ width: isMobile ? 36 : 42, height: isMobile ? 36 : 42, borderRadius: 11, background: 'rgba(255,255,255,0.16)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <BookOpen size={isMobile ? 19 : 22} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: isMobile ? 15 : 16, fontWeight: 900 }}>
                        Commissioner Guide</div>
                      <div style={{ marginTop: 2, fontSize: isMobile ? 12 : 13, color: 'rgba(255,255,255,0.82)' }}>
                        How a season runs, start to finish
                      </div>
                    </div>
                    <ChevronRight size={18} style={{ flexShrink: 0, opacity: 0.8 }} />
                  </button>
                </TipSpot>
              ) : null}
              {/* A co-commissioner: who owns the league (the setup checklist is the commissioner's). */}
              {isCommissioner && pool?.coCommissioner && !isAppAdmin ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#fff', border: '1px solid #d7e0e8', borderRadius: 16, padding: isMobile ? '12px 14px' : '14px 18px' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 11, background: '#e3edf8', color: '#2d5e94', display: 'grid', placeItems: 'center', flexShrink: 0 }}><ShieldCheck size={19} /></div>
                  <div style={{ minWidth: 0, fontSize: 13.5, color: '#31424f', lineHeight: 1.45 }}>
                    <b style={{ color: '#0f1720' }}>You&apos;re a co-commissioner.</b> {pool.commissioners?.[0]?.name ?? 'The commissioner'} is the commissioner: entry fees go to them, and only they can mark fees paid, change how members pay, pay winners, hand over the league, buy passes or delete it. You pay your entry fee like everyone else.
                  </div>
                </div>
              ) : null}
              {isCommissioner && pool && !isAppAdmin && !pool.coCommissioner ? (
                <AdminSetupCard
                  pool={pool}
                  isMobile={isMobile}
                  onRenew={() => setPaywallMode({ kind: 'renew', leagueId: pool.id, leagueName: pool.name, memberCount: pool.memberCount ?? 0 })}
                  onSeasonPool={() => setSeasonSettingsOpen(true)}
                  onNoSeasonPool={answerNoSeasonPool}
                  onEntryFees={() => setEntryFeesOpen(true)}
                  onPayouts={() => setPayoutPlanOpen(true)}
                  onInvite={() => setLeagueModalOpen(true)}
                  onTournaments={() => setSeasonEventsOpen(true)}
                />
              ) : null}


            {/* ── Pool Lock Time modal ─────────────────────────────────────── */}
            {poolLockModalOpen && (
              <div
                onClick={() => setPoolLockModalOpen(false)}
                style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 900 }}
              >
                <div onClick={(e) => e.stopPropagation()} style={{ width: 'min(430px, calc(100vw - 32px))', background: '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(9,34,51,0.35)', overflow: 'hidden' }}>
                  <div style={{ background: entriesTournamentSolid, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ color: '#fff', fontSize: 16, fontWeight: 900 }}>Pool Lock Time</div>
                    {/* The event's white tournament lettering in the founder league; the Golf Majors Pool badge
                        in every other league (and with "See it as other leagues do" on). */}
                    <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
                      {p.isFounderPool ? <FounderPopupLogo id={entriesTournamentId} isMobile={isMobile} /> : <GmpBadge height={34} />}
                    </div>
                    <button onClick={() => setPoolLockModalOpen(false)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', fontSize: 15, flexShrink: 0 }}>&#10005;</button>
                  </div>
                  <div style={{ padding: 20, display: 'grid', gap: 12 }}>
                    <div style={{ fontSize: 13, color: '#5b6b79', lineHeight: 1.5 }}>
                      Round 1 first tee time for <b>{entriesTournament.name}</b>, in <b>Central time</b>. At exactly this moment picks lock and the standings switch to the live leaderboard.
                    </div>
                    {(() => {
                      const scheduledIso = currentTournamentMeta(entriesTournamentId)?.lockAtUtc;
                      const overrideIso = effectiveLockTime(lockTimeOverrides[entriesTournamentId], scheduledIso) === scheduledIso ? undefined : lockTimeOverrides[entriesTournamentId];
                      const effective = overrideIso ?? scheduledIso;
                      if (!effective) return null;
                      const label = new Date(effective).toLocaleString('en-US', { timeZone: 'America/Chicago', weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
                      return (
                        <div style={{ border: '1.5px solid #d1dae3', borderRadius: 10, padding: '10px 12px', background: '#f4f7fa', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', boxSizing: 'border-box' }}>
                          <div>
                            <div style={{ fontSize: 10, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79', letterSpacing: '0.06em' }}>Current lock time</div>
                            <div style={{ fontSize: isMobile ? 13 : 14, fontWeight: 800, color: '#0f1720', marginTop: 2 }}>{label} CST</div>
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 800, borderRadius: 999, padding: '4px 10px', background: overrideIso ? '#15803d' : '#1e4d8c', color: '#ffffff', flexShrink: 0, whiteSpace: 'nowrap' }}>{overrideIso ? 'Set Manually' : 'Auto set'}</span>
                        </div>
                      );
                    })()}
                    <label style={{ display: 'grid', gap: 6 }}>
                      <span style={{ fontSize: 10, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79', letterSpacing: '0.06em' }}>Set a new lock time (Central)</span>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="datetime-local"
                          value={poolLockInput}
                          onChange={(e) => setPoolLockInput(e.target.value)}
                          style={{ border: '1.5px solid #d1dae3', borderRadius: 10, padding: '10px 40px 10px 12px', fontSize: 14, fontWeight: 600, color: '#0f1720', width: '100%', boxSizing: 'border-box', minWidth: 0, minHeight: 44, background: '#fff', WebkitAppearance: 'none', appearance: 'none', textAlign: 'left' }}
                        />
                        {/* iOS renders no picker affordance — overlay a calendar icon so the box reads as tappable */}
                        {isMobile && (
                          <Calendar size={18} color="#5b6b79" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                        )}
                      </div>
                    </label>
                    <button
                      onClick={() => void savePoolLockTime(false)}
                      disabled={!canManagePool || poolLockBusy || !poolLockInput}
                      style={{ border: 'none', borderRadius: 12, padding: '12px 16px', background: entriesTournamentSolid, color: '#fff', fontWeight: 900, cursor: (!canManagePool || poolLockBusy || !poolLockInput) ? 'not-allowed' : 'pointer', opacity: (!canManagePool || poolLockBusy || !poolLockInput) ? 0.5 : 1 }}
                    >
                      Save lock time
                    </button>
                    {lockTimeOverrides[entriesTournamentId] && (
                      <button
                        onClick={() => void savePoolLockTime(true)}
                        disabled={!canManagePool || poolLockBusy}
                        style={{ border: '1.5px solid #d1dae3', borderRadius: 12, padding: '11px 16px', background: '#fff', color: '#374151', fontWeight: 700, cursor: (!canManagePool || poolLockBusy) ? 'not-allowed' : 'pointer', opacity: (!canManagePool || poolLockBusy) ? 0.5 : 1 }}
                      >
                        Clear — use automatic schedule
                      </button>
                    )}
                    {poolLockMsg && (
                      <div style={{ fontSize: 13, fontWeight: 600, color: poolLockMsg.startsWith('Saved') || poolLockMsg.startsWith('Cleared') ? '#16a34a' : '#dc2626' }}>{poolLockMsg}</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* League tools, grouped in the order a season runs. */}
            {isCommissioner ? (
              <>
                {/* This week first: what a commissioner does every tournament (check payouts, collect fees,
                    send the week's text, watch picks come in, pay winners). */}
                {toolGroup(
                  <>This Week{TOURNAMENT_TAB_LOGOS[entriesTournamentId] ? (p.isFounderPool ? (FOUNDER_TAB_FULL_LOGOS[entriesTournamentId]
                    // Founder league: the same full logo as the tournament tab (The Players' golfer, The Open's jug).
                    ? <img src={FOUNDER_TAB_FULL_LOGOS[entriesTournamentId]} alt={entriesTournament.name} style={{ display: 'block', height: entriesTournamentId === 'open' ? 36 : 33, width: 'auto', margin: entriesTournamentId === 'open' ? '-6px 0' : '-7.5px 0',
                      // The Players' lettering sits below the logo's middle (the golfer rises above it), so lift it onto the "This Week" baseline (33px tall makes its capitals match).
                      transform: entriesTournamentId === 'players' ? 'translateY(-2.5px)' : undefined }} />
                    : <TournamentWordmark id={entriesTournamentId} alt={entriesTournament.name} width={110} height={26} />) : <TournamentNameText id={entriesTournamentId} size={17} />) : null}</>,
                  [
                    { key: 'payouts', title: 'Payouts', sub: payoutsSub, Icon: Trophy, open: () => setPayoutPlanOpen(true), tip: 'commish-payouts' },
                    { key: 'feeTracker', title: 'Entry Fee Tracker', sub: nextSkipped ?? feeTrackerSub, Icon: CheckCircle2, open: () => (nextSkipped ? setSeasonEventsOpen(true) : setFeeTrackerOpen(true)), tip: 'commish-tracker' },
                    { key: 'message', title: 'Message Your Pool', sub: nextSkipped ?? 'Ready-to-send group text: lock time, fee, link', Icon: MessageSquareText, open: () => (nextSkipped ? setSeasonEventsOpen(true) : setPoolMessageOpen(true)), tip: 'commish-message' },
                    { key: 'submissions', title: 'Pick Submissions', sub: `${submittedCommissionerMembers.length} submitted · ${pendingCommissionerMembers.length} still need`, Icon: ClipboardList, open: () => { setSubmissionsOpen(true); setWeekPanel('submissions'); } },
                    { key: 'popularity', title: 'Pick Popularity', sub: weekPickedCount > 0 ? `${weekPickedCount} golfer${weekPickedCount === 1 ? '' : 's'} picked · most picked first` : 'No picks submitted yet', Icon: BarChart3, open: () => { setPickPopularityOpen(true); setWeekPanel('popularity'); } },
                    ...(pool?.coCommissioner ? [] : [{ key: 'payWinners', title: 'Pay Winners', sub: pool?.venmoEnabled === false ? 'Mark winners paid once final' : <>Send winnings on <VenmoMark tone="blue" /> once final</>, Icon: Send, open: () => setPayWinnersOpen(true) }]),
                  ],
                  undefined,
                  'This Week',
                )}
              </>
            ) : pool ? null : (
              // (With a league, the "Leagues" button on the Viewing league card opens this.)
              toolGroup('Leagues', [
                { key: 'invite', title: 'Leagues', sub: 'Switch, join, create or invite', Icon: Layers, open: () => setLeagueModalOpen(true) },
              ])
            )}

            {seasonEventsOpen ? <SeasonEventsModal p={p} onClose={() => setSeasonEventsOpen(false)} /> : null}

            {/* ── Tool modal (centered) ─────────────────────────────────── */}
            {poolToolModal !== null && (
              <div
                onClick={() => { setPoolToolModal(null); setPoolToolConfirm(null); }}
                style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 900 }}
              >
                <div onClick={(e) => e.stopPropagation()} style={{ width: 'min(460px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 40px - var(--safe-y))', overflowY: 'auto', background: '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(9,34,51,0.35)' }}>
                  <div style={{ background: entriesTournamentSolid, borderRadius: '18px 18px 0 0', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ color: '#fff', fontSize: 16, fontWeight: 900, minWidth: 0 }}>
                      {poolToolModal === 'payouts' ? 'Tournament Payouts' : poolToolModal === 'tiebreak' ? 'Tiebreak Score' : poolToolModal === 'roundLeader' ? 'Round Leader Tools' : 'Mark WD / DQ / MDF'}
                    </div>
                    {/* The event's white tournament lettering in the founder league; the Golf Majors Pool badge
                        in every other league (and with "See it as other leagues do" on). */}
                    <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
                      {p.isFounderPool ? <FounderPopupLogo id={tournament.id} isMobile={isMobile} /> : <GmpBadge height={34} />}
                    </div>
                    <button onClick={() => { setPoolToolModal(null); setPoolToolConfirm(null); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', fontSize: 15, flexShrink: 0 }}>&#10005;</button>
                  </div>
                  <div style={{ padding: 20, display: 'grid', gap: 14 }}>

                    {poolToolModal === 'tiebreak' && (
                      <>
                        <div style={{ fontSize: 13, color: '#5b6b79', lineHeight: 1.5 }}>Tiebreak resolves automatically once the tournament ends. Use this override only if the winner isn&apos;t in the player pool. It applies to every league.</div>
                        {commissionerAutoDetected != null ? (
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#166534', background: '#dcfce7', borderRadius: 8, padding: '8px 12px' }}>Auto-detected: {commissionerAutoDetected} strokes</div>
                        ) : commissionerTournamentWinnerScore != null ? (
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', background: '#dbeafe', borderRadius: 8, padding: '8px 12px' }}>Manual override active: {commissionerTournamentWinnerScore} strokes</div>
                        ) : null}
                        <label style={{ display: 'grid', gap: 6 }}>
                          <span style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79' }}>{tiebreakResolved != null ? 'Override score' : 'Total strokes (e.g. 274)'}</span>
                          <input type="number" min="200" max="400" step="1" value={winnerScoreInput} onChange={(e) => setWinnerScoreInput(e.target.value)} placeholder="e.g. 274" style={fieldStyle()} />
                        </label>
                        <button
                          onClick={() => {
                            const score = Number(winnerScoreInput);
                            if (!Number.isFinite(score) || score < 200 || score > 400) { setCommissionerError('Enter a valid total stroke count (200–400).'); return; }
                            setPoolToolConfirm({ title: 'Save winner’s score?', message: `Set the ${commissionerTournamentLabel} tiebreak winner’s score to ${score} strokes for every league?`, confirmLabel: 'Save score', onConfirm: () => { void handleSaveWinnerScore(); setPoolToolModal(null); setPoolToolConfirm(null); } });
                          }}
                          disabled={!canManagePool || commissionerBusy || !winnerScoreInput.trim()}
                          style={{ border: 'none', borderRadius: 12, padding: '12px 16px', background: entriesTournamentSolid, color: '#fff', fontWeight: 900, cursor: (!canManagePool || commissionerBusy || !winnerScoreInput.trim()) ? 'not-allowed' : 'pointer', opacity: (!canManagePool || commissionerBusy || !winnerScoreInput.trim()) ? 0.5 : 1 }}
                        >
                          Save score
                        </button>
                        {(commissionerError || commissionerSuccess) && (
                          <div style={{ fontSize: 13, fontWeight: 600, color: commissionerError ? '#dc2626' : '#16a34a' }}>{commissionerError || commissionerSuccess}</div>
                        )}
                      </>
                    )}

                    {poolToolModal === 'roundLeader' && (
                      <>
                        <div style={{ fontSize: 13, color: '#5b6b79', lineHeight: 1.5 }}>If a round leader was incorrectly captured (e.g. during a suspension), clear it here. It will be re-captured automatically when the round officially ends.</div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {[1, 2, 3].map((rnd) => (
                            <button
                              key={rnd}
                              onClick={() => setPoolToolConfirm({ title: `Clear Round ${rnd} Leader?`, message: `This removes the Round ${rnd} leader bonus for whoever currently holds it. It will be re-captured automatically when the round officially ends.`, confirmLabel: 'Yes, clear', danger: true, onConfirm: () => { void handleClearRoundLeader(rnd); setPoolToolModal(null); setPoolToolConfirm(null); } })}
                              disabled={!canManagePool || clearLeaderBusy}
                              style={{ border: '1.5px solid #dc2626', borderRadius: 10, padding: '10px 14px', background: '#fff', color: '#dc2626', fontWeight: 800, fontSize: 13, cursor: (!canManagePool || clearLeaderBusy) ? 'not-allowed' : 'pointer', opacity: (!canManagePool || clearLeaderBusy) ? 0.5 : 1 }}
                            >
                              Clear round {rnd} leader
                            </button>
                          ))}
                        </div>
                        {clearLeaderMsg && (<div style={{ fontSize: 13, fontWeight: 600, color: clearLeaderMsg.includes('cleared') ? '#16a34a' : '#dc2626' }}>{clearLeaderMsg}</div>)}
                      </>
                    )}

                    {poolToolModal === 'markStatus' && (
                      <>
                        <div style={{ fontSize: 13, color: '#5b6b79', lineHeight: 1.5 }}>Override the API when ESPN hasn&apos;t updated a player&apos;s status. Enter the player name as it appears in the pool (e.g. &quot;Jason Day&quot;). Accents are ignored.</div>
                        <label style={{ display: 'grid', gap: 6 }}>
                          <span style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79' }}>Player name</span>
                          <input type="text" value={playerStatusInput} onChange={(e) => setPlayerStatusInput(e.target.value)} placeholder="e.g. Jason Day" style={fieldStyle()} />
                        </label>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {(['WD', 'DQ', 'MDF'] as const).map((status) => (
                            <button
                              key={status}
                              onClick={() => { const nm = playerStatusInput.trim(); if (!nm) return; const label = status === 'MDF' ? 'MDF (Made Cut, Did Not Finish)' : status; setPoolToolConfirm({ title: `Mark ${status}?`, message: `Mark "${nm}" as ${label} for ${commissionerTournamentLabel}? This overrides the ESPN data immediately.`, confirmLabel: `Mark ${status}`, danger: true, onConfirm: () => { void handleMarkPlayerStatus(status); setPoolToolModal(null); setPoolToolConfirm(null); } }); }}
                              disabled={!canManagePool || playerStatusBusy || !playerStatusInput.trim()}
                              style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: entriesTournamentSolid, color: '#fff', fontWeight: 800, fontSize: 14, cursor: (!canManagePool || playerStatusBusy || !playerStatusInput.trim()) ? 'not-allowed' : 'pointer', opacity: (!canManagePool || playerStatusBusy || !playerStatusInput.trim()) ? 0.5 : 1 }}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                        {playerStatusMsg && (<div style={{ fontSize: 13, fontWeight: 600, color: playerStatusMsg.includes('marked') ? '#16a34a' : '#dc2626' }}>{playerStatusMsg}</div>)}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── Confirmation modal (on top of the tool modal) ───────────── */}
            {poolToolConfirm !== null && (
              <div style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 1100 }} onClick={() => setPoolToolConfirm(null)}>
                <div onClick={(e) => e.stopPropagation()} style={{ width: 'min(360px, calc(100vw - 32px))', background: '#fff', borderRadius: 18, padding: '26px 24px', boxShadow: '0 24px 60px rgba(0,0,0,0.28)', textAlign: 'center' }}>
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#0f1720', marginBottom: 10 }}>{poolToolConfirm.title}</div>
                  <div style={{ fontSize: 13, color: '#5b6b79', lineHeight: 1.55, marginBottom: 22 }}>{poolToolConfirm.message}</div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button onClick={() => setPoolToolConfirm(null)} style={{ flex: 1, padding: '11px 0', borderRadius: 10, border: '1.5px solid #d1dae3', background: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer', color: '#374151' }}>Cancel</button>
                    <button onClick={() => poolToolConfirm.onConfirm()} style={{ flex: 1, padding: '11px 0', borderRadius: 10, border: 'none', background: entriesTournamentSolid, color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>{poolToolConfirm.confirmLabel}</button>
                  </div>
                </div>
              </div>
            )}

            {isCommissioner ? weekPopupView() : (
            <section
              style={{
                background: '#fff',
                borderRadius: 24,
                padding: isMobile ? 14 : 22,
                boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 12, flexWrap: 'wrap', marginBottom: isMobile ? 16 : 22, paddingRight: isCommissioner ? 36 : 0 }}>
                <div style={sectionHeading}>
                  Pick Submissions
                </div>
                {TOURNAMENT_TAB_LOGOS[tournament.id] && (p.isFounderPool ? (
                  <TournamentWordmark id={tournament.id} alt={tournament.name} width={isMobile ? 172 : 240} height={isMobile ? 40 : 52} />
                ) : (
                  <TournamentNameText id={tournament.id} size={isMobile ? 21 : 25} />
                ))}
              </div>
              {(() => {
                const column: CSSProperties = { flex: '1 1 0', minWidth: 0, border: '1px solid #d7e0e8', borderRadius: isMobile ? 12 : 20, padding: isMobile ? 10 : 18, background: '#f8fbfd', display: 'grid', gap: isMobile ? 6 : 12, alignContent: 'start' };
                const header = (label: string, n: number, tone: { bg: string; fg: string }) => (
                  <button
                    type="button"
                    onClick={() => setSubmissionsOpen((v) => !v)}
                    aria-expanded={submissionsOpen}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, textAlign: 'left', width: '100%', minWidth: 0 }}
                  >
                    <span style={{ fontSize: isMobile ? 12 : 16, fontWeight: 900, color: '#0f1720', whiteSpace: 'nowrap' }}>{label}</span>
                    <span style={{ fontSize: isMobile ? 11.5 : 13, fontWeight: 800, color: tone.fg, background: tone.bg, borderRadius: 999, padding: isMobile ? '1px 8px' : '2px 9px', lineHeight: 1.4 }}>{n}</span>
                    <ChevronDown size={isMobile ? 15 : 18} color="#5b6b79" style={{ marginLeft: 'auto', flexShrink: 0, transform: submissionsOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                  </button>
                );
                return (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: isMobile ? 10 : 20 }}>
                    <div style={column}>
                      {header('Submitted', submittedCommissionerMembers.length, { bg: '#e3f1e8', fg: '#1f6b40' })}
                      {submissionsOpen ? (
                        <>
                          <button
                            onClick={() => setCommissionerPicksSort((s) => (s === 'alpha' ? 'newest' : 'alpha'))}
                            style={{ justifySelf: 'start', display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fff', border: '1px solid #d7e0e8', borderRadius: 999, padding: isMobile ? '3px 9px' : '4px 11px', cursor: 'pointer', fontSize: isMobile ? 10.5 : 12, fontWeight: 700, color: '#4b5d70' }}
                          >
                            <ArrowUpDown size={isMobile ? 11 : 13} /> {commissionerPicksSort === 'alpha' ? 'A–Z' : 'Newest'}
                          </button>
                          {submittedCommissionerMembers.length > 0 ? (
                            submittedCommissionerMembers.map((member) => (
                              <button
                                key={`submitted-${member.id}`}
                                onClick={() => setSubmittedRosterMemberId(member.id)}
                                style={{ borderRadius: 10, background: '#fff', border: 'none', padding: isMobile ? '6px 8px' : '12px 14px', color: '#0f1720', fontWeight: 700, fontSize: isMobile ? 12 : 14, textAlign: 'left', cursor: 'pointer', width: '100%' }}
                              >
                                {member.displayName}
                              </button>
                            ))
                          ) : (
                            <div style={{ color: '#5f6f7c', fontSize: isMobile ? 11 : 14 }}>No one has submitted picks yet.</div>
                          )}
                        </>
                      ) : null}
                    </div>
                    <div style={column}>
                      {header('Still Need', pendingCommissionerMembers.length, pendingCommissionerMembers.length > 0 ? { bg: '#fbeedd', fg: '#9a5212' } : { bg: '#eef2f6', fg: '#5b6b79' })}
                      {submissionsOpen ? (
                        pendingCommissionerMembers.length > 0 ? (
                          <>
                          <button
                            onClick={() => setPendingSort((s) => (s === 'az' ? 'za' : 'az'))}
                            style={{ justifySelf: 'start', display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fff', border: '1px solid #d7e0e8', borderRadius: 999, padding: isMobile ? '3px 9px' : '4px 11px', cursor: 'pointer', fontSize: isMobile ? 10.5 : 12, fontWeight: 700, color: '#4b5d70' }}
                          >
                            <ArrowUpDown size={isMobile ? 11 : 13} /> {pendingSort === 'az' ? 'A–Z' : 'Z–A'}
                          </button>
                          {(pendingSort === 'az' ? pendingCommissionerMembers : [...pendingCommissionerMembers].reverse()).map((member) => (
                            <div
                              key={`pending-${member.id}`}
                              style={{ borderRadius: 10, background: '#fff', padding: isMobile ? '6px 8px' : '12px 14px', color: '#0f1720', fontWeight: 700, fontSize: isMobile ? 12 : 14 }}
                            >
                              {member.displayName}
                            </div>
                          ))}
                          </>
                        ) : (
                          <div style={{ color: '#5f6f7c', fontSize: isMobile ? 11 : 14 }}>Everyone has submitted picks.</div>
                        )
                      ) : null}
                    </div>
                  </div>
                );
              })()}
            </section>
            )}

            {isCommissioner ? (
              <>
                {toolGroup('Members', [
                  { key: 'members', title: 'Member Management', sub: 'Everyone in the league, their picks and payments', Icon: Users, open: openMembers },
                  { key: 'invites', title: 'Invites', sub: pool?.joinCode ? `League code ${pool.joinCode} · share the invite link` : 'Share your league code or invite link', Icon: UserPlus, open: () => setLeagueModalOpen(true) },
                  { key: 'announce', title: 'Pool Announcement', sub: 'A pop-up and notification for everyone, any time', Icon: Megaphone, open: () => setAnnouncementOpen(true) },
                ])}
                {/* Set once a season (the setup card above flags anything missing). */}
                {toolGroup('Season Setup', [
                  {
                    key: 'seasonEvents',
                    title: 'Tournaments This Season',
                    sub: skippedNames.length === 0 ? `Playing all 5 majors in ${seasonNow ?? ''}` : `Playing ${playedNow.length} of 5 · not ${skippedNames.join(', ')}`,
                    Icon: Calendar,
                    open: () => setSeasonEventsOpen(true),
                  },
                  { key: 'entryFees', title: pool?.venmoEnabled === false ? 'Entry Fees' : <span>Entry Fees &amp; <VenmoMark tone="blue" /></span>, sub: entryFeesSub, Icon: DollarSign, open: () => setEntryFeesOpen(true), tip: 'commish-fees' },
                  { key: 'season', title: 'Season Pool', sub: seasonPoolNow === undefined ? `Running one in ${seasonNow ?? ''}? Not set yet` : seasonPoolNow.enabled && pool?.seasonFee ? `${seasonNow} buy-in ${'$'}${pool.seasonFee}` : `No season pool in ${seasonNow ?? ''}`, Icon: Award, open: () => setSeasonSettingsOpen(true) },
                ])}
              </>
            ) : null}

            {/* ── Pick Popularity: how many teams picked each player ── */}
            {(() => {
              const counts = new Map<number, number>();
              for (const member of commissionerMembers) {
                for (const pid of member.rosters[entriesTournamentId] ?? []) {
                  counts.set(pid, (counts.get(pid) ?? 0) + 1);
                }
              }
              const rows = [...counts.entries()]
                .map(([pid, count]) => ({ player: playersById[pid], count }))
                .filter((r): r is { player: (typeof playersById)[number]; count: number } => !!r.player)
                .sort((a, b) => b.count - a.count || a.player.name.localeCompare(b.player.name));
              const maxCount = rows[0]?.count ?? 0;
              if (isCommissioner) return null;
              return (
                <section style={{ background: '#fff', borderRadius: 24, padding: isMobile ? 14 : 22, boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)' }}>
                  <button
                    onClick={() => setPickPopularityOpen((v) => !v)}
                    style={{ width: '100%', background: 'none', border: 'none', padding: 0, paddingRight: isCommissioner ? 36 : 0, cursor: isCommissioner ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, textAlign: 'left' }}
                    disabled={isCommissioner}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 12, flexWrap: 'wrap' }}>
                        <div style={sectionHeading}>Pick Popularity</div>
                        {TOURNAMENT_TAB_LOGOS[entriesTournamentId] && (p.isFounderPool ? (
                          <TournamentWordmark id={entriesTournamentId} alt={entriesTournament.name} width={isMobile ? 150 : 200} height={isMobile ? 34 : 44} />
                        ) : (
                          <TournamentNameText id={entriesTournamentId} size={isMobile ? 19 : 23} />
                        ))}
                      </div>
                      <div style={{ marginTop: 2, fontSize: isMobile ? 11 : 12, color: '#627280' }}>
                        {rows.length > 0 ? `${rows.length} player${rows.length === 1 ? '' : 's'} picked across ${submittedCommissionerMembers.length} submitted team${submittedCommissionerMembers.length === 1 ? '' : 's'}` : 'No picks submitted yet'}
                      </div>
                    </div>
                    {isCommissioner ? null : <span style={{ fontSize: 14, color: '#5b6b79', flexShrink: 0 }}>{pickPopularityOpen ? '\u25B2' : '\u25BC'}</span>}
                  </button>
                  {pickPopularityOpen && rows.length > 0 && (
                    <div style={{ marginTop: isMobile ? 12 : 16, display: 'grid', gap: isMobile ? 7 : 8 }}>
                      {rows.map(({ player, count }) => (
                        <div key={`pop-${player.id}`} style={{ display: 'grid', gridTemplateColumns: isMobile ? '24px 108px 1fr 22px' : '28px 170px 1fr 30px', alignItems: 'center', gap: isMobile ? 6 : 10 }}>
                          <img
                            src={playerPhotoSrc(player.name, player.pgaTourId, player.photoUrl)} data-fb={player.photoUrl ?? pgaPhoto(player.pgaTourId)} onError={photoOnError}
                            alt={player.name}
                            onClick={() => openPlayerPopup({ id: player.id, name: player.name, pgaTourId: player.pgaTourId, photoUrl: player.photoUrl, worldRank: player.worldRank })}
                            style={{ width: isMobile ? 24 : 28, height: isMobile ? 24 : 28, borderRadius: '50%', objectFit: 'cover', background: '#f0f4f8', flexShrink: 0, cursor: 'pointer' }}
                          />
                          <span
                            onClick={() => setPickPopularityPlayer({ id: player.id, name: player.name })}
                            style={{ fontSize: isMobile ? 12 : 13, fontWeight: 700, color: '#0f1720', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'pointer' }}
                          >
                            {player.name}
                          </span>
                          <div style={{ background: '#eef2f6', borderRadius: 999, height: isMobile ? 10 : 12, overflow: 'hidden' }}>
                            <div style={{ width: `${maxCount > 0 ? Math.max(6, Math.round((count / maxCount) * 100)) : 0}%`, height: '100%', background: entriesTournamentSolid, borderRadius: 999 }} />
                          </div>
                          <span style={{ fontSize: isMobile ? 12 : 13, fontWeight: 800, color: entriesTournamentSolid, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })()}

            {/* ── Picked-by popup: which entries selected this player ── */}
            {(() => {
              if (!pickPopularityPlayer) return null;
              const pickedBy = commissionerMembers
                .filter((m) => (m.rosters[entriesTournamentId] ?? []).includes(pickPopularityPlayer.id))
                .map((m) => m.displayName)
                .sort((a, b) => a.localeCompare(b));
              return (
                <div
                  onClick={() => setPickPopularityPlayer(null)}
                  style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 150 }}
                >
                  <div onClick={(e) => e.stopPropagation()} style={{ width: 'min(380px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 40px - var(--safe-y))', background: '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(9,34,51,0.35)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <div style={{ background: entriesTournamentSolid, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ color: '#fff', fontSize: 15, fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pickPopularityPlayer.name}</div>
                        </div>
                        {getFlagSrc(pickPopularityPlayer.name) && (() => {
                          // Long names (e.g. Bryson DeChambeau) would push an inline abbreviation off
                          // the edge — stack it under the flag for those; keep it beside the flag
                          // for everyone else. The flag always centers on the name line.
                          const stackedLabel = pickPopularityPlayer.name.length > 14;
                          return (
                            <div style={{ position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                              <img src={getFlagSrc(pickPopularityPlayer.name)} alt={getCountryLabel(pickPopularityPlayer.name)} style={{ width: 26, height: 17, objectFit: 'cover', borderRadius: 3, display: 'block' }} />
                              <span style={stackedLabel
                                ? { position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: 2, fontSize: 9, fontWeight: 800, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.05em', whiteSpace: 'nowrap' }
                                : { fontSize: 11, fontWeight: 800, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}
                              >{getCountryLabel(pickPopularityPlayer.name)}</span>
                            </div>
                          );
                        })()}
                      </div>
                      {TOURNAMENT_TAB_LOGOS[entriesTournamentId] && (
                        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
                          <GmpBadge height={36} />
                        </div>
                      )}
                      <button onClick={() => setPickPopularityPlayer(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', fontSize: 15, flexShrink: 0 }}>&#10005;</button>
                    </div>
                    <div style={{ padding: isMobile ? 14 : 16, display: 'grid', gap: 8, overflowY: 'auto', minHeight: 0 }}>
                      {pickedBy.length > 0 ? pickedBy.map((name) => (
                        <div key={`picked-by-${name}`} style={{ padding: '10px 14px', borderRadius: 12, background: '#f4f7fa', fontSize: 14, fontWeight: 700, color: '#0f1720' }}>
                          {name}
                        </div>
                      )) : (
                        <div style={{ color: '#5f6f7c', fontSize: 13 }}>No entries have this player.</div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* ── Submitted roster popup (player info popup stacks above at z 200) ── */}
            {(() => {
              if (!submittedRosterMemberId) return null;
              const member = commissionerMembers.find((m) => m.id === submittedRosterMemberId);
              if (!member) return null;
              const roster = (member.rosters[entriesTournamentId] ?? [])
                .map((id) => playersById[id])
                .filter(Boolean)
                .sort((a, b) => b.salary - a.salary);
              const leftOver = SALARY_CAP - roster.reduce((sum, p) => sum + p.salary, 0);
              return (
                <div
                  onClick={() => setSubmittedRosterMemberId(null)}
                  style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 150 }}
                >
                  <div onClick={(e) => e.stopPropagation()} style={{ width: 'min(440px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 40px - var(--safe-y))', background: '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(9,34,51,0.35)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <div style={{ background: entriesTournamentSolid, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <div style={{ color: '#fff', fontSize: 16, fontWeight: 900, minWidth: 0 }}>{member.displayName}</div>
                      {TOURNAMENT_TAB_LOGOS[tournament.id] && (
                        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
                          <GmpBadge height={36} />
                        </div>
                      )}
                      <button onClick={() => setSubmittedRosterMemberId(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', fontSize: 15, flexShrink: 0 }}>&#10005;</button>
                    </div>
                    <div style={{ padding: isMobile ? 14 : 18, display: 'grid', gap: 8, overflowY: 'auto', minHeight: 0 }}>
                      {roster.length > 0 ? roster.map((p) => (
                        <div key={p.id} style={{ display: 'flex', alignItems: 'stretch', border: '1px solid #e2e8ef', borderRadius: 12, background: '#f8fbfd', overflow: 'hidden', minHeight: isMobile ? 56 : 62 }}>
                          <div style={{ width: isMobile ? 62 : 70, flexShrink: 0, alignSelf: 'stretch', background: '#fff', overflow: 'hidden', position: 'relative' }}>
                            <img
                              src={playerPhotoSrc(p.name, p.pgaTourId, p.photoUrl)} data-fb={p.photoUrl ?? pgaPhoto(p.pgaTourId)} onError={photoOnError}
                              alt={p.name}
                              className="roster-card-photo"
                              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            />
                          </div>
                          <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: isMobile ? '8px 12px' : '8px 14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                              <span style={{ fontSize: isMobile ? 13 : 14, fontWeight: 800, color: '#0f1720' }}>{p.name}</span>
                              <button onClick={(e) => { e.stopPropagation(); openPlayerPopup({ id: p.id, name: p.name, pgaTourId: p.pgaTourId, photoUrl: p.photoUrl, worldRank: p.worldRank }); }} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: isMobile ? 14 : 15, color: '#607282', lineHeight: 1, touchAction: 'manipulation' }}>&#9432;</button>
                            </div>
                            <span style={{ fontSize: isMobile ? 13 : 14, fontWeight: 800, color: entriesTournamentSolid, flexShrink: 0 }}>${p.salary.toLocaleString()}</span>
                          </div>
                        </div>
                      )) : (
                        <div style={{ color: '#5f6f7c', fontSize: 13 }}>No roster found for this tournament.</div>
                      )}
                      {roster.length > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, borderTop: '1px solid #e2e8ef', paddingTop: 10, marginTop: 2 }}>
                          <span style={{ fontSize: isMobile ? 12 : 13, fontWeight: 800, color: '#5b6b79' }}>Left Over: <span style={{ color: leftOver < 0 ? '#dc2626' : '#16a34a' }}>${leftOver.toLocaleString()}</span></span>
                          <button
                            onClick={() => { commissionerEditReturnRef.current = { view: commissionerConsoleView, memberId: member.id }; setSubmittedRosterMemberId(null); openCommissionerMemberPicks(member.id); }}
                            style={{ border: 'none', borderRadius: 10, padding: '9px 22px', background: entriesTournamentSolid, color: '#fff', fontWeight: 800, fontSize: isMobile ? 13 : 14, cursor: 'pointer' }}
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
            </div>
            {isAppAdmin ? (
              <div style={{ marginTop: isMobile ? 10 : 16, background: '#e4e9f0', border: '1.5px solid #9fb0c4', borderRadius: 24, padding: isMobile ? 8 : 12, display: 'grid', gap: isMobile ? 10 : 16 }}>
                {partBanner('app')}
            <section
              style={{
                background: '#fff',
                borderRadius: 24,
                padding: isMobile ? 14 : '18px 22px',
                boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: isAppAdmin ? (isMobile ? 16 : 22) : 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 12, flexWrap: 'wrap' }}>
                  <div style={sectionHeading}>
                    Pool Status
                  </div>
                </div>
              </div>
              {/* Data source, last sync, lineup lock and picks open/closed are the app admin's to run, so
                  only the app admin sees them. Commissioners read how picks and locking work in the guide. */}
              {isAppAdmin ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: isMobile ? 8 : 14,
                  gridAutoRows: '1fr', // equal-height status boxes
                }}
              >
                <button
                  onClick={isAppAdmin ? handleToggleLineupLock : undefined}
                  disabled={!isAppAdmin || commissionerBusy}
                  style={{
                    border: `1.5px solid ${locked ? '#e7a3a3' : '#a8d3ba'}`,
                    borderRadius: isMobile ? 12 : 18,
                    padding: isMobile ? 10 : 16,
                    background: locked ? '#fbf1f1' : '#f1f8f4',
                    textAlign: 'left',
                    cursor: !isAppAdmin ? 'default' : commissionerBusy ? 'not-allowed' : 'pointer',
                    color: 'inherit',
                  }}
                >
                  <div style={{ fontSize: 11, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79' }}>
                    Lineup lock
                  </div>
                  <div style={{ marginTop: isMobile ? 4 : 8, fontSize: isMobile ? 14 : 18, fontWeight: 800, color: locked ? '#c0271f' : '#1f7a46', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ width: isMobile ? 8 : 9, height: isMobile ? 8 : 9, borderRadius: '50%', background: locked ? '#dc2626' : '#2d7a4f', flexShrink: 0 }} />
                    {locked ? 'Locked' : 'Unlocked'}
                  </div>
                  <div style={{ marginTop: isMobile ? 4 : 8, fontSize: isMobile ? 11 : 13, color: '#5b6b79' }}>
                    {!isAppAdmin
                      ? (locked ? 'Picks are locked for this tournament' : 'Locks automatically at the first tee time')
                      : locked ? 'Tap to unlock roster editing' : 'Tap to lock roster editing'}
                  </div>
                </button>
                <button
                  onClick={isAppAdmin ? handleTogglePicksOpen : undefined}
                  disabled={!isAppAdmin || commissionerBusy}
                  style={{
                    border: `1.5px solid ${pool?.picksOpen?.[selectedTournament] ? '#a8d3ba' : '#e7a3a3'}`,
                    borderRadius: isMobile ? 12 : 18,
                    padding: isMobile ? 10 : 16,
                    background: pool?.picksOpen?.[selectedTournament] ? '#f1f8f4' : '#fbf1f1',
                    textAlign: 'left',
                    cursor: !isAppAdmin ? 'default' : commissionerBusy ? 'not-allowed' : 'pointer',
                    color: 'inherit',
                  }}
                >
                  <div style={{ fontSize: 11, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79' }}>
                    Player picks
                  </div>
                  <div style={{ marginTop: isMobile ? 4 : 8, fontSize: isMobile ? 14 : 18, fontWeight: 800, color: pool?.picksOpen?.[selectedTournament] ? '#1f7a46' : '#c0271f', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ width: isMobile ? 8 : 9, height: isMobile ? 8 : 9, borderRadius: '50%', background: pool?.picksOpen?.[selectedTournament] ? '#2d7a4f' : '#dc2626', flexShrink: 0 }} />
                    {pool?.picksOpen?.[selectedTournament] ? 'Open' : 'Closed'}
                  </div>
                  <div style={{ marginTop: isMobile ? 4 : 8, fontSize: isMobile ? 11 : 13, color: '#5b6b79' }}>
                    {!isAppAdmin
                      ? (pool?.picksOpen?.[selectedTournament] ? 'Members can make picks now' : 'Opens once the field is set')
                      : pool?.picksOpen?.[selectedTournament] ? 'Tap to hide pick sheet' : 'Tap to show pick sheet'}
                  </div>
                </button>
              </div>
              ) : null}

              {isAppAdmin ? (
              <>
              {/* Standings view — an independent pre-tournament / results toggle for EACH tournament,
                  since these aren't tied to the tab you're viewing. */}
              <div style={{ marginTop: isMobile ? 14 : 20 }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79' }}>
                  Standings view
                </div>
                <div style={{ fontSize: 11.5, color: '#627280', marginTop: 1, marginBottom: isMobile ? 8 : 10 }}>Each tournament on its own · tap to switch</div>
                <div style={isMobile ? { border: '1px solid #e2e9ef', borderRadius: 12, overflow: 'hidden', display: 'grid' } : { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                  {(() => {
                    void preTournamentTick; // re-read module maps when any override changes
                    return TOURNAMENTS.map((t) => {
                      const isPre = shouldShowPreTournamentView(t, new Date(nowTick));
                      const busy = preTournamentBusy === t.id;
                      const logo = TOURNAMENT_TAB_LOGOS[t.id];
                      const index = TOURNAMENTS.indexOf(t);
                      // The tournament the lock and picks boxes above are for: outlined.
                      const current = t.id === tournament.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => savePreTournamentOverride(t.id, !isPre)}
                          disabled={!canManagePool || busy}
                          style={{
                            ...(isMobile
                              ? { border: 'none', borderTop: index ? '1px solid #edf1f5' : 'none', borderRadius: 0, padding: '4px 12px' }
                              : { border: `1.5px solid ${isPre ? '#a9c2e0' : '#d9e2ea'}`, borderRadius: 14, padding: '9px 12px' }),
                            background: isMobile ? (current ? '#f2f7fd' : '#fff') : isPre ? '#eef4fb' : '#f7f9fb',
                            ...(current ? { boxShadow: `inset 0 0 0 2px ${'#2f5f96'}`, borderRadius: isMobile ? 12 : 14, position: 'relative' as const, zIndex: 1 } : {}),
                            textAlign: 'left',
                            cursor: !canManagePool || busy ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <span style={{ width: isMobile ? 86 : 74, height: isMobile ? 40 : 46, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'flex-start' : 'center' }}>
                            {p.isFounderPool && FOUNDER_TAB_FULL_LOGOS[t.id]
                              ? <img src={FOUNDER_TAB_FULL_LOGOS[t.id]} alt={t.name} style={{ display: 'block', maxWidth: '100%', height: t.id === 'open' ? (isMobile ? 34 : 38) : (isMobile ? 28 : 26), objectFit: 'contain' }} />
                              : logo && <TournamentWordmark id={t.id} alt={t.name} width={isMobile ? 86 : 74} height={isMobile ? 32 : 40} />}
                          </span>
                          {isMobile ? (
                            <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999, padding: '5px 11px', fontSize: 12.5, fontWeight: 800, whiteSpace: 'nowrap', background: isPre ? '#eef4fb' : '#f1f4f7', color: isPre ? '#234d80' : '#3a4a58', border: `1px solid ${isPre ? '#a9c2e0' : '#d9e2ea'}` }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: isPre ? '#234d80' : '#94a3b8' }} />
                              {isPre ? 'Pre-tournament' : 'Results'}
                            </span>
                          ) : (
                            <div style={{ minWidth: 0, flex: 1, fontSize: 13, fontWeight: 800, color: isPre ? '#234d80' : '#3a4a58', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: isPre ? '#234d80' : '#94a3b8', flexShrink: 0 }} />
                              {isPre ? 'Pre-tournament' : 'Results'}
                            </div>
                          )}
                        </button>
                      );
                    });
                  })()}
                </div>
              </div>
              </>
              ) : null}

            </section>
                {toolGroup('App admin tools', [
                  { key: 'allLeagues', title: 'All Leagues', sub: 'Every league, its commissioner and plan', Icon: Users, open: () => setAdminLeaguesOpen(true) },
                  { key: 'salary', title: 'Full Field & Salary Pick List', sub: 'Upload full field + salaries + OWGRs', Icon: DollarSign, open: () => {}, href: isNativeApp ? '/commissioner-salary.html' : '/commissioner-salary' },
                  { key: 'lock', title: 'Pool Lock Time', sub: 'Set Round 1 first tee time', Icon: Lock, open: openPoolLock },
                  { key: 'markStatus', title: 'Mark WD / DQ / MDF', sub: "Override a player's status", Icon: AlertCircle, open: () => openPoolTool('markStatus') },
                  { key: 'tiebreak', title: 'Tiebreak Score', sub: 'All leagues · only if the winner’s score didn’t fill in', Icon: Save, open: () => openPoolTool('tiebreak') },
                  { key: 'roundLeader', title: 'Round Leader Tools', sub: 'Clear a mis-captured round leader', Icon: RefreshCw, open: () => openPoolTool('roundLeader') },
                  ...(isCommissioner ? [] : [{ key: 'members', title: 'Member Management', sub: 'Everyone in the league', Icon: Users, open: openMembers }]),
                ])}
              </div>
            ) : null}
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10 }}>
              <a
                href={supportMailto(supportRef)}
                onClick={() => reportSupportTap('Commish Hub')}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, border: '1px solid #cfdbe7', borderRadius: 999, padding: '7px 22px 7px 7px', background: 'linear-gradient(180deg, #ffffff 0%, #f1f6fb 100%)', color: footerInk, fontWeight: 900, fontSize: 15, textDecoration: 'none', boxShadow: footerShadow }}
              >
                <span style={{ width: 32, height: 32, borderRadius: 999, background: footerChip, color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Mail size={15} />
                </span>
                Contact us
              </a>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={authBusy}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, border: '1px solid #cfdbe7', borderRadius: 999, padding: '7px 22px 7px 7px', background: 'linear-gradient(180deg, #ffffff 0%, #f1f6fb 100%)', color: footerInk, fontFamily: 'inherit', fontWeight: 900, fontSize: 15, cursor: authBusy ? 'wait' : 'pointer', opacity: authBusy ? 0.6 : 1, boxShadow: footerShadow }}
              >
                <span style={{ width: 32, height: 32, borderRadius: 999, background: footerChip, color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <LogOut size={15} />
                </span>
                Sign out
              </button>
            </div>
              </>
            ) : commissionerConsoleView === 'members' ? (
            <section
              style={{
                background: '#fff',
                borderRadius: isMobile ? 20 : 24,
                padding: isMobile ? 12 : 22,
                boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)',
                display: 'grid',
                gap: isMobile ? 10 : 18,
              }}
            >
              {/* Banner header, flush with the card's top like the hub's section banners. */}
              <div style={{ margin: isMobile ? '-12px -12px 0' : '-22px -22px 0', borderRadius: isMobile ? '20px 20px 0 0' : '24px 24px 0 0', padding: isMobile ? '12px 14px' : '18px 22px', background: 'linear-gradient(135deg, #1d8fe0 0%, #4cb4f5 100%)', display: 'flex', justifyContent: 'space-between', gap: isMobile ? 10 : 18, alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 14, minWidth: 0 }}>
                  <button
                    onClick={() => { setCommissionerConsoleView('dashboard'); setShowAddMemberForm(false); }}
                    aria-label="Back to Commish Hub"
                    style={{
                      border: '1px solid rgba(255,255,255,0.28)',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.12)',
                      color: '#fff',
                      width: isMobile ? 34 : 44,
                      height: isMobile ? 34 : 44,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <ArrowLeft size={isMobile ? 16 : 20} />
                  </button>
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ margin: 0, fontSize: isMobile ? 18 : 28, fontWeight: 900, color: '#fff', display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
                      <Users size={isMobile ? 18 : 24} color="#fff" /> Member Management
                    </h2>
                    <div style={{ fontSize: isMobile ? 12 : 14, fontWeight: 600, color: 'rgba(255,255,255,0.92)', marginTop: 2 }}>
                      {commissionerMembers.length} active {commissionerMembers.length === 1 ? 'member' : 'members'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => { setCommissionerError(''); setShowAddMemberForm(true); }}
                  style={{
                    border: 'none',
                    borderRadius: 12,
                    padding: isMobile ? '8px 11px' : '12px 18px',
                    background: '#fff',
                    color: '#1667a8',
                    fontWeight: 900,
                    boxShadow: '0 2px 8px rgba(9, 34, 51, 0.18)',
                    fontSize: isMobile ? 12 : 14,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <UserPlus size={isMobile ? 14 : 16} /> Add member
                </button>
              </div>

              {commissionerError ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    borderRadius: 16,
                    background: '#fff5f5',
                    color: '#a61b1b',
                    border: '1px solid #fecaca',
                    padding: '14px 16px',
                  }}
                >
                  <AlertCircle size={18} />
                  <span>{commissionerError}</span>
                </div>
              ) : null}

              {commissionerSuccess ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    borderRadius: 16,
                    background: '#eef4ff',
                    color: '#2f5f96',
                    border: '1px solid #c7d8ee',
                    padding: '14px 16px',
                  }}
                >
                  <CheckCircle2 size={18} />
                  <span>{commissionerSuccess}</span>
                </div>
              ) : null}

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: isMobile ? 8 : 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div
                  style={{
                    minWidth: isMobile ? 0 : 280,
                    maxWidth: isMobile ? 'none' : 420,
                    flex: '1 1 280px',
                    background: '#f8fbfd',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    border: '1px solid #d7e0e8',
                    borderRadius: 12,
                    padding: isMobile ? '9px 11px' : '12px 14px',
                  }}
                >
                  <Search size={isMobile ? 14 : 18} color="#6b7b88" />
                  <input
                    value={commissionerMemberSearch}
                    onChange={(event) => setCommissionerMemberSearch(event.target.value)}
                    placeholder="Search members"
                    style={{ ...fieldStyle(), background: 'transparent', border: 'none', outline: 'none', padding: 0, fontSize: isMobile ? 16 : 15 }}
                  />
                  {/* Always takes its space (hidden while the box is empty) so the box never changes width. */}
                    <button
                      type="button"
                      tabIndex={commissionerMemberSearch ? undefined : -1}
                      aria-hidden={commissionerMemberSearch ? undefined : true}
                      onMouseDown={(e) => { e.preventDefault(); setCommissionerMemberSearch(''); }}
                      style={{ visibility: commissionerMemberSearch ? 'visible' : 'hidden', background: '#9ca3af', border: 'none', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, flexShrink: 0, touchAction: 'manipulation' }}
                      aria-label="Clear search"
                    >
                      <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, lineHeight: 1 }}>✕</span>
                    </button>
                </div>
              </div>

              {/* Venmo column only when the league uses Venmo; tapping a handle opens its editor. */}
              {isMobile && filteredCommissionerMembers.length > 0 ? (
                <div aria-hidden style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5, margin: '-2px 2px -4px', fontSize: 11.5, fontWeight: 700, color: memberTableScrolled ? '#9aa8b4' : '#1667a8', transition: 'color 0.2s' }}>
                  Swipe the table for email{memberVenmoOn ? ', Venmo' : ''} &amp; picks
                  <ChevronRight size={14} className={memberTableScrolled ? undefined : 'mm-nudge'} />
                </div>
              ) : null}
              <div
                onScroll={isMobile ? (e) => { const off = e.currentTarget.scrollLeft > 4; if (off !== memberTableOffset) setMemberTableOffset(off); if (off && !memberTableScrolled) setMemberTableScrolled(true); } : undefined}
                style={{ border: '1px solid #dfe7ee', borderRadius: isMobile ? 14 : 18, overflowX: isMobile ? 'auto' : 'hidden', overflowY: 'hidden', background: '#fff', boxShadow: '0 4px 14px rgba(9, 34, 51, 0.05)' }}
              >
                {/* Rows as wide as all the columns (not just the screen), so their shading and lines run the full width when swiped. */}
                <div style={{ minWidth: '100%', width: isMobile ? 'max-content' : undefined }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: memberGridColumns,
                    gap: isMobile ? 8 : 16,
                    padding: isMobile ? '9px 12px' : '16px 22px',
                    background: '#eef4fa',
                    borderBottom: '1px solid #dfe7ee',
                    alignItems: 'center',
                    color: '#5b6b79',
                    fontSize: isMobile ? 10 : 13,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                  }}
                >
                  {(['displayName', 'email'] as const).map((col) => (
                    <div
                      key={col}
                      style={{
                        display: 'flex',
                        justifyContent: (!isMobile && col === 'email') ? 'center' : 'flex-start',
                        ...(isMobile && col === 'displayName' ? { position: 'sticky', left: 0, background: '#eef4fa', zIndex: 2, alignSelf: 'stretch', alignItems: 'center', margin: '-9px 0 -9px -12px', padding: '9px 0 9px 12px', boxShadow: memberTableOffset ? '10px 0 12px -6px rgba(9, 34, 51, 0.18)' : 'none', transition: 'box-shadow 0.15s' } : {}),
                      }}
                    >
                      <button
                        onClick={() => setCommissionerMemberSort((prev) => ({
                          column: col,
                          direction: prev.column === col && prev.direction === 'asc' ? 'desc' : 'asc',
                        }))}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 4, color: '#5b6b79', fontSize: isMobile ? 10 : 13, fontWeight: 800, textTransform: 'uppercase' }}
                      >
                        {col === 'displayName' ? 'Display Name' : 'Email'}
                        <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1, gap: 1 }}>
                          <span style={{ fontSize: isMobile ? 8 : 10, opacity: commissionerMemberSort.column === col && commissionerMemberSort.direction === 'asc' ? 1 : 0.3 }}>▲</span>
                          <span style={{ fontSize: isMobile ? 8 : 10, opacity: commissionerMemberSort.column === col && commissionerMemberSort.direction === 'desc' ? 1 : 0.3 }}>▼</span>
                        </span>
                      </button>
                    </div>
                  ))}
                  {memberVenmoOn ? (
                    <div style={{ display: 'flex', justifyContent: isMobile ? 'flex-start' : 'center', alignItems: 'center', fontSize: isMobile ? 12 : 15, textTransform: 'none' }}>
                      <VenmoMark tone="blue" />
                    </div>
                  ) : null}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button
                      onClick={() => setCommissionerMemberSort((prev) => ({
                        column: 'tournamentCount',
                        direction: prev.column === 'tournamentCount' && prev.direction === 'asc' ? 'desc' : 'asc',
                      }))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 4, color: '#5b6b79', fontSize: isMobile ? 9 : 13, fontWeight: 800, textTransform: 'uppercase', textAlign: 'center' }}
                    >
                      # of Tourn. Submitted Picks
                      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1, gap: 1 }}>
                        <span style={{ fontSize: isMobile ? 8 : 10, opacity: commissionerMemberSort.column === 'tournamentCount' && commissionerMemberSort.direction === 'asc' ? 1 : 0.3 }}>▲</span>
                        <span style={{ fontSize: isMobile ? 8 : 10, opacity: commissionerMemberSort.column === 'tournamentCount' && commissionerMemberSort.direction === 'desc' ? 1 : 0.3 }}>▼</span>
                      </span>
                    </button>
                  </div>
                  <div style={{ textAlign: 'center', alignSelf: 'stretch', display: 'flex', alignItems: 'center', justifyContent: 'center', ...(isMobile ? { position: 'sticky', right: 0, background: '#eef4fa', zIndex: 2, margin: '-9px -12px -9px 0', padding: '9px 12px 9px 0', boxShadow: '-10px 0 12px -6px rgba(9, 34, 51, 0.18)' } : {}) }}>Edit</div>
                </div>

                {commissionerBusy && commissionerMembers.length === 0 ? (
                  <div style={{ padding: isMobile ? 14 : 24, color: '#5f6f7c', fontSize: isMobile ? 12 : 14 }}>Loading members...</div>
                ) : filteredCommissionerMembers.length === 0 ? (
                  <div style={{ padding: isMobile ? 14 : 24, color: '#5f6f7c', fontSize: isMobile ? 12 : 14 }}>No members matched your search.</div>
                ) : (
                  filteredCommissionerMembers.map((member, rowIndex) => {
                    const rowBg = rowIndex % 2 === 1 ? '#f6f9fc' : '#fff';
                    return (
                    <div
                      key={member.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: memberGridColumns,
                        gap: isMobile ? 8 : 16,
                        padding: isMobile ? '10px 12px' : '16px 22px',
                        borderTop: rowIndex === 0 ? 'none' : '1px solid #eef2f6',
                        background: rowBg,
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ fontSize: isMobile ? 12 : 16, fontWeight: 800, color: '#0f1720', display: 'flex', alignItems: 'center', gap: 6, ...(isMobile ? { position: 'sticky', left: 0, background: rowBg, zIndex: 1, alignSelf: 'stretch', margin: '-10px 0 -10px -12px', padding: '10px 4px 10px 12px', boxShadow: memberTableOffset ? '10px 0 12px -6px rgba(9, 34, 51, 0.18)' : 'none', transition: 'box-shadow 0.15s' } : {}) }}>
                        {member.displayName}
                        {(pool?.commissioners ?? []).some((c) => c.id === member.id) && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#2d5e94', color: '#fff', borderRadius: 4, width: isMobile ? 16 : 20, height: isMobile ? 16 : 20, fontSize: isMobile ? 10 : 12, fontWeight: 900, flexShrink: 0 }}>C</span>
                        )}
                        {(pool?.coCommissioners ?? []).some((c) => c.id === member.id) && (
                          <span title="Co-commissioner" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#e3edf8', color: '#2d5e94', border: '1px solid #b9cfe6', borderRadius: 4, padding: '0 4px', height: isMobile ? 16 : 20, fontSize: isMobile ? 9 : 11, fontWeight: 900, flexShrink: 0 }}>CO</span>
                        )}
                      </div>
                      <div style={{ fontSize: isMobile ? 11 : 15, color: '#31424f', textAlign: isMobile ? 'left' : 'center' }}>{member.email}</div>
                      {memberVenmoOn ? (
                        <button
                          type="button"
                          onClick={() => { openCommissionerMemberModal(member.id); setCommissionerMemberModalView('venmo'); }}
                          title="Edit Venmo"
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: isMobile ? 'left' : 'center', fontSize: isMobile ? 11.5 : 15, fontWeight: member.venmo ? 700 : 600, color: member.venmo ? '#008CFF' : '#9aa8b4', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}
                        >
                          {member.venmo ? formatVenmo(member.venmo) : 'Not set'}
                        </button>
                      ) : null}
                      <div style={{ fontSize: isMobile ? 12 : 16, fontWeight: 700, color: '#0f1720', textAlign: 'center' }}>
                        {TOURNAMENTS.filter((event) => (member.rosters[event.id] ?? []).length > 0).length}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'center', alignSelf: 'stretch', alignItems: 'center', ...(isMobile ? { position: 'sticky', right: 0, background: rowBg, zIndex: 1, margin: '-10px -12px -10px 0', padding: '10px 12px 10px 0', boxShadow: '-10px 0 12px -6px rgba(9, 34, 51, 0.18)' } : {}) }}>
                        <button
                          onClick={() => openCommissionerMemberModal(member.id)}
                          style={{
                            border: '1px solid #d7e0e8',
                            borderRadius: isMobile ? 10 : 14,
                            background: '#fff',
                            width: isMobile ? 34 : 48,
                            height: isMobile ? 34 : 48,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Pencil size={isMobile ? 13 : 18} />
                        </button>
                      </div>
                    </div>
                    );
                  })
                )}
                </div>
              </div>
            </section>
            ) : commissionerConsoleView === 'member-picks' ? (
            <section
              style={{
                background: entriesTournamentId === 'open' ? '#F4BC41' : '#fff',
                borderRadius: 24,
                padding: 22,
                boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)',
                display: 'grid',
                gap: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button
                  onClick={() => {
                    const ret = commissionerEditReturnRef.current;
                    commissionerEditReturnRef.current = null;
                    setCommissionerConsoleView(ret ? ret.view : 'members');
                    if (ret) setSubmittedRosterMemberId(ret.memberId);
                    setCommissionerRosterMemberId(null);
                  }}
                  style={{
                    border: entriesTournamentId === 'open' ? 'none' : '1px solid #d7e0e8',
                    borderRadius: 999,
                    background: entriesTournamentId === 'open' ? headerSolid : '#fff',
                    color: entriesTournamentId === 'open' ? '#ffffff' : '#0f1720',
                    width: 44,
                    height: 44,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ArrowLeft size={20} />
                </button>
                <h2 style={{ margin: 0, fontSize: isMobile ? 18 : 28, color: '#0f1720' }}>
                  Pick Sheet for {commissionerRosterMember?.displayName ?? 'Member'}
                </h2>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile || p.stackColumns ? 'minmax(0, 1fr)' : 'minmax(0, 1.45fr) minmax(320px, 0.8fr)',
                  gap: 22,
                  alignItems: 'start',
                }}
              >
                <div style={{ display: 'grid', gap: 18 }}>
                  <div style={{ border: entriesTournamentId === 'open' ? '1px solid #e0a92e' : '1px solid #d7e0e8', borderRadius: 20, overflow: 'hidden', background: entriesTournamentId === 'open' ? '#F4BC41' : '#fff' }}>
                    <div
                      style={{
                        padding: isMobile ? 12 : isLandscapePhone ? '12px 22px 22px' : 22,
                        position: 'relative',
                        background: entriesTournamentId === 'open' ? '#F4BC41' : '#f7f9fb',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                        alignItems: isMobile || isLandscapePhone ? 'flex-start' : 'center',
                        flexWrap: 'wrap',
                        borderBottom: entriesTournamentId === 'open' ? `1px solid ${headerSolid}` : '1px solid #d7e0e8',
                      }}
                    >
                      <div style={{ flexBasis: isLandscapePhone || (isMobile && !p.isFounderPool) ? '100%' : undefined }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: isMobile ? 12 : 18 }}>
                          <div>
                            <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 900, color: '#0f1720' }}>{pickSheetFieldName(entriesTournamentId, entriesTournamentDisplayName)}</div>
                            <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 900, color: '#0f1720' }}>Tournament Field</div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'baseline',
                              gap: 8,
                              flexWrap: 'wrap',
                              marginTop: 8,
                              color: entriesTournamentId === 'open' ? '#000000' : '#5b6b79',
                            }}
                          >
                            <span style={{ fontSize: isMobile ? 13 : 16, fontWeight: 500 }}>{entriesTournamentId === 'pga' ? 'PGA Frisco' : entriesTournamentCourseName}</span>
                            <span style={{ fontSize: isMobile ? 12 : 14, fontStyle: 'italic' }}>Par: {entriesTournamentPar}</span>
                          </div>
                          </div>
                          {!p.isFounderPool && (isMobile || isLandscapePhone) && <PickSheetArt tid={entriesTournamentId} isLandscapePhone={isLandscapePhone} gap={isMobile ? 12 : 18} padRight={isMobile ? 12 : 22} />}
                        </div>
                      </div>
                      {p.isFounderPool && TOURNAMENT_EVENT_LOGOS[entriesTournamentId] && (
                        <img src={TOURNAMENT_EVENT_LOGOS[entriesTournamentId]} alt={entriesTournament.name} style={eventLogoStyle(entriesTournamentId, isMobile, isLandscapePhone)} />
                      )}
                      {!p.isFounderPool && !isMobile && !isLandscapePhone && cardArtSrc(entriesTournamentId, false) && (
                        <img src={cardArtSrc(entriesTournamentId, false)} alt="" style={pickSheetTrophyStyle(entriesTournamentId)} />
                      )}
                      <label
                        style={{
                          minWidth: isMobile ? 140 : 280,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          border: '1px solid #d7e0e8',
                          borderRadius: 14,
                          background: '#fff',
                          padding: '0 14px',
                        }}
                      >
                        <Search size={18} color="#6b7b88" />
                        <input
                          value={commissionerPlayerSearch}
                          onChange={(event) => setCommissionerPlayerSearch(event.target.value)}
                          placeholder="Search"
                          style={{
                            border: 'none',
                            outline: 'none',
                            width: '100%',
                            padding: isMobile ? '10px 0' : '12px 0',
                            fontSize: isMobile ? 16 : 15,
                            background: 'transparent',
                            color: '#0f1720',
                          }}
                        />
                        {/* Always takes its space (hidden while the box is empty) so the box never changes width. */}
                          <button
                            type="button"
                            tabIndex={commissionerPlayerSearch ? undefined : -1}
                            aria-hidden={commissionerPlayerSearch ? undefined : true}
                            onMouseDown={(e) => { e.preventDefault(); setCommissionerPlayerSearch(''); }}
                            style={{ visibility: commissionerPlayerSearch ? 'visible' : 'hidden', background: '#9ca3af', border: 'none', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, flexShrink: 0, touchAction: 'manipulation' }}
                            aria-label="Clear search"
                          >
                            <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, lineHeight: 1 }}>✕</span>
                          </button>
                      </label>
                    </div>

                    <div style={{ maxHeight: isMobile ? 540 : 722, overflowY: 'auto' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '62px 1fr 84px 44px' : '92px 1fr 155px 50px', padding: isMobile ? '8px 12px' : '10px 20px', borderBottom: entriesTournamentId === 'open' ? `1px solid ${headerSolid}` : '1px solid #e6edf1', position: 'sticky', top: 0, background: entriesTournamentId === 'open' ? headerSolid : '#f7f9fb', zIndex: 1 }}>
                        <div style={{ fontSize: isMobile ? 12 : 14, fontWeight: 700, color: entriesTournamentId === 'open' ? '#ffffff' : '#0f1720', textAlign: 'center' }}>OWGR</div>
                        <div style={{ fontSize: isMobile ? 12 : 14, fontWeight: 700, color: entriesTournamentId === 'open' ? '#ffffff' : '#0f1720', paddingLeft: isMobile ? 8 : 12 }}>Player</div>
                        <div style={{ fontSize: isMobile ? 12 : 14, fontWeight: 700, color: entriesTournamentId === 'open' ? '#ffffff' : '#0f1720' }}>Salary</div>
                        <div></div>
                      </div>
                      {salaryListMissing && (
                        <div style={{ padding: isMobile ? '20px 16px' : '32px 24px' }}>
                          <div style={{ background: entriesWarningPalette.bg, borderRadius: 14, padding: isMobile ? '16px 16px' : '22px 24px', textAlign: 'left', color: entriesWarningPalette.text, fontSize: isMobile ? 13.5 : 15, fontWeight: 700, lineHeight: 1.6 }}>
                            *Picks cannot be entered until the tournament field has been finalized and world golf rankings/player odds have been updated for the week (usually by late Monday morning, the week of the tournament).
                          </div>
                        </div>
                      )}
                      {filteredCommissionerPlayers.map((player) => {
                        const isDisabled = commissionerRosterSelection.length >= REQUIRED_GOLFERS || player.salary > commissionerSalaryRemaining;

                        return (
                          <div
                            key={`commissioner-player-${player.id}`}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: isMobile ? '62px 1fr 84px 44px' : '92px 1fr 155px 50px',
                              padding: isMobile ? '11px 12px' : '15px 20px',
                              borderBottom: entriesTournamentId === 'open' ? '1px solid rgba(0,0,0,0.12)' : '1px solid #e6edf1',
                              alignItems: 'center',
                              opacity: isDisabled ? 0.45 : 1,
                              background: entriesTournamentId === 'open' ? '#F4BC41' : '#fff',
                            }}
                          >
                            <div style={{ fontSize: isMobile ? 13 : 17, color: '#0f1720', textAlign: 'center' }}>{player.worldRank}</div>
                            <div onClick={() => openPlayerPopup({ id: player.id, name: player.name, pgaTourId: player.pgaTourId, photoUrl: player.photoUrl, worldRank: player.worldRank }, 'season')} style={{ fontSize: isMobile ? 13 : 17, fontWeight: 600, color: '#0f1720', paddingLeft: isMobile ? 8 : 12, cursor: 'pointer' }}>
                              {(() => { const customSplit = isMobile ? MOBILE_CUSTOM_SPLITS[player.name] : undefined; const parts = player.name.split(' '); const first = customSplit ? customSplit[0] : parts.slice(0, -1).join(' '); const last = customSplit ? customSplit[1] : parts[parts.length - 1]; const forcedBreak = isMobile && MOBILE_TWO_LINE_NAMES.has(player.name); const infoBtn = <button onClick={(e) => { e.stopPropagation(); openPlayerPopup({ id: player.id, name: player.name, pgaTourId: player.pgaTourId, photoUrl: player.photoUrl, worldRank: player.worldRank }, 'season'); }} style={{ width: isMobile ? 11 : 15, height: isMobile ? 11 : 15, borderRadius: '50%', border: `${isMobile ? 1 : 1.5}px solid ${entriesTournamentId === 'open' ? '#000000' : '#9ca3af'}`, background: 'transparent', color: entriesTournamentId === 'open' ? '#000000' : '#9ca3af', fontSize: isMobile ? 7 : 9, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0, lineHeight: 1, touchAction: 'manipulation', verticalAlign: 'middle', marginLeft: isMobile ? 3 : 5, flexShrink: 0 }} aria-label={`View ${player.name} stats`}>i</button>; return (<>{first}{forcedBreak ? <br /> : (first ? ' ' : '')}<span style={{ whiteSpace: 'nowrap' }}>{last}{infoBtn}{entriesTournamentId === 'pga' && !p.isFounderPool && isClubPro(player.name, p.clubProKeys) && <PgaProPill h={isMobile ? 7 : 8} />}</span></>); })()}
                            </div>
                            <div style={{ fontSize: isMobile ? 13 : 17, fontWeight: 700, color: '#0f1720' }}>${player.salary.toLocaleString()}</div>
                            <button
                              onClick={() => toggleCommissionerRosterPlayer(player.id)}
                              disabled={isDisabled}
                              style={{
                                width: isMobile ? 34 : 42,
                                height: isMobile ? 34 : 42,
                                borderRadius: 10,
                                border: entriesTournamentId === 'open' ? 'none' : '1px solid #d7dee6',
                                background: entriesTournamentId === 'open' ? headerSolid : '#fff',
                                color: entriesTournamentId === 'open' ? '#ffffff' : '#0f1720',
                                fontSize: isMobile ? 20 : 24,
                                fontWeight: 400,
                                cursor: isDisabled ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              +
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 18 }}>
                  <div style={{ border: entriesTournamentId === 'open' ? '1px solid #e0a92e' : '1px solid #d7e0e8', borderRadius: isMobile ? 18 : 14, padding: isMobile ? 16 : '12px 18px', background: entriesTournamentId === 'open' ? '#F4BC41' : '#fff' }}>
                    <div style={{ fontSize: isMobile ? 13 : 14, fontWeight: 900, color: '#0f1720' }}>Remaining Salary:</div>
                    <div style={{ marginTop: 2, fontSize: isMobile ? 30 : 34, fontWeight: 900, color: '#1f8d4e' }}>${commissionerSalaryRemaining.toLocaleString()}</div>
                    <div style={{ marginTop: isMobile ? 8 : 4, fontSize: isMobile ? 12 : 13, color: entriesTournamentId === 'open' ? '#000000' : '#31424f' }}>
                      Avg Rem./Player: ${commissionerAverageRemainingPerPlayer.toLocaleString()}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: isMobile ? 10 : 12 }}>
                    <div style={{ fontSize: isMobile ? 22 : 28, fontWeight: 900, color: '#0f1720' }}>Your Roster</div>

                    <div style={{ fontSize: isMobile ? 12 : 13, color: entriesTournamentId === 'open' ? '#000000' : '#607282', marginTop: -4 }}>
                      Tap the plus sign to add a golfer or the minus sign to remove them.
                    </div>

                    {Array.from({ length: REQUIRED_GOLFERS }, (_, index) => {
                      const golfer = commissionerOrderedRosterPlayers[index];
                      return (
                        <div
                          key={`commissioner-roster-slot-${index}`}
                          style={{
                            border: entriesTournamentId === 'open' ? '1px solid #e0a92e' : '1px solid #d7e0e8',
                            borderRadius: isMobile ? 14 : 14,
                            background: entriesTournamentId === 'open' ? '#F4BC41' : '#fff',
                            minHeight: isMobile ? 100 : undefined,
                            height: isMobile ? undefined : 96,
                            display: 'flex',
                            overflow: 'hidden',
                          }}
                        >
                            {golfer ? (
                              <>
                                <div style={{ width: isMobile ? 90 : 88, flexShrink: 0, alignSelf: 'stretch', background: entriesTournamentId === 'open' ? '#F4BC41' : '#fff', overflow: 'hidden', position: 'relative' }}>
                                  <img
                                    src={playerPhotoSrc(golfer.name, golfer.pgaTourId, golfer.photoUrl)} data-fb={golfer.photoUrl ?? pgaPhoto(golfer.pgaTourId)} onError={photoOnError}
                                    alt={golfer.name}
                                    className="roster-card-photo"
                                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...(entriesTournamentId === 'open' ? { mixBlendMode: 'normal' as const } : {}) }}
                                  />
                                </div>
                                <div style={{ flex: 1, padding: isMobile ? '8px 14px' : '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                  <div>
                                    <div onClick={() => openPlayerPopup({ id: golfer.id, name: golfer.name, pgaTourId: golfer.pgaTourId, photoUrl: golfer.photoUrl, worldRank: golfer.worldRank }, 'season')} style={{ fontSize: isMobile ? 18 : 19, fontWeight: 800, color: '#0f1720', cursor: 'pointer' }}>
                                      {(() => { const customSplit = isMobile ? MOBILE_CUSTOM_SPLITS[golfer.name] : undefined; const parts = golfer.name.split(' '); const first = customSplit ? customSplit[0] : parts.slice(0, -1).join(' '); const last = customSplit ? customSplit[1] : parts[parts.length - 1]; const forcedBreak = isMobile && MOBILE_TWO_LINE_NAMES.has(golfer.name); const infoBtn = <button onClick={(e) => { e.stopPropagation(); openPlayerPopup({ id: golfer.id, name: golfer.name, pgaTourId: golfer.pgaTourId, photoUrl: golfer.photoUrl, worldRank: golfer.worldRank }, 'season'); }} style={{ width: isMobile ? 17 : 17, height: isMobile ? 17 : 17, borderRadius: '50%', border: `${isMobile ? 1.5 : 1.5}px solid ${entriesTournamentId === 'open' ? '#000000' : '#9ca3af'}`, background: 'transparent', color: entriesTournamentId === 'open' ? '#000000' : '#9ca3af', fontSize: isMobile ? 11 : 11, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0, lineHeight: 1, touchAction: 'manipulation', verticalAlign: 'middle', marginLeft: isMobile ? 5 : 6, flexShrink: 0 }} aria-label={`View ${golfer.name} stats`}>i</button>; return (<>{first}{forcedBreak ? <br /> : (first ? ' ' : '')}<span style={{ whiteSpace: 'nowrap' }}>{last}{infoBtn}{entriesTournamentId === 'pga' && !p.isFounderPool && isClubPro(golfer.name, p.clubProKeys) && <PgaProPill h={isMobile ? 7 : 8} />}</span></>); })()}
                                    </div>
                                    <div style={{ marginTop: isMobile ? 3 : 2, fontSize: isMobile ? 15 : 15, color: entriesTournamentId === 'open' ? '#000000' : '#607282' }}>
                                      Salary: <span style={{ fontWeight: 800, color: salaryColor }}>${golfer.salary.toLocaleString()}</span>
                                    </div>
                                    <div style={{ marginTop: isMobile ? 2 : 1, fontSize: isMobile ? 14 : 13, color: entriesTournamentId === 'open' ? '#000000' : '#607282' }}>
                                      World Rank: <span style={{ fontWeight: 700, color: '#0f1720' }}>{golfer.worldRank}</span>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => toggleCommissionerRosterPlayer(golfer.id)}
                                    style={{
                                      width: isMobile ? 34 : 30,
                                      height: isMobile ? 34 : 30,
                                      borderRadius: 8,
                                      border: entriesTournamentId === 'open' ? 'none' : '1px solid #d7dee6',
                                      background: entriesTournamentId === 'open' ? '#dc2626' : '#fff',
                                      color: entriesTournamentId === 'open' ? '#ffffff' : '#0f1720',
                                      fontSize: isMobile ? 20 : 18,
                                      fontWeight: 400,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    −
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div style={{ flex: 1, padding: isMobile ? '12px 14px' : '14px 18px', display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 14 }}>
                                <div style={{ width: isMobile ? 62 : 72, height: isMobile ? 62 : 72, borderRadius: 6, background: entriesTournamentId === 'open' ? '#e8a830' : '#e8eef4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <CircleUserRound size={isMobile ? 32 : 40} color={entriesTournamentId === 'open' ? '#000000' : '#a0b0be'} />
                                </div>
                                <div style={{ fontSize: isMobile ? 16 : 18, color: entriesTournamentId === 'open' ? '#000000' : '#50616f', fontWeight: 600 }}>Golfer #{index + 1}</div>
                              </div>
                            )}
                        </div>
                      );
                    })}

                    <input
                      value={commissionerTieBreakInput}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 3);
                        setCommissionerTieBreakInput(val);
                      }}
                      placeholder={`Enter tiebreak value* (Par = ${totalParFor(selectedTournament) ?? '?'})`}
                      inputMode="numeric"
                      maxLength={3}
                      style={{ ...fieldStyle(), marginTop: 4 }}
                    />

                    <button
                      onClick={handleSaveCommissionerRoster}
                      disabled={!canSaveCommissionerRoster || commissionerBusy}
                      style={{
                        marginTop: 4,
                        width: 'fit-content',
                        border: 'none',
                        borderRadius: 14,
                        padding: '12px 18px',
                        background: canSaveCommissionerRoster ? entriesTournamentBg : '#f2f4f6',
                        color: canSaveCommissionerRoster ? '#fff' : '#98a3ad',
                        boxShadow: 'none',
                        fontWeight: 900,
                        cursor: !canSaveCommissionerRoster || commissionerBusy ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Submit roster
                    </button>

                    <div style={{ fontSize: 13, color: entriesTournamentId === 'open' ? '#000000' : '#607282', marginTop: 4 }}>
                      * - The tiebreak value is your predicted total score for the winning golfer of this tournament. Use their total strokes, NOT score to par. Example: Enter {(totalParFor(entriesTournamentId) ?? 288) - 14} (NOT -14)
                    </div>
                  </div>
                </div>
              </div>
            </section>
            ) : null}
          </main>
  );
}
