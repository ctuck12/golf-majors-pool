'use client';

// Inside the iPhone app, sends this page's /api calls to the live site (no-op on the web).
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { isNativeApp, settleViewAfterKeyboard } from './native-bridge';
import { LandingPage } from './landing-page';
import { AuthScreen } from './auth-screen';
import { DeleteAccountForm, EmailForm, LeagueGate, LeagueModal, PhoneForm } from './league-panel';
import { PaywallModal } from './paywall';
import { PassCheckoutReturn } from './pass-checkout-return';
import { formatPhone, formatPhoneInput } from './lib/phone';
import { PhoneStep, VenmoSetupStep, VerifyEmailGate } from './onboarding';
import { SmsOptIn, SmsPrompt } from './sms-opt-in';
import { VenmoMark } from './venmo-mark';
import { ResetCodeStep } from './reset-code';
import { MESSAGE_TOURNAMENT_NAMES } from './lib/pool-message';
import { AnnouncementPopup, PoolAnnouncementModal } from './pool-announcement';
import { UnpaidFeePrompt } from './popups/unpaid-fee-prompt';
import { FounderPopupLogo } from './founder-popup-logo';
import { PushAskSheet, PushPrompt, usePushAskPending } from './push-client';
import { currentTournamentMeta, effectiveLockTime } from '@/app/lib/tournament-config';
import { EntryFeesModal, ModalHeaderContext, PayWinnersModal, VenmoFallbackNotice, VenmoModal, VenmoPrompt } from './venmo-ui';
import { formatVenmo } from '@/app/lib/venmo';
import { AlertCircle, CircleUserRound, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, KeyRound, Layers, LogIn, LogOut, Mail, Settings, Smartphone, Trash2, Trophy, UserPlus, UserRound, Wallet } from 'lucide-react';
import { FounderLeagueContext, TournamentTabName } from './tournament-wordmark';
import { useEscapeClosesPopups } from './escape-close';
import { REGISTRATION_OPEN, SALARY_CAP, REQUIRED_GOLFERS, TOURNAMENTS, TOURNAMENT_TAB_LOGOS, TOURNAMENT_TAB_WORDMARKS, FOUNDER_TAB_FULL_LOGOS, KNOCKOUT_TAB_LOGOS, TOURNAMENT_TAB_LOGO_HEIGHTS, TOURNAMENT_CARD_WIDTH, TOURNAMENT_CARD_HEIGHT, MAIN_TABS, STORAGE_PREFIX, REPORT_OPTIONS, REPORT_TOURNAMENT_SOLID, fieldStyle, type TournamentId, type ReportType, type PoolInfo, type SessionPayload } from './pool-data';
import { usePoolPage } from './pool-page-state';
import { usePopupScrollLock } from './popup-scroll-lock';
import { OPEN_HOW_TO_EVENT, TipSpot, TipsProvider } from './tips';
import { DetailsScreen } from './screens/details-screen';
import { ReportsScreen } from './screens/reports-screen';
import { MyEntryScreen } from './screens/my-entry-screen';
import { StandingsScreen } from './screens/standings-screen';
import { PlayerInfoPopup } from './popups/player-info-popup';
import { BonusPointsPopup } from './popups/bonus-points-popup';
import { EntryBreakdownPopup } from './popups/entry-breakdown-popup';
import { ScorecardPopup } from './popups/scorecard-popup';
import { FinalResultsPopup } from './popups/final-results-popup';
import { RosterConfirmPopup } from './popups/roster-confirm-popup';
import { CutScorecardPopup } from './popups/cut-scorecard-popup';
import { PreviousRoundsPopup } from './popups/previous-rounds-popup';
import { GolferBreakdownPopup } from './popups/golfer-breakdown-popup';
import { StatLeaderboardPopup } from './popups/stat-leaderboard-popup';
import { HistoryRosterPopup } from './popups/history-roster-popup';
import { PointsSystemPopup } from './popups/points-system-popup';
import { WinsListPopup } from './popups/wins-list-popup';
import { PickSummaryPlayerPopup } from './popups/pick-summary-player-popup';
import { PickedByPopup } from './popups/picked-by-popup';
import { GmpBadge } from './gmp-badge';
import { ConfirmPopup } from './confirm-popup';
import { PoweredBy } from './powered-by';
import { primeSupportInfo, reportSupportTap, SUPPORT_EMAIL, supportMailto, useSupportRef } from './contact-us';

// Commissioner and admin screens load only for people who can open them (members never download
// them). They're fetched in the background right after the app starts (see the effect in Page),
// so they're ready before anyone taps into them.
const AdminLeaguesModal = dynamic(() => import('./admin-leagues').then((m) => m.AdminLeaguesModal)) as typeof import('./admin-leagues').AdminLeaguesModal;
const PoolMessageModal = dynamic(() => import('./pool-message').then((m) => m.PoolMessageModal)) as typeof import('./pool-message').PoolMessageModal;
const PayoutPlanModal = dynamic(() => import('./payout-plan-ui').then((m) => m.PayoutPlanModal)) as typeof import('./payout-plan-ui').PayoutPlanModal;
const CommissionerGuide = dynamic(() => import('./commissioner-guide').then((m) => m.CommissionerGuide)) as typeof import('./commissioner-guide').CommissionerGuide;
const EntryFeeTracker = dynamic(() => import('./entry-fee-tracker').then((m) => m.EntryFeeTracker)) as typeof import('./entry-fee-tracker').EntryFeeTracker;
const SeasonSettingsModal = dynamic(() => import('./season-settings').then((m) => m.SeasonSettingsModal)) as typeof import('./season-settings').SeasonSettingsModal;
const CommissionerScreen = dynamic(() => import('./screens/commissioner-screen').then((m) => m.CommissionerScreen)) as typeof import('./screens/commissioner-screen').CommissionerScreen;
const MemberEditModal = dynamic(() => import('./popups/member-edit-modal').then((m) => m.MemberEditModal)) as typeof import('./popups/member-edit-modal').MemberEditModal;
const AddMemberModal = dynamic(() => import('./popups/add-member-modal').then((m) => m.AddMemberModal)) as typeof import('./popups/add-member-modal').AddMemberModal;
const COMMISSIONER_CHUNKS = [
  () => import('./screens/commissioner-screen'),
  () => import('./popups/member-edit-modal'),
  () => import('./popups/add-member-modal'),
  () => import('./entry-fee-tracker'),
  () => import('./payout-plan-ui'),
  () => import('./commissioner-guide'),
  () => import('./season-settings'),
  () => import('./pool-message'),
];

// How each event reads in "It's ___ week!".
const WEEK_NAMES: Record<TournamentId, string> = {
  players: 'Players Championship',
  masters: 'Masters',
  pga: 'PGA Championship',
  'us-open': 'U.S. Open',
  open: 'Open Championship',
};

// The app's one page. Its state and logic live in usePoolPage() (app/pool-page-state.tsx).
const subscribeNever = () => () => {};
function readBootState(): 'landing' | 'app' {
  let saved = false;
  try { saved = !!window.localStorage.getItem(`${STORAGE_PREFIX}:session`); } catch {}
  return !isNativeApp && !saved && !window.location.search && !window.location.hash ? 'landing' : 'app';
}

export default function Page() {
  const p = usePoolPage();
  useEscapeClosesPopups();
  usePopupScrollLock();
  const {
    mainTab,
    setMainTab,
    selectedTournament,
    setSelectedTournament,
    scorecardGolferName,
    scorecardData,
    showPreviousRounds,
    showBonusPoints,
    showTiebreakerRules,
    setShowTiebreakerRules,
    tiebreakFocus,
    setTiebreakFocus,
    historyPopup,
    historyRoster,
    reportsMenuOpen,
    setReportsMenuOpen,
    reportsMenuRect,
    setReportsMenuRect,
    selectedReport,
    setSelectedReport,
    ppsPickPopup,
    ppsAllPlayerPopup,
    cutScorecardGolfer,
    showPointsSystem,
    setSelectedLeaderboardPlayerId,
    setLeaderboardSearch,
    setLeaderboardViewMode,
    pickHistoryPlayerPopup,
    winsListPopup,
    statLeaderboardModal,
    setLeaderboardSortMode,
    setLeaderboardPickedSort,
    setShowCutInfo,
    showHeaderCutInfo,
    setShowHeaderCutInfo,
    error,
    setFeedRefreshNonce,
    sessionUser,
    pool,
    setPool,
    sessionFlags,
    leagueModalOpen,
    setLeagueModalOpen,
    paywallMode,
    setPaywallMode,
    pendingJoinCode,
    pendingJoinName,
    setPendingJoinCode,
    poolEntries,
    sessionLoading,
    authBusy,
    authError,
    setAuthError,
    loginForm,
    setLoginForm,
    authMode,
    setAuthMode,
    forgotOpen,
    setForgotOpen,
    forgotEmail,
    setForgotEmail,
    forgotEmailExists,
    setForgotEmailExists,
    forgotNewPassword,
    setForgotNewPassword,
    showForgotNewPassword,
    setShowForgotNewPassword,
    forgotBusy,
    setForgotBusy,
    forgotMessage,
    setForgotMessage,
    forgotSent,
    setForgotSent,
    resetToken,
    setResetToken,
    registerForm,
    setRegisterForm,
    showRosterConfirm,
    showSubmitToast,
    venmoModalOpen,
    setVenmoModalOpen,
    showVenmoSetup,
    setShowVenmoSetup,
    entryFeesOpen,
    setEntryFeesOpen,
    adminLeaguesOpen,
    setAdminLeaguesOpen,
    payWinnersOpen,
    setPayWinnersOpen,
    poolMessageOpen,
    setPoolMessageOpen,
    poolMessageLastCall,
    setPoolMessageLastCall,
    announcementOpen,
    setAnnouncementOpen,
    payoutPlanOpen,
    setPayoutPlanOpen,
    guideOpen,
    setGuideOpen,
    feeTrackerOpen,
    setFeeTrackerOpen,
    seasonSettingsOpen,
    setSeasonSettingsOpen,
    lockTimeOverrides,
    venmoFallbackUrl,
    setVenmoFallbackUrl,
    showSubmittedPicksPopup,
    setShowSubmittedPicksPopup,
    submittedPicksSort,
    setSubmittedPicksSort,
    commissionerMemberModalOpen,
    accountMenuOpen,
    setAccountMenuOpen,
    accountPreferencesView,
    setAccountPreferencesView,
    accountPassword,
    setAccountPassword,
    serverUnreachable,
    retrySession,
    accountCurrentPassword,
    setAccountCurrentPassword,
    showAccountPassword,
    setShowAccountPassword,
    showAuthPassword,
    setShowAuthPassword,
    accountFirstName,
    setAccountFirstName,
    accountLastName,
    setAccountLastName,
    accountBusy,
    accountMessage,
    setAccountMessage,
    isMobile,
    landscapeZoom,
    isAppAdmin,
    needsEmailCode,
    needsPhone,
    needsVenmo,
    canManagePool,
    isFounderPool,
    entriesTournamentId,
    selectedTournamentPayouts,
    applySession,
    refreshCurrentSession,
    handleRegister,
    handleLogin,
    handleLogout,
    confirmLogout,
    handleSignedOutElsewhere,
    dismissLeagueDeletedNotice,
    signOutConfirmOpen,
    setSignOutConfirmOpen,
    handleUpdateOwnPassword,
    handleUpdateOwnDisplayName,
    selectedCommissionerMember,
    paysEntryFeeInApp,
    submittedEntries,
    isTournamentFinal,
    standings,
    activeStandingEntry,
    activeStandingGolfer,
    handleMainTabChange,
    headerBg,
    headerSolid,
    entriesTournamentBg,
    headerTabActiveColor,
  } = p;
  // Commissioners: fetch the commissioner screens in the background once the app has settled, so the
  // Commish tab and its tools open instantly.
  useEffect(() => {
    if (!canManagePool) return;
    const run = () => COMMISSIONER_CHUNKS.forEach((load) => void load().catch(() => {}));
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 3000 });
    else window.setTimeout(run, 1500);
  }, [canManagePool]);
  // First time in the app (email confirmed): Apple's notification prompt comes before the welcome card.
  const pushAskPending = usePushAskPending(sessionUser && !needsEmailCode ? sessionUser.id : null);

  // The pre-tournament card fits the screen (the art shrinks to keep "Powered by" in view), so the
  // page doesn't need to scroll: lock it while that card is up, as long as everything really fits
  // (a short phone with taller content still scrolls).
  const preCardShowing = !!sessionUser && mainTab === 'Standings' && p.showFutureTournamentView;
  // A report waiting on its first choice (tournament, member…) is just its controls: the page then
  // fills the screen so "Powered by" sits at the bottom. Once it shows results, the line follows
  // right under the report.
  const reportAwaitingChoice = !!sessionUser && mainTab === 'Reports' && (
    !p.selectedReport
    || (p.selectedReport === 'Player Pick Summary' && (!p.ppsTournament || (p.ppsTournament !== 'all' && !p.ppsSortBy)))
    || (p.selectedReport === 'Pool Member Pick History' && !p.pmphEntryId)
    || (p.selectedReport === 'Pool Member Pick Summary' && !p.pmpsEntryId)
    || (p.selectedReport === 'Player Performance Summary' && !p.ppfTournament)
    || (p.selectedReport === 'Pool Standings History' && !p.pshTournament)
  );
  // The website's front page (signed out, never in the iPhone app). Its buttons open the sign-in card
  // below; "Back to home" on that card returns here. Invite and password-reset links skip it.
  const [landingOpen, setLandingOpen] = useState(() => !isNativeApp);
  const showLanding = landingOpen && !isNativeApp && !sessionUser && !pendingJoinCode && !forgotOpen;
  // First-load flash guard (see the loading screen below). bootShowsLanding: a plain website visit
  // (no invite, reset or checkout link) on a device with no saved sign-in.
  const bootState = useSyncExternalStore(subscribeNever, readBootState, () => 'server');
  const bootMounted = bootState !== 'server';
  const bootShowsLanding = bootState === 'landing';
  // The head script paints the page navy for signed-out visits until React is up; drop that once mounted.
  useEffect(() => {
    if (bootMounted) document.getElementById('boot-style')?.remove();
  }, [bootMounted]);
  const leaveLanding = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setAuthError('');
    setLandingOpen(false);
    window.scrollTo(0, 0);
  };
  // Signed out on a phone: the sign-in screen fills exactly one screen (header at the top, "Powered by"
  // near the bottom), so nothing is cut off or needs scrolling.
  const signedOutFill = isMobile && !sessionUser;
  // My Entry is often just the short "Manage Entry" card: stretch the page to the screen so
  // "Powered by" sits at the bottom, as on the pre-tournament card. Longer content just scrolls.
  const myEntryFill = !!sessionUser && mainTab === 'My Entries';
  // Same for the Commish hub: on a tall screen (iPad) "Powered by" sits at the bottom, not under the buttons.
  const commishFill = !!sessionUser && mainTab === 'Commissioner Hub';
  const fillScreen = preCardShowing || reportAwaitingChoice || signedOutFill || myEntryFill || commishFill;
  // A page sized to fit the screen can still come out a few pixels taller (zoom, safe areas), so a
  // drag up from the bottom left it stuck part-way. Once the drag and its bounce settle, slide back to
  // the top, as the top edge already does. Pages that are really longer than the screen scroll as usual.
  useEffect(() => {
    if (!fillScreen) return;
    let touching = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (touching || window.scrollY <= 0) return;
        // Typing: iOS scrolls the field above the keyboard; leave that alone.
        const el = document.activeElement;
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return;
        const extra = document.documentElement.scrollHeight - window.innerHeight;
        if (extra <= 80) window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 160);
    };
    const down = () => { touching = true; clearTimeout(timer); };
    const up = () => { touching = false; settle(); };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchend', up, { passive: true });
    window.addEventListener('touchcancel', up, { passive: true });
    window.addEventListener('scroll', settle, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', up);
      window.removeEventListener('scroll', settle);
    };
  }, [fillScreen]);
  // Pages with the "Powered by" line at the bottom; the Standings leaderboard ends the page without one,
  // so on phones it stops just past the leaderboard box instead of leaving an empty band.
  const showFooter = !!sessionUser && (mainTab !== 'Standings' || p.showFutureTournamentView);
  // Header tabs: commissioners see "Commish"; the app admin (and the founder league look) sees "Admin".
  // On phones the tab text steps down until the whole row fits on one line with no sideways scrolling.
  const hubTabLabel = isFounderPool || isAppAdmin ? 'Admin' : 'Commish';
  // Commissioner pop-ups take the upcoming tournament's header color, except in the founder league.
  const commishBg = isFounderPool ? null : entriesTournamentBg;
  const tabRowRef = useRef<HTMLDivElement>(null);
  const [tabFont, setTabFont] = useState(13);
  // Leagues or Your venmo opened from the account menu: they show "‹ Account" to go back to it.
  const [fromAccount, setFromAccount] = useState<'leagues' | 'venmo' | null>(null);
  const backToAccount = () => {
    setFromAccount(null);
    setLeagueModalOpen(false);
    setVenmoModalOpen(false);
    setAccountPreferencesView('root');
    setAccountMenuOpen(true);
  };
  // Closed some other way (switching leagues, saving): forget it, so opening them elsewhere has no link.
  if (fromAccount && !leagueModalOpen && !venmoModalOpen) setFromAccount(null);
  useLayoutEffect(() => {
    if (!isMobile) return;
    const row = tabRowRef.current;
    if (!row) return;
    const fit = () => {
      let size = 13;
      row.style.setProperty('--tab-fs', `${size}px`);
      while (size > 10.5 && row.scrollWidth > row.clientWidth + 0.5) {
        size -= 0.5;
        row.style.setProperty('--tab-fs', `${size}px`);
      }
      setTabFont(size);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(row);
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [isMobile, canManagePool, hubTabLabel, !!pool]);
  // Reads the iPhone app's version once, for the Contact us email.
  useEffect(() => { primeSupportInfo(); }, []);
  const supportRef = useSupportRef(sessionUser?.id);

  useEffect(() => {
    const root = document.documentElement;
    if (!preCardShowing) { root.classList.remove('no-page-scroll'); return; }
    let frame = 0;
    const check = () => {
      frame = 0;
      root.classList.remove('no-page-scroll');
      const extra = root.scrollHeight - window.innerHeight;
      if (extra <= 48) { window.scrollTo(0, 0); root.classList.add('no-page-scroll'); }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    const timer = window.setTimeout(schedule, 300);
    window.addEventListener('resize', schedule);
    return () => {
      window.clearTimeout(timer);
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      root.classList.remove('no-page-scroll');
    };
  }, [preCardShowing, selectedTournament]);

  if ((sessionLoading || serverUnreachable) && !sessionUser) {
    // Website first load: until the page is running in the browser, show a plain screen (the head
    // script in layout.tsx colours it navy for signed-out visitors, light for signed-in ones), then go
    // straight to the front page for a signed-out visitor instead of flashing "Loading your pool...".
    if (!bootMounted) return <div className="boot-screen" aria-hidden="true" />;
    if (bootShowsLanding && landingOpen && !isNativeApp && !pendingJoinCode && !forgotOpen) {
      return (
        <LandingPage
          onSignIn={() => leaveLanding('login')}
          onCreateAccount={() => leaveLanding('register')}
          onStartLeague={() => leaveLanding('register')}
        />
      );
    }
    return (
      <div
        style={{
          minHeight: '100svh',
          background:
            'radial-gradient(circle at top left, rgba(72, 126, 196, 0.18), transparent 28%), linear-gradient(180deg, #f7fbff 0%, #edf3fb 100%)',
        }}
      >
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: isMobile ? '12px 10px 32px' : '32px 20px 40px' }}>
          <header
            style={{
              background: headerBg,
              color: '#fff',
              borderRadius: 28,
              padding: isMobile ? '10px 12px' : '10px 28px',
              boxShadow: '0 24px 64px rgba(9, 34, 51, 0.18)',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <img
                src="/golf-majors-pool-logo.png"
                alt="Golf Majors Pool"
                style={{
                  display: 'block',
                  width: isMobile ? 'min(100%, 300px)' : 'min(100%, 440px)',
                  height: 'auto',
                  objectFit: 'contain',
                  background: 'transparent',
                }}
              />
            </div>
          </header>
          <section
            style={{
              marginTop: 24,
              background: '#fff',
              borderRadius: 24,
              padding: isMobile ? 24 : 32,
              boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)',
              textAlign: 'center',
              color: '#5b6b79',
              fontWeight: 800,
            }}
          >
            {serverUnreachable && !sessionLoading ? (
              <div role="alert">
                <div style={{ fontSize: 17, fontWeight: 900, color: '#0f1720' }}>Can’t reach Golf Majors Pool</div>
                <div style={{ marginTop: 6, fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>
                  Check your connection and try again. Your picks and league are safe.
                </div>
                <button
                  type="button"
                  onClick={retrySession}
                  style={{ marginTop: 14, border: 'none', borderRadius: 12, padding: '12px 26px', background: 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer' }}
                >
                  Retry
                </button>
              </div>
            ) : 'Loading your pool...'}
          </section>
        </div>
      </div>
    );
  }

  if (showLanding) {
    return (
      <LandingPage
        onSignIn={() => leaveLanding('login')}
        onCreateAccount={() => leaveLanding('register')}
        onStartLeague={() => leaveLanding('register')}
      />
    );
  }

  // The account button and its menu. Members have it in the tab row; commissioners above the divider.
  const accountChip = (accountSpot: React.CSSProperties) => sessionUser ? (
            <div style={{ position: 'absolute', zIndex: 30, ...accountSpot }}>
      {accountMenuOpen ? (
        <button
          type="button"
          aria-label="Close account menu"
          onClick={() => setAccountMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'default',
            padding: 0,
            margin: 0,
            zIndex: 10,
            WebkitTapHighlightColor: 'transparent',
            outline: 'none',
          }}
        />
      ) : null}

      <button
        className="tap-target"
        aria-label="Account"
        aria-expanded={accountMenuOpen}
        onClick={() => {
          setAccountMenuOpen((current) => !current);
          setAccountMessage('');
          setAccountPreferencesView('root');
          setAccountPassword('');
          setAccountCurrentPassword('');
          { const [first = '', ...rest] = sessionUser.displayName.trim().split(/\s+/); setAccountFirstName(first); setAccountLastName(rest.join(' ')); }
        }}
        style={{
          position: 'relative',
          zIndex: 20,
          width: isMobile ? 30 : 34,
          height: isMobile ? 30 : 34,
          borderRadius: 999,
          // The chip takes the header's tournament color (navy, Masters green, PGA gold, U.S. Open red).
          border: '1px solid rgba(255,255,255,0.35)',
          background: headerBg,
          color: '#fff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <CircleUserRound size={isMobile ? 16 : 18} />
      </button>

      {accountMenuOpen ? (
        <div
          onClick={(event) => event.stopPropagation()}
          style={{
            // Opens downward below the button (the header clips anything above it).
            position: isMobile ? 'fixed' : 'absolute',
            right: isMobile ? 10 : 0,
            // Commissioners' button sits higher (above the divider), so their menu starts just below it.
                top: isMobile ? (canManagePool ? 122 : 100) : 44,
            bottom: 'auto',
            width: isMobile ? 'min(310px, calc(100vw - 20px))' : 360,
            borderRadius: 22,
            background: '#fff',
            color: '#0f1720',
            overflow: 'hidden',
            border: '1px solid rgba(23, 59, 99, 0.10)',
            boxShadow: '0 24px 60px rgba(9, 34, 51, 0.28), 0 4px 14px rgba(9, 34, 51, 0.10)',
            zIndex: 20,
            textAlign: 'left',
          }}
        >
          {/* Profile header: initials, name, email, league. */}
          <div style={{ position: 'relative', background: 'linear-gradient(135deg, #10294a 0%, #173b63 45%, #2f5f96 100%)', color: '#fff', padding: isMobile ? '16px' : '18px' }}>
            <div style={{ position: 'absolute', right: -40, top: -50, width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle, rgba(90,190,255,0.28) 0%, rgba(90,190,255,0) 70%)', pointerEvents: 'none' }} />
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #5abeff 0%, #2f7fd0 100%)', border: '2px solid rgba(255,255,255,0.55)', boxShadow: '0 6px 16px rgba(0,0,0,0.25)', fontSize: 17, fontWeight: 900, letterSpacing: '0.02em' }}>
                {(sessionUser.displayName || sessionUser.email || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                {/* The commissioner of the league they're viewing gets a small label above their name. */}
                {pool?.role === 'commissioner' ? (
                  <div style={{ marginBottom: 2, fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#8fd3ff' }}>Commissioner</div>
                ) : null}
                <div style={{ fontSize: isMobile ? 17 : 18, fontWeight: 900, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sessionUser.displayName}</div>
                <div style={{ marginTop: 3, fontSize: 12.5, color: 'rgba(255,255,255,0.72)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sessionUser.email}</div>
              </div>
            </div>
          </div>

          <div style={{ padding: isMobile ? 10 : 12 }}>
            {accountPreferencesView !== 'root' ? (
              <button
                type="button"
                onClick={() => { setAccountPreferencesView(accountPreferencesView === 'preferences' ? 'root' : 'preferences'); setAccountMessage(''); }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 2, padding: '4px 6px 8px 2px', background: 'none', border: 'none', cursor: 'pointer', color: '#2f5f96', fontSize: 13.5, fontWeight: 800 }}
              >
                <ChevronLeft size={17} />
                {accountPreferencesView === 'preferences' ? 'Account' : 'Settings'}
              </button>
            ) : null}

            {accountPreferencesView === 'root' || accountPreferencesView === 'preferences' ? (
              <div style={{ border: '1px solid #e4ebf2', borderRadius: 16, overflow: 'hidden', background: '#fff' }}>
                {(accountPreferencesView === 'root'
                  ? [
                      { key: 'leagues', Icon: Layers, title: 'Leagues', sub: pool ? `Current: ${pool.name}` : 'Switch, join or invite', onClick: () => { setAccountMenuOpen(false); setFromAccount('leagues'); setLeagueModalOpen(true); } },
                      { key: 'settings', Icon: Settings, title: 'Settings', sub: 'Name, email, password, mobile, delete account', onClick: () => { setAccountPreferencesView('preferences'); setAccountMessage(''); } },
                      ...(pool?.venmoEnabled !== false
                        ? [{ key: 'venmo', Icon: Wallet, title: 'Venmo', sub: sessionUser.venmo ? formatVenmo(sessionUser.venmo) : 'Add your username', onClick: () => { setAccountMenuOpen(false); setFromAccount('venmo'); setVenmoModalOpen(true); } }]
                        : []),
                      { key: 'contact', Icon: Mail, title: 'Contact us', sub: SUPPORT_EMAIL, href: supportMailto(supportRef), onClick: () => reportSupportTap(mainTab === 'My Entries' ? 'My Entry' : mainTab === 'Commissioner Hub' ? 'Commish Hub' : mainTab) },
                    ]
                  : [
                      { key: 'password', Icon: KeyRound, title: 'Change password', sub: 'Pick a new password', onClick: () => { setAccountPreferencesView('password'); setAccountMessage(''); } },
                      { key: 'name', Icon: UserRound, title: 'Name', sub: sessionUser.displayName, onClick: () => { setAccountPreferencesView('displayName'); setAccountMessage(''); } },
                      { key: 'email', Icon: Mail, title: 'Email', sub: sessionUser.email, onClick: () => { setAccountPreferencesView('email'); setAccountMessage(''); } },
                      { key: 'phone', Icon: Smartphone, title: 'Mobile number', sub: sessionUser.phone ? formatPhone(sessionUser.phone) : 'Not added (optional)', onClick: () => { setAccountPreferencesView('phone'); setAccountMessage(''); } },
                      { key: 'delete', Icon: Trash2, title: 'Delete account', sub: 'Remove your account and picks for good', onClick: () => { setAccountPreferencesView('delete'); setAccountMessage(''); } },
                    ]
                ).map((row, i) => {
                  const inner = (
                    <>
                      <span style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, display: 'grid', placeItems: 'center', background: row.key === 'venmo' ? '#e6f3ff' : row.key === 'delete' ? '#fef3f2' : '#edf3fa', color: row.key === 'venmo' ? '#008CFF' : row.key === 'delete' ? '#b42318' : '#173b63' }}>
                        <row.Icon size={17} />
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 800, color: row.key === 'delete' ? '#b42318' : '#0f1720' }}>{row.title}</span>
                        <span style={{ display: 'block', marginTop: 1, fontSize: 12, color: '#5f6f7c', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.sub}</span>
                      </span>
                      <ChevronRight size={16} style={{ flexShrink: 0, color: '#a3b1bf' }} />
                    </>
                  );
                  const rowStyle: React.CSSProperties = { width: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', background: '#fff', border: 'none', borderTop: i ? '1px solid #eef2f6' : 'none', cursor: 'pointer', textAlign: 'left', textDecoration: 'none', font: 'inherit' };
                  return 'href' in row && row.href
                    ? <a key={row.key} href={row.href} onClick={'onClick' in row ? row.onClick : undefined} style={rowStyle}>{inner}</a>
                    : <button key={row.key} type="button" onClick={'onClick' in row ? row.onClick : undefined} style={rowStyle}>{inner}</button>;
                })}
              </div>
            ) : null}

            {accountPreferencesView === 'password' ? (
              <>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720' }}>Change password</div>
                <input
                  type={showAccountPassword ? 'text' : 'password'}
                  value={accountCurrentPassword}
                  onChange={(event) => setAccountCurrentPassword(event.target.value)}
                  placeholder="Current password"
                  autoComplete="current-password"
                  style={{ ...fieldStyle(), marginTop: 10 }}
                />
                <div style={{ position: 'relative', marginTop: 8 }}>
                  <input
                    type={showAccountPassword ? 'text' : 'password'}
                    value={accountPassword}
                    onChange={(event) => setAccountPassword(event.target.value)}
                    placeholder="New password (8+ characters)"
                    autoComplete="new-password"
                    style={{ ...fieldStyle(), marginTop: 0, paddingRight: 40 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAccountPassword((v) => !v)}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#5f6f7c', display: 'flex', alignItems: 'center' }}
                  >
                    {showAccountPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <div style={{ marginTop: 8, fontSize: 12, color: '#5f6f7c', lineHeight: 1.4 }}>
                  Saving signs you out on your other devices. Forgot your current one? Sign out and tap “Forgot password?” on the sign-in screen.
                </div>
              </>
            ) : null}

            {accountPreferencesView === 'delete' ? (
              <DeleteAccountForm
                onCancel={() => setAccountPreferencesView('preferences')}
                onDeleted={handleSignedOutElsewhere}
                onHandedOver={() => void refreshCurrentSession()}
              />
            ) : null}

            {accountPreferencesView === 'email' ? (
              <>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720', marginBottom: 10 }}>Email</div>
                <EmailForm onSession={applySession} email={sessionUser.email} verified={sessionUser.emailVerified !== false} onDone={() => setAccountPreferencesView('preferences')} />
              </>
            ) : null}

            {accountPreferencesView === 'phone' ? (
              <>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720', marginBottom: 10 }}>Mobile number</div>
                <PhoneForm onSession={applySession} phone={sessionUser.phone ?? null} smsOptIn={sessionUser.smsOptIn === true} />
              </>
            ) : null}

            {accountPreferencesView === 'displayName' ? (
              <>
                <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720' }}>Name</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
                  <input
                    value={accountFirstName}
                    onChange={(event) => setAccountFirstName(event.target.value)}
                    placeholder="First name"
                    aria-label="First name"
                    autoComplete="given-name"
                    style={{ ...fieldStyle(), marginTop: 0, minWidth: 0 }}
                  />
                  <input
                    value={accountLastName}
                    onChange={(event) => setAccountLastName(event.target.value)}
                    placeholder="Last name"
                    aria-label="Last name"
                    autoComplete="family-name"
                    style={{ ...fieldStyle(), marginTop: 0, minWidth: 0 }}
                  />
                </div>
                <div style={{ marginTop: 8, fontSize: 12, color: '#5f6f7c', lineHeight: 1.4 }}>This is the name your league sees.</div>
              </>
            ) : null}

            {accountPreferencesView === 'password' || accountPreferencesView === 'displayName' ? (
              <button
                type="button"
                onClick={accountPreferencesView === 'password' ? handleUpdateOwnPassword : handleUpdateOwnDisplayName}
                disabled={accountBusy}
                style={{ marginTop: 10, width: '100%', border: 'none', borderRadius: 12, padding: '12px 14px', background: 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', color: '#fff', fontSize: 15, fontWeight: 800, cursor: accountBusy ? 'wait' : 'pointer', boxShadow: '0 6px 14px rgba(23,59,99,0.22)' }}
              >
                {accountPreferencesView === 'password' ? 'Save password' : 'Save name'}
              </button>
            ) : null}

            {accountMessage ? (
              <div
                style={{
                  marginTop: 10,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color:
                    accountMessage === 'Password updated.' || accountMessage === 'Name updated.'
                      ? '#2f5f96'
                      : '#a61b1b',
                }}
              >
                {accountMessage}
              </div>
            ) : null}

            {accountPreferencesView === 'root' ? (
              <button
                type="button"
                onClick={handleLogout}
                disabled={authBusy}
                style={{ marginTop: 10, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: '1px solid #e4ebf2', borderRadius: 14, padding: '11px 14px', background: '#f7f9fc', color: '#b42318', fontSize: 14.5, fontWeight: 800, cursor: authBusy ? 'wait' : 'pointer' }}
              >
                <LogOut size={16} />
                Sign out
              </button>
            ) : null}

            {accountPreferencesView === 'root' ? (
              <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center', gap: 16, fontSize: 12.5 }}>
                <a href="https://golfmajorspool.com/privacy.html" target="_blank" rel="noreferrer" style={{ color: '#5a6876' }}>Privacy Policy</a>
                <a href="https://golfmajorspool.com/terms.html" target="_blank" rel="noreferrer" style={{ color: '#5a6876' }}>Terms of Use</a>
                {/* The "not affiliated with the PGA TOUR, the Masters…" statement lives on the Terms page. */}
                <a href="https://golfmajorspool.com/terms.html#independent" target="_blank" rel="noreferrer" style={{ color: '#5a6876' }}>Disclaimer</a>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  ) : null;
  // The sign-in / create-account card: the page's own layout in the iPhone app, the two-panel
  // AuthScreen on the website (which adds the tabs, steps and error itself).
  const webAuth = !isNativeApp;
  const authCard = (
            <div
              style={webAuth ? { display: 'flex', flexDirection: 'column' } : {
                width: 'min(480px, calc(100vw - 48px))',
                minHeight: 344,
                background: '#fff',
                borderRadius: 24,
                padding: 22,
                boxShadow: '0 18px 40px rgba(9, 34, 51, 0.08)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {webAuth ? null : <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                {authMode === 'login' ? <LogIn size={18} color="#2f5f96" /> : <UserPlus size={18} color="#2f5f96" />}
                <div style={{ fontSize: 20, fontWeight: 900 }}>
                  {authMode === 'login' ? 'Sign in' : 'Create account'}
                </div>
              </div>}
              {pendingJoinCode && !webAuth ? (
                <div style={{ marginTop: -6, marginBottom: 14, fontSize: 14, color: '#33414d', lineHeight: 1.4 }}>
                  {authMode === 'login' ? 'Sign in' : 'Create your account'} to join <b>{pendingJoinName || `league ${pendingJoinCode}`}</b>.
                </div>
              ) : null}

              <form
                onSubmit={(e) => { e.preventDefault(); authMode === 'login' ? handleLogin() : handleRegister(); }}
                style={{ display: 'grid', gap: 12, flex: 1 }}
              >
                {authMode === 'register' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <input
                      value={registerForm.firstName}
                      onChange={(event) => setRegisterForm({ ...registerForm, firstName: event.target.value })}
                      placeholder="First name"
                      autoComplete="given-name"
                      style={{ ...fieldStyle(), minWidth: 0 }}
                    />
                    <input
                      value={registerForm.lastName}
                      onChange={(event) => setRegisterForm({ ...registerForm, lastName: event.target.value })}
                      placeholder="Last name"
                      autoComplete="family-name"
                      style={{ ...fieldStyle(), minWidth: 0 }}
                    />
                  </div>
                ) : null}

                <input
                  value={authMode === 'login' ? loginForm.email : registerForm.email}
                  onChange={(event) =>
                    authMode === 'login'
                      ? setLoginForm({ ...loginForm, email: event.target.value })
                      : setRegisterForm({ ...registerForm, email: event.target.value })
                  }
                  placeholder="Email"
                  type="email"
                  inputMode="email"
                  autoComplete={authMode === 'login' ? 'username' : 'email'}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  style={fieldStyle()}
                />
                {authMode === 'register' ? (
                  <input
                    value={registerForm.phone}
                    onChange={(event) => setRegisterForm({ ...registerForm, phone: formatPhoneInput(event.target.value) })}
                    placeholder="Mobile number (optional)"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    style={fieldStyle()}
                  />
                ) : null}
                {authMode === 'register' && registerForm.phone.trim() ? (
                  <SmsOptIn checked={registerForm.smsOptIn} onChange={(smsOptIn) => setRegisterForm({ ...registerForm, smsOptIn })} />
                ) : null}
                <div style={{ display: 'flex', alignItems: 'center', borderRadius: 14, border: '1px solid #d7e0e8', background: '#fff' }}>
                  <input
                    type={showAuthPassword ? 'text' : 'password'}
                    value={authMode === 'login' ? loginForm.password : registerForm.password}
                    onChange={(event) =>
                      authMode === 'login'
                        ? setLoginForm({ ...loginForm, password: event.target.value })
                        : setRegisterForm({ ...registerForm, password: event.target.value })
                    }
                    placeholder={authMode === 'login' ? 'Password' : 'Password (8+ characters)'}
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '12px 14px', fontSize: 15, background: 'transparent', minWidth: 0 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPassword((v) => !v)}
                    aria-label={showAuthPassword ? 'Hide password' : 'Show password'}
                    style={{ padding: '0 12px', background: 'none', border: 'none', cursor: 'pointer', color: '#5f6f7c', display: 'flex', alignItems: 'center', flexShrink: 0 }}
                  >
                    {showAuthPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {authMode === 'register' ? (
                  <label style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#5b6b79' }}>League code (optional, from your commissioner&apos;s invite)</span>
                  <input
                    value={registerForm.joinCode}
                    onChange={(event) => setRegisterForm({ ...registerForm, joinCode: event.target.value.toUpperCase() })}
                    placeholder="League code (optional)"
                    autoCapitalize="characters"
                    autoComplete="off"
                    style={fieldStyle()}
                  />
                  </label>
                ) : null}
                <button
                  type="submit"
                  style={{
                    border: 'none',
                    borderRadius: 16,
                    padding: '14px 16px',
                    background: headerSolid,
                    color: '#fff',
                    fontSize: 15,
                    fontWeight: 900,
                    cursor: authBusy ? 'wait' : 'pointer',
                  }}
                  disabled={authBusy}
                >
                  {authBusy ? (authMode === 'login' ? 'Signing in…' : 'Creating your account…') : authMode === 'login' ? 'Sign in' : 'Create account'}
                </button>
                {authMode === 'register' ? (
                  <div style={{ fontSize: 12, color: '#5f6f7c', lineHeight: 1.45, textAlign: 'center' }}>
                    By creating an account you agree to the{' '}
                    <a href="https://golfmajorspool.com/terms.html" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Terms of Use</a>
                    {' '}and{' '}
                    <a href="https://golfmajorspool.com/privacy.html" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Privacy Policy</a>, and confirm you&apos;re 18 or older.
                  </div>
                ) : null}
              </form>

              {authMode === 'register' && !webAuth && (
                <button
                  onClick={() => { setAuthMode('login'); setAuthError(''); }}
                  style={{ marginTop: 14, border: 'none', background: 'transparent', color: '#2f5f96', fontSize: 13, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  Already have an account? Tap here to sign in
                </button>
              )}

              {authMode === 'login' && (
                <div style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: '#2f5f96', display: 'flex', gap: 4, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setForgotEmail('');
                      setForgotEmailExists(false);
                      setForgotNewPassword('');
                      setForgotMessage('');
                      setForgotSent(false);
                      setResetToken(null);
                      setShowForgotNewPassword(false);
                    }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#2f5f96', fontSize: 13, fontWeight: 700, textDecoration: 'underline' }}
                  >
                    Forgot password?
                  </button>
                  {REGISTRATION_OPEN && !webAuth && (
                    <>
                      <span style={{ color: '#5b6b79' }}>or sign up</span>
                      <button
                        type="button"
                        onClick={() => { setAuthMode('register'); setAuthError(''); }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#2f5f96', fontSize: 13, fontWeight: 700, textDecoration: 'underline' }}
                      >
                        here
                      </button>
                    </>
                  )}
                </div>
              )}

              {forgotOpen && (
                <div
                  onClick={() => setForgotOpen(false)}
                  style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 400, boxShadow: '0 18px 48px rgba(9,34,51,0.25)' }}
                  >
                    {forgotSent && !forgotEmailExists ? null : <div style={{ fontSize: 18, fontWeight: 900, color: '#0f1720', marginBottom: 16 }}>Forgot Password</div>}

                    {forgotSent && !forgotEmailExists ? (
                      <ResetCodeStep
                        email={forgotEmail.trim()}
                        onBack={() => { setForgotSent(false); setForgotMessage(''); }}
                        onVerified={(token) => { setResetToken(token); setForgotEmailExists(true); setForgotNewPassword(''); setForgotMessage(''); }}
                      />
                    ) : !forgotEmailExists ? (
                      <>
                        <input
                          type="email"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="Enter your email"
                          style={{ ...fieldStyle(), width: '100%', boxSizing: 'border-box' }}
                        />
                        {forgotMessage && (
                          <div style={{ marginTop: 10, fontSize: 13, color: forgotSent ? '#1f8d4e' : '#a61b1b' }}>{forgotMessage}</div>
                        )}
                        <button
                          type="button"
                          disabled={forgotBusy}
                          onClick={async () => {
                            setForgotBusy(true);
                            setForgotMessage('');
                            setForgotSent(false);
                            try {
                              const res = await fetch('/api/auth/reset-password', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ email: forgotEmail }),
                              });
                              const data = await res.json();
                              if (data.sent) {
                                setForgotSent(true);
                                setForgotMessage(data.message);
                              } else {
                                setForgotMessage(data.error ?? 'Something went wrong. Please try again.');
                              }
                            } catch {
                              setForgotMessage('Something went wrong. Please try again.');
                            } finally {
                              setForgotBusy(false);
                            }
                          }}
                          style={{ marginTop: 14, width: '100%', border: 'none', borderRadius: 14, padding: '13px 16px', background: 'linear-gradient(135deg, #487dc2 0%, #3c6ea9 100%)', color: '#fff', fontSize: 15, fontWeight: 900, cursor: forgotBusy ? 'wait' : 'pointer' }}
                        >
                          {forgotBusy ? 'Checking…' : 'Continue'}
                        </button>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: 14, color: '#5b6b79', marginBottom: 12 }}>
                          Enter your new password below.
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', borderRadius: 14, border: '1px solid #d7e0e8', background: '#fff' }}>
                          <input
                            type={showForgotNewPassword ? 'text' : 'password'}
                            value={forgotNewPassword}
                            onChange={(e) => setForgotNewPassword(e.target.value)}
                            placeholder="New password (min 8 chars)"
                            style={{ flex: 1, border: 'none', outline: 'none', padding: '12px 14px', fontSize: 15, background: 'transparent', minWidth: 0 }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowForgotNewPassword((v) => !v)}
                            style={{ padding: '0 12px', background: 'none', border: 'none', cursor: 'pointer', color: '#5f6f7c', display: 'flex', alignItems: 'center', flexShrink: 0 }}
                          >
                            {showForgotNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {forgotMessage && (
                          <div style={{ marginTop: 10, fontSize: 13, color: forgotMessage === 'Password updated successfully.' ? '#1f8d4e' : '#a61b1b' }}>{forgotMessage}</div>
                        )}
                        <button
                          type="button"
                          disabled={forgotBusy}
                          onClick={async () => {
                            setForgotBusy(true);
                            setForgotMessage('');
                            try {
                              const res = await fetch('/api/auth/reset-password', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ token: resetToken, newPassword: forgotNewPassword }),
                              });
                              const data = await res.json();
                              if (res.ok) {
                                setForgotMessage('Password updated successfully.');
                                // The reset signed them in; reload so the app picks up the new session.
                                setTimeout(() => window.location.replace('/'), 1500);
                              } else {
                                setForgotMessage(data.error ?? 'Something went wrong.');
                              }
                            } catch {
                              setForgotMessage('Something went wrong. Please try again.');
                            } finally {
                              setForgotBusy(false);
                            }
                          }}
                          style={{ marginTop: 14, width: '100%', border: 'none', borderRadius: 14, padding: '13px 16px', background: 'linear-gradient(135deg, #315f95 0%, #284f7d 100%)', color: '#fff', fontSize: 15, fontWeight: 900, cursor: forgotBusy ? 'wait' : 'pointer' }}
                        >
                          {forgotBusy ? 'Updating…' : 'Update password'}
                        </button>
                      </>
                    )}
                    {forgotSent && !forgotEmailExists ? null : (
                    <button
                      type="button"
                      onClick={() => setForgotOpen(false)}
                      style={{ marginTop: 12, width: '100%', border: '1px solid #d7e0e8', borderRadius: 14, padding: '11px 16px', background: '#fff', color: '#5b6b79', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    )}
                  </div>
                </div>
              )}
            </div>
  );

  if (!sessionUser && webAuth) {
    return (
      <AuthScreen
        mode={authMode === 'login' ? 'login' : 'register'}
        onMode={(mode) => { setAuthMode(mode); setAuthError(''); }}
        onHome={pendingJoinCode ? undefined : () => { setLandingOpen(true); setAuthError(''); window.scrollTo(0, 0); }}
        joinName={pendingJoinCode ? pendingJoinName || `league ${pendingJoinCode}` : undefined}
        error={authError || undefined}
      >
        {authCard}
      </AuthScreen>
    );
  }

  return (
    <FounderLeagueContext.Provider value={isFounderPool}>
    <TipsProvider
      // No welcome or tips until the sign-up steps are done (email code, mobile number, Venmo in a
      // Venmo league), so nothing covers them, and the notification question is answered.
      userId={sessionUser && !needsEmailCode && !needsPhone && !needsVenmo && !showVenmoSetup && !pushAskPending ? sessionUser.id : null}
      serverTips={sessionUser?.tips}
      onWatchVideo={() => {
        handleMainTabChange('Details');
        setTimeout(() => window.dispatchEvent(new Event(OPEN_HOW_TO_EVENT)), 300);
      }}
    >
    <PushAskSheet onOpenTab={p.openTabFromPush} />
    <div
      style={{
        minHeight: '100svh',
        background:
          'radial-gradient(circle at top left, rgba(72, 126, 196, 0.18), transparent 28%), linear-gradient(180deg, #f7fbff 0%, #edf3fb 100%)',
        zoom: landscapeZoom,
      }}
    >
      {showHeaderCutInfo && <div onClick={() => setShowHeaderCutInfo(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }} />}
      {/* On the pre-tournament card the page is short: stretch it to the screen so the
          "Powered by" mark sits near the bottom instead of right under the card. */}
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: isMobile ? `2px 10px ${showFooter ? 16 : 6}px` : '32px 20px 40px', ...(fillScreen ? { display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh / var(--app-zoom, 1) - var(--app-pad-y, 0px))', boxSizing: 'border-box' as const, ...(isMobile ? { paddingBottom: signedOutFill ? 36 : 18 } : {}) } : {}) }}>
        <header
          style={{
            background: headerBg,
            color: '#fff',
            borderRadius: 28,
            padding: isMobile ? (sessionUser ? '0px 12px 2px' : '2px 12px') : (sessionUser ? '10px 28px 6px' : '10px 28px'),
            boxShadow: '0 24px 64px rgba(9, 34, 51, 0.18)',
            position: 'relative',
            // The account menu drops below the header, so it can't clip; it sits above the page.
            overflow: accountMenuOpen ? 'visible' : 'hidden',
            zIndex: accountMenuOpen ? 60 : undefined,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <img
              src="/golf-majors-pool-logo.png"
              alt="Golf Majors Pool"
              style={{
                display: 'block',
                // The logo file is cropped tight (no trophies), so it runs wider than the old one.
                width: isMobile ? 'min(100%, 320px)' : 'min(100%, 460px)',
                height: 'auto',
                objectFit: 'contain',
                background: 'transparent',
                margin: isMobile ? '18px 0 14px' : '22px 0 18px',
              }}
            />
          </div>

          {/* No tabs until the user is in a league (the join gate is all there is to do). */}
          {sessionUser && (pool || sessionLoading) ? (
            <div style={{ position: 'relative' }}>
            {/* Commissioners: the account button sits just above the divider at the right edge, over the
                Commish tab, in the empty space beside the logo (the header doesn't get taller). */}
            {canManagePool ? accountChip({ right: isMobile ? 0 : 4, bottom: isMobile ? 'calc(100% + 5px)' : 'calc(100% + 8px)' }) : null}
            <div
              ref={tabRowRef}
              style={{
                ['--tab-fs' as string]: `${tabFont}px`,
                marginTop: 0,
                paddingTop: 2,
                borderTop: '1px solid rgba(112, 202, 220, 0.18)',
                display: 'flex',
                justifyContent: 'center',
                gap: isMobile ? 0 : 4,
                flexWrap: 'nowrap',
                overflowX: 'auto',
                overscrollBehaviorX: 'contain',
                touchAction: 'pan-x',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none',
                paddingLeft: isMobile ? 4 : 32,
                paddingRight: isMobile ? 4 : 32,
                paddingBottom: 2,
              }}
            >
              {MAIN_TABS
                .filter((tab) => tab !== 'Commissioner Hub' || canManagePool)
                .map((tab) => {
                  const active = tab === mainTab;
                  if (tab === 'Reports') {
                    return (
                      <TipSpot key={tab} id="reports-menu">
                      <button
                        className="tap-target-y"
                        aria-haspopup="menu"
                        aria-expanded={reportsMenuOpen}
                        onClick={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          setReportsMenuRect({ left: r.left, top: r.bottom, width: r.width });
                          setReportsMenuOpen((open) => !open);
                        }}
                        style={{
                          border: 'none',
                          borderBottom: active ? `3px solid ${headerTabActiveColor}` : '3px solid transparent',
                          background: 'transparent',
                          color: active ? headerTabActiveColor : '#ffffff',
                          padding: isMobile ? (canManagePool ? '6px 8px 8px' : '6px 10px 8px') : '7px 12px 9px',
                          fontSize: isMobile ? 'var(--tab-fs, 13px)' : 15,
                          fontWeight: 800,
                          cursor: 'pointer',
                          lineHeight: 1.1,
                          whiteSpace: 'nowrap',
                          flex: '0 0 auto',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        Reports
                        <ChevronDown size={isMobile ? 13 : 15} style={{ transform: reportsMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                      </button>
                      </TipSpot>
                    );
                  }
                  return (
                    <button
                      key={tab}
                      className="tap-target-y"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => handleMainTabChange(tab, { refreshAfterChange: true })}
                      style={{
                        border: 'none',
                        borderBottom: active ? `3px solid ${headerTabActiveColor}` : '3px solid transparent',
                        background: 'transparent',
                        color: active ? headerTabActiveColor : '#ffffff',
                        padding: isMobile ? (canManagePool ? '6px 8px 8px' : '6px 10px 8px') : '7px 12px 9px',
                        fontSize: isMobile ? 'var(--tab-fs, 13px)' : 15,
                        fontWeight: 800,
                        cursor: 'pointer',
                        lineHeight: 1.1,
                        whiteSpace: 'nowrap',
                        flex: '0 0 auto',
                      }}
                    >
                      {tab === 'My Entries' ? 'My Entry' : tab === 'Commissioner Hub' ? hubTabLabel : tab}
                    </button>
                  );
                })}
            </div>
            </div>
          ) : null}

          {sessionUser && !canManagePool ? (
            // Sized and placed to sit inside the tab row, below the divider line above it.
            accountChip({ right: isMobile ? 10 : 22, bottom: isMobile ? 4 : 9 })
          ) : null}
        </header>

        {!sessionUser ? (
          <section
            style={{
              marginTop: 24,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              // Fill the rest of the screen so the "Powered by" mark sits near the bottom: the header
              // above takes ~160px on phones (~255px on desktop) plus the page's bottom padding. Phones
              // shrink the app with CSS zoom, so the screen height is divided back by it.
              // On phones the page itself is a full-screen column (fillScreen), so this just takes the
              // space left under the header.
              ...(isMobile ? { flex: 1 } : { minHeight: 'calc(100vh - 300px)' }),
            }}
          >
            {authCard}
            <div style={{ marginTop: 'auto', paddingTop: isMobile ? 28 : 36 }}>
              <PoweredBy size={isMobile ? 0.95 : 1} />
            </div>
          </section>
        ) : (
        <></>
        )}

        {authError ? (
          <div
            style={{
              marginTop: 16,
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
            <span>{authError}</span>
          </div>
        ) : null}

        {/* New accounts confirm their email first; in a Venmo league they then add their Venmo. */}
        {sessionUser && needsEmailCode ? (
          <VerifyEmailGate<SessionPayload>
            email={sessionUser.email}
            onSession={(payload) => {
              applySession(payload);
              settleViewAfterKeyboard();
              // No extra Venmo step here: it's asked for only in a league that uses Venmo (needsVenmo),
              // so members of other leagues, or of no league yet, go straight in.
            }}
            onSignOut={() => void handleLogout()}
          />
        ) : null}
        {sessionUser && needsPhone ? (
          <PhoneStep<SessionPayload>
            onSession={(payload) => { applySession(payload); settleViewAfterKeyboard(); }}
            onSignOut={() => void handleLogout()}
          />
        ) : null}
        {sessionUser && !needsEmailCode && !needsPhone && (showVenmoSetup || needsVenmo) ? (
          <VenmoSetupStep<SessionPayload>
            required={needsVenmo}
            leagueName={pool?.name}
            isCommissioner={pool?.role === 'commissioner'}
            onSignOut={() => void handleLogout()}
            onSession={applySession}
            onDone={() => { setShowVenmoSetup(false); settleViewAfterKeyboard(); }}
          />
        ) : null}

        {sessionUser && !needsEmailCode && !needsPhone && !showVenmoSetup && !pool && !sessionLoading ? (
          <LeagueGate<SessionPayload>
            displayName={sessionUser.displayName}
            canCreateLeague={sessionFlags.canCreateLeague}
            initialJoinCode={pendingJoinCode}
            initialJoinName={pendingJoinName}
            onSession={(payload) => { applySession(payload); setPendingJoinCode(''); settleViewAfterKeyboard(); }}
            onSignOut={() => void handleLogout()}
            onOpenPaywall={setPaywallMode}
          />
        ) : null}

        <PassCheckoutReturn<SessionPayload> onSession={(payload) => { applySession(payload); setPendingJoinCode(''); setMainTab('Commissioner Hub'); }} />

        <PaywallModal<SessionPayload>
          key={paywallMode ? JSON.stringify(paywallMode) : 'closed'}
          open={paywallMode !== null && !!sessionUser}
          mode={paywallMode}
          userId={sessionUser?.id ?? ''}
          onClose={() => setPaywallMode(null)}
          onSession={(payload) => { applySession(payload); setPendingJoinCode(''); setMainTab(paywallMode?.kind === 'create' ? 'Commissioner Hub' : 'Standings'); }}
        />

        {venmoModalOpen && sessionUser ? (
          <VenmoModal<SessionPayload>
            open
            currentVenmo={sessionUser.venmo ?? null}
            isCommissioner={pool?.role === 'commissioner'}
            onClose={() => { setVenmoModalOpen(false); setFromAccount(null); }}
            onBackToAccount={fromAccount === 'venmo' ? backToAccount : undefined}
            onSession={applySession}
            zIndex={entryFeesOpen ? 1100 : undefined}
          />
        ) : null}

        {entryFeesOpen && sessionUser && pool ? (
          <ModalHeaderContext.Provider value={commishBg}>
          <EntryFeesModal<PoolInfo>
            open
            tournaments={TOURNAMENTS.map((t) => ({ id: t.id as TournamentId, label: t.name }))}
            entryFees={pool.entryFees ?? {}}
            commissionerVenmo={sessionUser.venmo ?? null}
            paymentNote={pool.paymentNote ?? null}
            onClose={() => setEntryFeesOpen(false)}
            onPool={(next) => setPool((current) => (current ? { ...current, ...next } : next))}
            onAddVenmo={() => setVenmoModalOpen(true)}
            venmoEnabled={pool.venmoEnabled !== false}
            passPayback={pool.passPayback ?? null}
            leagueName={pool.name}
            onVenmoEnabled={async (enabled) => {
              const res = await fetch('/api/commissioner/venmo', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled }) });
              const payload = (await res.json().catch(() => ({}))) as SessionPayload & { error?: string };
              if (!res.ok) throw new Error(payload.error ?? 'Unable to change that setting.');
              applySession(payload);
            }}
          />
                  </ModalHeaderContext.Provider>
        ) : null}

        <FinalResultsPopup p={p} />
        <UnpaidFeePrompt p={p} />
        <AnnouncementPopup announcement={pool?.announcement} onSeen={() => setPool((current) => (current ? { ...current, announcement: null } : current))} />
        {announcementOpen && pool && pool.role === 'commissioner' ? (
          <ModalHeaderContext.Provider value={commishBg}>
          <PoolAnnouncementModal
            leagueName={pool.name}
            showLogo={!isFounderPool}
            headerBg={entriesTournamentBg}
            logo={isFounderPool ? <FounderPopupLogo id={entriesTournamentId} isMobile={isMobile} /> : undefined}
            onClose={() => setAnnouncementOpen(false)}
          />
                  </ModalHeaderContext.Provider>
        ) : null}

        {payWinnersOpen && pool ? (
          <PayWinnersModal<PoolInfo>
            open
            tournamentId={selectedTournament}
            tournamentLabel={TOURNAMENTS.find((t) => t.id === selectedTournament)?.name ?? 'This tournament'}
            isFinal={isTournamentFinal}
            winners={standings.slice(0, 3).map((entry) => ({ place: entry.place, userId: entry.id, name: entry.name, venmo: entry.venmo ?? null }))}
            payouts={selectedTournamentPayouts}
            sent={pool.payoutsSent?.[selectedTournament] ?? []}
            currentUserId={sessionUser?.id ?? ''}
            venmoEnabled={pool.venmoEnabled !== false}
            founder={isFounderPool}
            headerBg={headerBg}
            isMobile={isMobile}
            onClose={() => setPayWinnersOpen(false)}
            onPool={(next) => setPool((current) => (current ? { ...current, ...next } : next))}
          />
        ) : null}

        {seasonSettingsOpen && pool && pool.role === 'commissioner' ? (
          <ModalHeaderContext.Provider value={commishBg}>
          <SeasonSettingsModal<PoolInfo>
            season={pool.poolSeason ?? new Date().getFullYear()}
            enabled={pool.seasonPools?.[pool.poolSeason ?? 0]?.enabled ?? null}
            fee={pool.seasonPools?.[pool.poolSeason ?? 0]?.fee ?? null}
            plan={pool.seasonPools?.[pool.poolSeason ?? 0]?.plan ?? null}
            memberCount={pool.memberCount ?? 0}
            onPool={(next) => setPool((current) => (current ? { ...current, ...next } : next))}
            onClose={() => setSeasonSettingsOpen(false)}
          />
                  </ModalHeaderContext.Provider>
        ) : null}

        {feeTrackerOpen && pool && pool.role === 'commissioner' && sessionUser ? (
          <ModalHeaderContext.Provider value={commishBg}>
          <EntryFeeTracker<PoolInfo>
            tournamentId={entriesTournamentId}
            tournamentLabel={TOURNAMENTS.find((t) => t.id === entriesTournamentId)?.name ?? 'This tournament'}
            fee={pool.entryFees?.[entriesTournamentId] ?? 0}
            members={poolEntries.map((entry) => ({ id: entry.id, name: entry.name, hasVenmo: Boolean(entry.venmo) }))}
            // The league's commissioner (who collects the fees) is left off the list, whoever opens it.
            commissionerId={pool.commissioners?.[0]?.id ?? sessionUser.id}
            entrants={pool.payoutInfo?.[entriesTournamentId]?.entrants ?? []}
            payments={pool.entryPayments?.[entriesTournamentId] ?? {}}
            methods={pool.entryPaymentMethods?.[entriesTournamentId] ?? {}}
            onPool={(next) => setPool((current) => (current ? { ...current, ...next } : next))}
            onOpenEntryFees={() => { setFeeTrackerOpen(false); setEntryFeesOpen(true); }}
            usesVenmo={pool.venmoEnabled !== false && Boolean(pool.venmo)}
            onClose={() => setFeeTrackerOpen(false)}
          />
                  </ModalHeaderContext.Provider>
        ) : null}

        {guideOpen && pool && pool.role === 'commissioner' ? (
          <ModalHeaderContext.Provider value={commishBg}>
          <CommissionerGuide<PoolInfo>
            status={{
              venmoEnabled: pool.venmoEnabled !== false,
              seasonPool: pool.seasonPools?.[pool.poolSeason ?? 0]?.enabled ?? null,
              season: pool.poolSeason ?? new Date().getFullYear(),
              nextTournamentLabel: TOURNAMENTS.find((t) => t.id === entriesTournamentId)?.name ?? 'Next tournament',
              nextPicksOpen: pool.picksOpen?.[entriesTournamentId] === true,
            }}
            tournaments={TOURNAMENTS.map((t) => t.id as TournamentId)}
            onPool={(next) => setPool((current) => (current ? { ...current, ...next } : next))}
            onClose={() => setGuideOpen(false)}
            openEntryFees={() => { setGuideOpen(false); setEntryFeesOpen(true); }}
            openPayouts={() => { setGuideOpen(false); setPayoutPlanOpen(true); }}
            openMessage={() => { setGuideOpen(false); setPoolMessageOpen(true); }}
            openSeasonPool={() => { setGuideOpen(false); setSeasonSettingsOpen(true); }}
          />
                  </ModalHeaderContext.Provider>
        ) : null}

        {payoutPlanOpen && pool && pool.role === 'commissioner' ? (
          <ModalHeaderContext.Provider value={commishBg}>
          <PayoutPlanModal<PoolInfo>
            plan={pool.payoutPlan ?? null}
            tournamentId={entriesTournamentId}
            tournamentLabel={TOURNAMENTS.find((t) => t.id === entriesTournamentId)?.name ?? 'This tournament'}
            entryFee={pool.entryFees?.[entriesTournamentId] ?? 0}
            info={pool.payoutInfo?.[entriesTournamentId] ?? null}
            payouts={pool.payouts?.[entriesTournamentId] ?? null}
            memberCount={pool.memberCount ?? 0}
            onPool={(next) => setPool((current) => (current ? { ...current, ...next } : next))}
            onOpenEntryFees={() => { setPayoutPlanOpen(false); setEntryFeesOpen(true); }}
            onClose={() => setPayoutPlanOpen(false)}
            passPayback={pool.passPayback ?? null}
            commissionerId={pool.commissioners?.[0]?.id ?? null}
            leagueName={pool.name}
            tournaments={TOURNAMENTS.map((t) => ({ id: t.id as TournamentId, label: t.name }))}
          />
                  </ModalHeaderContext.Provider>
        ) : null}

        {poolMessageOpen && pool && pool.role === 'commissioner' ? (
          <ModalHeaderContext.Provider value={commishBg}>
          <PoolMessageModal
            tournament={{
              id: entriesTournamentId,
              label: TOURNAMENTS.find((t) => t.id === entriesTournamentId)?.name ?? 'This tournament',
              fullName: MESSAGE_TOURNAMENT_NAMES[entriesTournamentId] ?? WEEK_NAMES[entriesTournamentId],
              lockAtIso: effectiveLockTime(lockTimeOverrides[entriesTournamentId], currentTournamentMeta(entriesTournamentId)?.lockAtUtc),
              picksOpen: pool.picksOpen?.[entriesTournamentId] === true && pool.lineupLocks?.[entriesTournamentId] !== true,
            }}
            leagueName={pool.name}
            joinCode={pool.joinCode || null}
            entryFees={pool.entryFees ?? {}}
            venmoHandle={pool.venmoEnabled !== false ? pool.venmo?.handle ?? null : null}
            payoutPlan={pool.payoutPlan ?? null}
            payouts={pool.payouts ?? {}}
            passShares={Object.fromEntries(Object.entries(pool.payoutInfo ?? {}).map(([id, info]) => [id, info?.passShare ?? 0]))}
            paymentNote={pool.paymentNote ?? null}
            commissionerName={sessionUser?.displayName ?? null}
            rosterSize={REQUIRED_GOLFERS}
            salaryCap={SALARY_CAP}
            onSession={applySession}
            headerBg={entriesTournamentBg}
            logo={isFounderPool ? <FounderPopupLogo id={entriesTournamentId} isMobile={isMobile} /> : undefined}
            startOnLastCall={poolMessageLastCall}
            onClose={() => { setPoolMessageOpen(false); setPoolMessageLastCall(false); }}
          />
                  </ModalHeaderContext.Provider>
        ) : null}

        {isAppAdmin ? (
          <AdminLeaguesModal
            open={adminLeaguesOpen}
            onClose={() => setAdminLeaguesOpen(false)}
            onOpenLeague={async (leagueId) => {
              // The app admin opens any league with commissioner tools, without joining it.
              const res = await fetch('/api/leagues/switch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ leagueId }) });
              const payload = (await res.json()) as SessionPayload & { error?: string };
              if (!res.ok || payload.error) throw new Error(payload.error ?? 'Unable to open that league.');
              applySession(payload);
              setAdminLeaguesOpen(false);
              setMainTab('Commissioner Hub');
              setTimeout(() => window.scrollTo(0, 0), 50);
            }}
          />
        ) : null}

        <VenmoFallbackNotice url={venmoFallbackUrl} onClose={() => setVenmoFallbackUrl(null)} />

        <LeagueModal<SessionPayload>
          open={leagueModalOpen && !!sessionUser}
          onClose={() => { setLeagueModalOpen(false); setPendingJoinCode(''); setFromAccount(null); }}
          onBackToAccount={fromAccount === 'leagues' && !pendingJoinCode ? backToAccount : undefined}
          leagues={sessionFlags.leagues}
          activeLeagueId={pool?.id ?? null}
          activeJoinCode={pool?.joinCode ?? null}
          isCommissioner={canManagePool}
          canCreateLeague={sessionFlags.canCreateLeague}
          initialJoinCode={pendingJoinCode}
          initialJoinName={pendingJoinName}
          onSession={(payload) => { applySession(payload); setPendingJoinCode(''); setMainTab('Standings'); }}
          activePlan={pool ? {
            id: pool.id,
            name: pool.name,
            plan: pool.plan ?? 'founder',
            memberLimit: pool.memberLimit ?? null,
            memberCount: pool.memberCount ?? poolEntries.length,
            paidSeason: pool.paidSeason ?? null,
            seasonExpired: pool.seasonExpired ?? false,
          } : null}
          onOpenPaywall={setPaywallMode}
          onSignedOut={handleSignedOutElsewhere}
        />

        {sessionUser && pool && !needsEmailCode && !needsPhone && !needsVenmo && !showVenmoSetup ? (
        <>
        {/* A league whose season pass lapsed: members can't join or make picks until it's renewed. */}
        {/* On Admin, the commissioner's setup card carries the renewal (and Venmo) steps instead. */}
        {pool.seasonExpired && !(mainTab === 'Commissioner Hub' && pool.role === 'commissioner') ? (
          <div style={{ marginTop: isMobile ? 10 : 16, borderRadius: 16, border: '1px solid #e7a3a3', background: '#fbf1f1', padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 14, color: '#a61b1b', fontWeight: 700, lineHeight: 1.4 }}>
              {pool.name}&apos;s season pass has expired. {canManagePool ? 'Renew it to reopen picks and joining.' : 'Your commissioner can renew it in the app.'}
            </div>
            {canManagePool ? (
              <button
                onClick={() => setPaywallMode({ kind: 'renew', leagueId: pool.id, leagueName: pool.name, memberCount: pool.memberCount ?? poolEntries.length })}
                style={{ border: 'none', borderRadius: 12, padding: '9px 14px', background: '#173b63', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
              >
                Renew
              </button>
            ) : null}
          </div>
        ) : null}
        {/* Commissioners add their Venmo from the setup checklist on Admin instead. */}
        {pool.venmoEnabled !== false && pool.role !== 'commissioner' ? (
        <VenmoPrompt
          userId={sessionUser.id}
          hasVenmo={!!sessionUser.venmo || sessionUser.venmoDeclined === true}
          isCommissioner={false}
          onAdd={() => setVenmoModalOpen(true)}
          compact={isMobile}
          marginTop={isMobile ? 10 : 16}
        />
        ) : null}
        <PushPrompt compact={isMobile} marginTop={isMobile ? 10 : 16} onOpenTab={p.openTabFromPush} />
        {/* While picks are open: a one-tap "Get a text when picks open?" (the member's own opt-in). */}
        {pool.picksOpen?.[entriesTournamentId] === true && pool.lineupLocks?.[entriesTournamentId] !== true ? (
          <SmsPrompt
            userId={sessionUser.id}
            phone={sessionUser.phone ?? null}
            optedIn={sessionUser.smsOptIn === true}
            tournamentId={entriesTournamentId}
            tournamentLabel={TOURNAMENTS.find((t) => t.id === entriesTournamentId)?.name ?? 'This tournament'}
            compact={isMobile}
            marginTop={isMobile ? 10 : 16}
            onSession={applySession}
          />
        ) : null}
        {mainTab === 'Standings' ? (
          <section
            style={{
              marginTop: isMobile ? 12 : 24,
              display: 'flex',
              overflowX: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 0,
                flexWrap: 'nowrap',
                overflowX: 'auto',
                overflowY: 'hidden',
                width: '100%',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'thin',
                overscrollBehaviorX: 'contain',
                overscrollBehaviorY: 'none',
                touchAction: 'pan-x',
                borderBottom: '1px solid #d7e0e8',
              }}
            >
              {TOURNAMENTS.map((item, idx) => {
                const active = item.id === selectedTournament;
                // A tournament the commissioner chose to skip this season: same size, just faded, still in
                // its place so the season reads in order (tapping it shows why). One played before the
                // league started isn't faded: for a new league that would grey out most of the tabs.
                const exclusion = p.tabExclusion(item.id) === 'skipped';
                return (
                  <button
                    key={item.id}
                    onClick={() => { setSelectedTournament(item.id); setLeaderboardSearch(''); setLeaderboardViewMode('full'); setSelectedLeaderboardPlayerId(null); setLeaderboardSortMode('default'); setLeaderboardPickedSort('default'); setShowCutInfo(false); setFeedRefreshNonce((v) => v + 1); void refreshCurrentSession(); }}
                    style={{
                      border: active ? '1px solid #d7e0e8' : '1px solid rgba(0,0,0,0.1)',
                      borderBottom: active ? '1px solid #fff' : '1px solid rgba(0,0,0,0.1)',
                      background: active ? '#fff' : 'transparent',
                      color: active ? '#1f2f42' : '#46bfd1',
                      borderRadius: '10px 10px 0 0',
                      padding: isMobile ? '6px 4px 5px' : '10px 12px 9px',
                      width: isMobile ? '20%' : TOURNAMENT_CARD_WIDTH,
                      height: isMobile ? 42 : TOURNAMENT_CARD_HEIGHT,
                      boxSizing: 'border-box',
                      flex: isMobile ? '0 0 20%' : '0 0 auto',
                      textAlign: 'center',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      fontWeight: active ? 500 : 400,
                      lineHeight: 1.1,
                      boxShadow: 'none',
                      marginBottom: -1,
                      marginLeft: idx === 0 ? 0 : -1,
                      position: 'relative',
                      zIndex: active ? 1 : 0,
                    }}
                  >
                    {!isFounderPool ? (
                      <TournamentTabName id={item.id} isMobile={isMobile} scale={item.id === 'players' ? (isMobile ? 1.06 : 0.96) : 1.12} style={exclusion ? { opacity: 0.4, filter: 'grayscale(1)' } : undefined} />
                    ) : FOUNDER_TAB_FULL_LOGOS[item.id] ? (
                      // The Players (with the golfer) and The Open (with the jug in the O) as their full logos.
                      <img
                        src={FOUNDER_TAB_FULL_LOGOS[item.id]}
                        alt={item.name}
                        style={{
                          maxWidth: '100%',
                          width: item.id === 'players' ? '96%' : '100%',
                          height: isMobile ? 30 : (item.id === 'open' ? 40 : 36),
                          objectFit: 'contain',
                          display: 'block',
                          margin: '0 auto',
                          ...(exclusion ? { opacity: 0.4, filter: 'grayscale(1)' } : {}),
                        }}
                      />
                    ) : TOURNAMENT_TAB_WORDMARKS[item.id] ?? TOURNAMENT_TAB_LOGOS[item.id] ? (
                      <img
                        src={TOURNAMENT_TAB_WORDMARKS[item.id] ?? TOURNAMENT_TAB_LOGOS[item.id]}
                        alt={item.name}
                        style={{
                          maxWidth: '100%',
                          // PGA's heavy block letters read larger than the others at the same size.
                          width: item.id === 'pga' ? '80%' : '100%',
                          height: (isMobile ? (item.id === 'masters' ? 40 : item.id === 'pga' || item.id === 'players' ? 36 : 28) : (TOURNAMENT_TAB_LOGO_HEIGHTS[item.id] ?? 40)) * (item.id === 'pga' ? 0.8 : 1),
                          objectFit: 'contain',
                          display: 'block',
                          margin: '0 auto',
                          ...(exclusion ? { opacity: 0.4, filter: 'grayscale(1)' } : {}),
                        }}
                      />
                    ) : (
                      <span style={exclusion ? { opacity: 0.4 } : undefined}>{item.name}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {error ? (
          <div
            style={{
              marginTop: 18,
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
            <span>{error}</span>
          </div>
        ) : null}

        {mainTab === 'Standings' && <StandingsScreen p={p} />}

        {mainTab === 'My Entries' && <MyEntryScreen p={p} />}

        {mainTab === 'Details' && <DetailsScreen p={p} />}

        {mainTab === 'Reports' && <ReportsScreen p={p} />}

        {mainTab === 'Commissioner Hub' && <ModalHeaderContext.Provider value={commishBg}><CommissionerScreen p={p} /></ModalHeaderContext.Provider>}

        {showFooter ? (
          // On phones the page ends just past the line: enough room to clear the home bar, no more
          // (with the page's 16px and the safe-area padding, about the height of the home bar). Details
          // gets a little extra so its last line doesn't feel tight against the bottom.
          <div style={{ marginTop: fillScreen ? 'auto' : (isMobile ? 26 : 36), paddingTop: fillScreen ? (isMobile ? 26 : 36) : 0, paddingBottom: isMobile && fillScreen ? 18 : isMobile && mainTab === 'Details' ? 22 : 0 }}>
            <PoweredBy size={isMobile ? 0.85 : 0.95} />
          </div>
        ) : null}

        {commissionerMemberModalOpen && selectedCommissionerMember ? <MemberEditModal p={p} /> : null}
        {canManagePool ? <AddMemberModal p={p} /> : null}

        {activeStandingEntry ? <EntryBreakdownPopup p={p} /> : null}

        {activeStandingGolfer ? <GolferBreakdownPopup p={p} /> : null}

        {showPointsSystem ? <PointsSystemPopup p={p} /> : null}

        {/* Scorecard popup */}
        {scorecardGolferName ? <ScorecardPopup p={p} /> : null}

        {showPreviousRounds && scorecardData && scorecardGolferName && <PreviousRoundsPopup p={p} />}

        {cutScorecardGolfer && <CutScorecardPopup p={p} />}

        {reportsMenuOpen && reportsMenuRect && (() => {
          const menuW = 244;
          const vw = typeof window !== 'undefined' ? window.innerWidth : 9999;
          const left = Math.max(8, Math.min(reportsMenuRect.left, vw - menuW - 8));
          const accent = REPORT_TOURNAMENT_SOLID[selectedTournament];
          const hexToRgba = (hex: string, a: number) => {
            const h = hex.replace('#', '');
            const r = parseInt(h.slice(0, 2), 16);
            const g = parseInt(h.slice(2, 4), 16);
            const b = parseInt(h.slice(4, 6), 16);
            return `rgba(${r},${g},${b},${a})`;
          };
          const accentSoft = hexToRgba(accent, 0.09);
          const accentHover = hexToRgba(accent, 0.55);
          const reportIcon = (opt: ReportType) => {
            const p = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
            switch (opt) {
              case 'Season Standings':
                return <svg {...p}><path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" /><path d="M17 5h3v2a3 3 0 0 1-3 3" /><path d="M7 5H4v2a3 3 0 0 0 3 3" /></svg>;
              case 'Hall of Champions':
                return <svg {...p}><circle cx="12" cy="8" r="6" /><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11" /></svg>;
              case 'Player Pick Summary':
                return <svg {...p}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>;
              case 'Pool Member Pick History':
                return <svg {...p}><path d="M3 3v5h5" /><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" /><path d="M12 7v5l4 2" /></svg>;
              case 'Pool Member Pick Summary':
                return <svg {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
              case 'Player Performance Summary':
                return <svg {...p}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>;
              case 'Pool Standings History':
                return <svg {...p}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" /></svg>;
              default:
                return null;
            }
          };
          return (
            <>
              <div onClick={() => setReportsMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 1200 }} />
              <div style={{ position: 'fixed', top: reportsMenuRect.top + 4, left, width: menuW, zIndex: 1201, background: '#fff', border: '1px solid #d1dae3', borderRadius: 12, boxShadow: '0 18px 40px -6px rgba(9,34,51,0.30), 0 4px 10px rgba(9,34,51,0.10)', overflow: 'hidden' }}>
                <div style={{ height: 4, background: accent }} />
                {REPORT_OPTIONS.map((opt, i) => {
                  const isSel = selectedReport === opt;
                  return (
                    <button
                      key={opt}
                      onClick={() => { setSelectedReport(opt); setReportsMenuOpen(false); handleMainTabChange('Reports'); }}
                      onMouseEnter={(e) => { if (!isSel) { e.currentTarget.style.background = accentSoft; e.currentTarget.style.boxShadow = `inset 3px 0 0 ${accentHover}`; } }}
                      onMouseLeave={(e) => { if (!isSel) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.boxShadow = 'none'; } }}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', background: isSel ? accentSoft : 'transparent', border: 'none', borderTop: i === 0 ? 'none' : '1px solid #eef2f6', boxShadow: isSel ? `inset 3px 0 0 ${accent}` : 'none', padding: '12px 14px', fontSize: 12.5, fontWeight: 700, color: '#0f1720', cursor: 'pointer', whiteSpace: 'nowrap' }}
                    >
                      <span style={{ width: 15, height: 15, flex: '0 0 15px', color: accent, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{reportIcon(opt)}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </>
          );
        })()}

        {ppsAllPlayerPopup && <PickSummaryPlayerPopup p={p} />}

        {ppsPickPopup && <PickedByPopup p={p} />}

        {historyRoster && historyPopup && <HistoryRosterPopup p={p} />}

        {showTiebreakerRules && (
          <div
            onClick={() => { setShowTiebreakerRules(false); setTiebreakFocus(null); }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: isMobile ? 10 : 16, zIndex: 1000 }}
          >
            <div onClick={(e) => e.stopPropagation()} style={{ width: isMobile ? 'calc(100vw - 20px)' : 'min(480px, calc(100vw - 32px))', maxHeight: 'calc(100dvh - 20px)', display: 'flex', flexDirection: 'column', background: selectedTournament === 'open' ? '#F4BC41' : '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(9,34,51,0.35)', overflow: 'hidden' }}>
              <div style={{ background: headerSolid, padding: isMobile ? '10px 14px' : '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <div style={{ color: '#fff', fontSize: 17, fontWeight: 900, letterSpacing: '0.01em' }}>Tiebreaker Rules</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  {(KNOCKOUT_TAB_LOGOS[selectedTournament] ?? TOURNAMENT_TAB_LOGOS[selectedTournament]) && (
                    <GmpBadge height={isMobile ? 30 : 36} />
                  )}
                  <button aria-label="Close" onClick={() => { setShowTiebreakerRules(false); setTiebreakFocus(null); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', fontSize: 15, flexShrink: 0 }}>&#10005;</button>
                </div>
              </div>
              <div style={{ padding: isMobile ? '12px 16px 16px' : '16px 22px 20px', overflowY: 'auto' }}>
                <div style={{ fontSize: isMobile ? 12.5 : 13.5, color: selectedTournament === 'open' ? '#000000' : '#374151', lineHeight: 1.45, marginBottom: 10 }}>
                  Ranked by <strong>total points</strong>. Ties go to these steps, in order. (During play, fewest holes left goes first.)
                </div>
                {tiebreakFocus ? (
                  <div style={{ marginBottom: 10, borderRadius: 10, background: '#fff7e6', border: '1px solid #f5c76b', padding: '7px 10px', fontSize: isMobile ? 12.5 : 13.5, color: '#5c3d00', lineHeight: 1.4 }}>
                    <strong>{tiebreakFocus.winner}</strong> over <strong>{tiebreakFocus.other}</strong> at {tiebreakFocus.points % 1 === 0 ? tiebreakFocus.points : tiebreakFocus.points.toFixed(1)} pts{tiebreakFocus.detail ? <>: {tiebreakFocus.detail}</> : null}
                  </div>
                ) : null}
                <div style={{ display: 'grid', gap: 10 }}>
                  {([
                    ['tiebreak', 'Closest Tiebreaker Prediction', <>Closest guess to the champion&rsquo;s 4-round <strong>total strokes</strong>, not score to par. If the champion shoots 274, 272 beats 277.</>],
                    ['champion', 'Picked the Champion', <>The entry with the <strong>tournament winner</strong> on its roster.</>],
                    ['cuts', 'Fewest Missed Cuts', <>Fewest golfers who <strong>missed the cut</strong> (WD and DQ count).</>],
                    ['golfers', 'Best Individual Golfers', <>Higher <strong>best golfer&rsquo;s points</strong>, then 2nd best, and so on.</>],
                  ] as const).map(([step, title, body], i) => {
                    const decided = tiebreakFocus?.step === step;
                    return (
                    <div key={step} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', ...(decided ? { background: '#fff7e6', border: '2px solid #f59e0b', borderRadius: 10, padding: '6px 8px', margin: '-6px -8px' } : tiebreakFocus ? { opacity: 0.55 } : {}) }}>
                      <div style={{ flexShrink: 0, width: 24, height: 24, borderRadius: '50%', background: headerSolid, color: '#fff', fontWeight: 900, fontSize: 12.5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: isMobile ? 13.5 : 14.5, fontWeight: 800, color: '#0f1720', marginBottom: 2 }}>{title}{decided ? <span style={{ marginLeft: 6, fontSize: 10.5, fontWeight: 900, color: '#fff', background: '#d97706', borderRadius: 999, padding: '2px 7px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Decided it</span> : null}</div>
                        <div style={{ fontSize: isMobile ? 12.5 : 13.5, color: selectedTournament === 'open' ? '#1a1a1a' : '#4b5563', lineHeight: 1.45 }}>{body}</div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {showBonusPoints && <BonusPointsPopup p={p} />}

        {statLeaderboardModal !== null && <StatLeaderboardPopup p={p} />}

        {winsListPopup !== null && <WinsListPopup p={p} />}

        {pickHistoryPlayerPopup !== null && <PlayerInfoPopup p={p} />}

        {showRosterConfirm && <RosterConfirmPopup p={p} />}

        {showSubmitToast && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <div style={{ background: entriesTournamentId === 'open' ? '#F4BC41' : '#fff', borderRadius: 18, padding: '24px 28px', boxShadow: '0 18px 48px rgba(9,34,51,0.3)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <CheckCircle2 size={30} color="#1f8d4e" />
              <span style={{ fontSize: 17, fontWeight: 900, color: entriesTournamentId === 'open' ? entriesTournamentBg : '#0f1720' }}>
                Roster successfully submitted!
                {paysEntryFeeInApp ? (
                  <span style={{ display: 'block', marginTop: 4, fontSize: 14, fontWeight: 700, color: entriesTournamentId === 'open' ? entriesTournamentBg : '#5b6b79' }}>Now opening <VenmoMark tone="blue" />…</span>
                ) : null}
              </span>
            </div>
          </div>
        )}

        {showSubmittedPicksPopup && (
          <div
            onClick={() => { setShowSubmittedPicksPopup(false); setSubmittedPicksSort('alpha'); }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ background: selectedTournament === 'open' ? '#F4BC41' : '#fff', borderRadius: 20, padding: 24, width: '100%', maxWidth: 360, boxShadow: '0 18px 48px rgba(9,34,51,0.25)', maxHeight: 'calc(100vh - 80px - var(--safe-y))', display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#0f1720' }}>Submitted Picks ({submittedEntries.length})</div>
                <button
                  onClick={() => setSubmittedPicksSort((s) => (s === 'alpha' ? 'newest' : 'alpha'))}
                  style={{ marginLeft: 'auto', marginRight: 8, background: selectedTournament === 'open' ? '#173b63' : '#f0f4f8', border: 'none', borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 800, color: selectedTournament === 'open' ? '#fff' : '#5b6b79' }}
                >
                  {submittedPicksSort === 'alpha' ? 'A–Z' : 'Newest'}
                </button>
                <button
                  onClick={() => { setShowSubmittedPicksPopup(false); setSubmittedPicksSort('alpha'); }}
                  style={{ background: selectedTournament === 'open' ? '#173b63' : '#f0f4f8', border: 'none', borderRadius: 10, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 15, color: selectedTournament === 'open' ? '#fff' : '#5b6b79' }}
                >✕</button>
              </div>
              <div style={{ overflowY: 'auto', display: 'grid', gap: 8 }}>
                {[...submittedEntries].sort((a, b) => {
                  if (submittedPicksSort === 'alpha') return a.name.localeCompare(b.name);
                  const ta = a.rosterSubmittedAt?.[entriesTournamentId] ?? '';
                  const tb = b.rosterSubmittedAt?.[entriesTournamentId] ?? '';
                  if (ta !== tb) return tb.localeCompare(ta); // newest first; missing stamps sink
                  return a.name.localeCompare(b.name);
                }).map((entry) => (
                  <div key={entry.id} style={{ padding: '10px 14px', borderRadius: 12, background: selectedTournament === 'open' ? '#173b63' : '#f4f7fa', fontSize: 15, fontWeight: 700, color: selectedTournament === 'open' ? '#fff' : '#0f1720' }}>
                    {entry.name}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        </>
        ) : null}

      </div>
    </div>
    {/* A league they were in was deleted (they were signed out): say so once, after signing in. */}
    {sessionUser?.leagueDeletedNotice && !sessionLoading ? (
      <ConfirmPopup
        title="Your league was deleted"
        icon={<Trophy size={18} />}
        message={
          pool
            ? <><b>{sessionUser.leagueDeletedNotice}</b> was deleted by its commissioner, with its picks and standings. You&apos;re now in <b>{pool.name}</b>. To join another league, open Leagues from the account menu.</>
            : <><b>{sessionUser.leagueDeletedNotice}</b> was deleted by its commissioner, with its picks and standings. Your account is still here: join another league with its code (ask its commissioner), or start your own.</>
        }
        confirmLabel="OK"
        hideCancel
        onCancel={dismissLeagueDeletedNotice}
        onConfirm={dismissLeagueDeletedNotice}
      />
    ) : null}
    {signOutConfirmOpen ? (
      <ConfirmPopup
        title="Sign out?"
        icon={<LogOut size={18} />}
        message="You can sign back in any time with your email and password."
        confirmLabel="Sign out"
        onCancel={() => setSignOutConfirmOpen(false)}
        onConfirm={() => void confirmLogout()}
      />
    ) : null}
    </TipsProvider>
    </FounderLeagueContext.Provider>
  );
}
