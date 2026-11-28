import { useState } from 'react';
import type { Tournament } from '@/domain/types';
import { FilterSelect } from '@/components/ui/FilterControls';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Database,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  ScanLine,
  ShieldCheck,
  Table,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthenticatedShell, NavigationLink } from '@/components/layout/AuthenticatedShell';
import { Header } from '@/components/layout/PublicHeader';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { NewTournamentForm } from '@/features/tournaments/NewTournament';
import { OrganizerStatisticsLedger } from '@/features/dashboard/OrganizerStatisticsPage';
import { Metric } from '@/components/ui/Metric';
import { RoundTimer } from '@/features/tournaments/components/RoundTimer';
import { DraftPodCard } from '@/features/tournaments/components/DraftPodCard';
import { PodCard } from '@/features/tournaments/components/PodCard';
import { OutcomeButtons } from '@/features/tournaments/components/OutcomeButtons';
import { Standings } from '@/features/tournaments/components/Standings';
import { TournamentJoinLink } from '@/features/tournaments/components/TournamentJoinLink';
import { QrScannerModal } from '@/features/tournaments/components/QrScannerModal';
import { RoundEditor } from '@/features/trial/components/RoundEditor';
import { PodResults } from '@/features/trial/components/PodResults';
import { BattleLedger } from '@/features/tournaments/components/BattleLedger';
import { StatisticsLedger } from '@/features/player/PlayerStatisticsPage';
import { CounterPage } from '@/features/counter/CounterPage';
import type { AdminTab } from '@/features/admin/adminCache';
import {
  AdminMobileSectionNav,
  AdminSectionNav,
  type AdminSection,
} from '@/features/admin/components/AdminSectionNav';
import { AdminHome } from '@/features/admin/components/AdminHome';
import { SuperAdminPlayerManagement } from '@/features/admin/SuperAdminPlayerManagement';
import { AdminSegmented, AdminToolbar } from '@/features/admin/components/AdminToolbar';
import { AdminAccountsTable } from '@/features/admin/components/AdminAccountsTable';
import { AdminTournamentsTable } from '@/features/admin/components/AdminTournamentsTable';
import {
  ArrowGlyph,
  BalanceGlyph,
  CountUp,
  FlameTrail,
  KillTally,
  RoundPips,
  Sparkline,
  SwordLink,
} from '@/features/tournaments/components/BattleGlyphs';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { Faq } from '@/features/landing/components/Faq';
import { FinalCta } from '@/features/landing/components/FinalCta';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { ScaledFrame, ShowcaseSection, Variant } from '@/features/showcase/ShowcaseSection';
import { ShowcaseAuthProvider, ShowcaseTournamentProvider } from '@/features/showcase/providers';
import {
  podComplete,
  showcasePlayers,
  showcaseAdminOverview,
  podEmpty,
  podPartial,
  roundActive,
  roundCompleted,
  roundDraft,
  showcaseEmptyStatistics,
  showcaseFullStatistics,
  showcaseWinMethodStatistics,
  showcaseJoinPreview,
  showcaseNames,
  showcaseOrganizerTournaments,
  showcasePlayerStatistics,
  showcaseStatistics,
  showcaseTournament,
} from '@/features/showcase/fixtures';

const noop = () => undefined;

export function NavigationSection() {
  const { t } = useTranslation();
  return (
    <ShowcaseSection
      id="navigation"
      titleKey="app.showcase.navigation"
      sources={[
        'AuthenticatedShell, NavigationLink · src/components/layout/AuthenticatedShell.tsx',
        'Header · src/components/layout/PublicHeader.tsx',
        '.landing-menu · src/features/landing/components/LandingHeader.tsx',
      ]}
    >
      <Variant label="NavigationLink">
        <nav className="showcase-nav-sample" aria-label={t('app.showcase.navigation')}>
          <NavigationLink
            item={{ to: '/muestrario', label: t('app.showcase.active'), icon: LayoutDashboard }}
          />
          <NavigationLink
            item={{ to: '/dashboard', label: t('app.showcase.inactive'), icon: Trophy }}
          />
          <NavigationLink
            item={{ to: '/admin', label: 'accent', icon: ShieldCheck, accent: true }}
          />
          <NavigationLink
            item={{ to: '/dashboard', label: 'compact', compactLabel: 'compact', icon: Users }}
            compact
          />
        </nav>
      </Variant>
      <Variant label="AuthenticatedShell">
        <ScaledFrame height={620} scale={0.55}>
          <ShowcaseAuthProvider>
            <AuthenticatedShell
              tournament={{ id: showcaseTournament.id, name: showcaseTournament.name }}
            >
              <div className="app-panel">{t('app.showcase.shellContent')}</div>
            </AuthenticatedShell>
          </ShowcaseAuthProvider>
        </ScaledFrame>
      </Variant>
      <div className="grid gap-5">
        {(
          [
            ['results', [showcaseTournament]],
            ['start', [{ ...showcaseTournament, rounds: [roundCompleted, roundDraft] }]],
            [
              'players',
              [{ ...showcaseTournament, rounds: [], players: showcasePlayers.slice(0, 2) }],
            ],
            [
              'close',
              [
                {
                  ...showcaseTournament,
                  plannedRounds: 1,
                  rounds: [roundCompleted],
                },
              ],
            ],
            ['noActive', [{ ...showcaseTournament, status: 'finalizado' }]],
          ] as Array<[string, Tournament[]]>
        ).map(([state, tournaments]) => (
          <Variant key={state} label={`Dashboard · Inicio (${state})`}>
            <ScaledFrame height={state === 'noActive' ? 760 : 480} scale={0.7}>
              <ShowcaseAuthProvider>
                <ShowcaseTournamentProvider tournaments={tournaments}>
                  <Dashboard />
                </ShowcaseTournamentProvider>
              </ShowcaseAuthProvider>
            </ScaledFrame>
          </Variant>
        ))}
      </div>
      <Variant label="NewTournamentForm · repetir">
        <ScaledFrame height={1300} scale={0.55}>
          <ShowcaseAuthProvider>
            <ShowcaseTournamentProvider>
              <NewTournamentForm
                source={{
                  ...showcaseTournament,
                  // Un jugador con cuenta, para ver el aviso de los que deben unirse con el enlace.
                  players: showcaseTournament.players.map((player, index) =>
                    index === 0 ? { ...player, profileId: 'cuenta-demo' } : player,
                  ),
                }}
              />
            </ShowcaseTournamentProvider>
          </ShowcaseAuthProvider>
        </ScaledFrame>
      </Variant>
      <Variant label="Dashboard · Mis torneos">
        <ScaledFrame height={760} scale={0.6}>
          <ShowcaseAuthProvider>
            <ShowcaseTournamentProvider tournaments={showcaseOrganizerTournaments}>
              <Dashboard view="tournaments" />
            </ShowcaseTournamentProvider>
          </ShowcaseAuthProvider>
        </ScaledFrame>
      </Variant>
      <div className="grid gap-5 lg:grid-cols-2">
        <Variant label={`Header · ${t('app.showcase.signedIn')}`}>
          <ScaledFrame height={110} scale={0.45}>
            <ShowcaseAuthProvider>
              <Header />
            </ShowcaseAuthProvider>
          </ScaledFrame>
        </Variant>
        <Variant label={`Header · ${t('app.showcase.signedOut')}`}>
          <ScaledFrame height={110} scale={0.45}>
            <ShowcaseAuthProvider signedIn={false}>
              <Header />
            </ShowcaseAuthProvider>
          </ScaledFrame>
        </Variant>
      </div>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Variant label="LandingHeader">
          <ScaledFrame height={110} scale={0.5}>
            <ShowcaseAuthProvider signedIn={false}>
              <LandingHeader />
            </ShowcaseAuthProvider>
          </ScaledFrame>
        </Variant>
        <Variant label=".landing-menu">
          <ScaledFrame width={390} height={360} scale={0.8}>
            <iframe
              className="showcase-iframe"
              src="/"
              title={t('app.showcase.landingFrame')}
              loading="lazy"
            />
          </ScaledFrame>
          <p className="showcase-note">{t('app.showcase.menuHint')}</p>
        </Variant>
      </div>
    </ShowcaseSection>
  );
}

export function MetricsSection() {
  const { t } = useTranslation();
  return (
    <ShowcaseSection
      id="metrics"
      titleKey="app.showcase.metrics"
      sources={['Metric · src/components/ui/Metric.tsx']}
    >
      <div className="grid gap-5 lg:grid-cols-3">
        <Variant label="Metric">
          <div className="overview-board__metrics">
            <Metric label={t('app.tournament.activePlayers')} value={7} icon={Users} />
            <Metric label={t('app.tournament.rounds')} value="2/3" icon={Table} />
          </div>
        </Variant>
        <Variant label="Metric · trial">
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label={t('landing.trial.activePlayers')} value={7} icon={Users} />
            <Metric label={t('landing.trial.rounds')} value="2/3" />
          </div>
        </Variant>
        <Variant label="Metric · admin">
          <div className="grid gap-3">
            <Metric label={t('app.admin.metrics.accounts')} value={42} icon={Users} />
          </div>
        </Variant>
      </div>
    </ShowcaseSection>
  );
}

export function TournamentSection() {
  const { t } = useTranslation();
  const [qrOpen, setQrOpen] = useState(false);
  const trialLabels = {
    start: t('landing.trial.startRound'),
    complete: t('landing.trial.completeRound'),
    table: t('landing.trial.table'),
    players: t('landing.trial.players'),
    points: t('landing.trial.points'),
    kills: t('landing.trial.kills'),
    outcome: t('landing.trial.outcome'),
    chooseOutcome: t('landing.trial.chooseOutcome'),
    win: t('landing.trial.win'),
    loss: t('landing.trial.loss'),
    draw: t('landing.trial.draw'),
    draft: t('landing.trial.roundStatus.borrador'),
    active: t('landing.trial.roundStatus.activa'),
    completed: t('landing.trial.roundStatus.completada'),
  };
  const draftPod = roundDraft.pods[1];
  return (
    <ShowcaseTournamentProvider>
      <ShowcaseSection
        id="tournament"
        titleKey="app.showcase.tournament"
        sources={[
          'RoundTimer, DraftPodCard, PodCard, OutcomeButtons, Standings · src/features/tournaments/components/',
          'RoundEditor, PodResults · src/features/trial/components/',
          'TournamentJoinLink, QrScannerModal · src/features/tournaments/components/',
        ]}
      >
        <Variant label="RoundTimer">
          <div className="flex flex-wrap items-center gap-6">
            <span className="showcase-inline">
              <RoundTimer round={roundDraft} />
              <small>{t('app.showcase.notStarted')}</small>
            </span>
            <span className="showcase-inline">
              <RoundTimer round={roundActive} />
              <small>{t('app.showcase.running')}</small>
            </span>
            <span className="showcase-inline">
              <RoundTimer round={roundCompleted} />
              <small>{t('app.showcase.stopped')}</small>
            </span>
          </div>
          <p className="showcase-note">{t('app.showcase.timerNote')}</p>
        </Variant>
        <Variant label="DraftPodCard">
          <div className="rounds-deck__tables">
            <DraftPodCard
              pod={roundDraft.pods[0]}
              names={showcaseNames}
              isDropTarget={false}
              onDragStart={noop}
              onDragEnter={noop}
              onDragEnd={noop}
              onDrop={noop}
            />
            <DraftPodCard
              pod={draftPod}
              names={showcaseNames}
              draggedPlayer={draftPod.playerIds[0]}
              isDropTarget
              onDragStart={noop}
              onDragEnter={noop}
              onDragEnd={noop}
              onDrop={noop}
            />
          </div>
        </Variant>
        <Variant label="PodCard">
          <div className="rounds-deck__tables">
            {[
              [podEmpty, t('app.showcase.noResults')],
              [podPartial, t('app.showcase.partial')],
              [podComplete, t('app.showcase.complete')],
            ].map(([pod, label]) => (
              <div key={label as string} className="grid content-start gap-2">
                <small className="showcase-note m-0">{label as string}</small>
                <PodCard
                  tournamentId={showcaseTournament.id}
                  roundId={roundActive.id}
                  pod={pod as typeof podEmpty}
                  names={showcaseNames}
                  readOnly={false}
                  editable={false}
                  roundStartedAt={
                    pod === podComplete ? roundCompleted.startedAt : roundActive.startedAt
                  }
                />
              </div>
            ))}
            <div className="grid content-start gap-2">
              <small className="showcase-note m-0">{t('app.showcase.editable')}</small>
              <PodCard
                tournamentId={showcaseTournament.id}
                roundId={roundActive.id}
                pod={podPartial}
                names={showcaseNames}
                readOnly={false}
                editable
                roundStartedAt={roundActive.startedAt}
              />
            </div>
          </div>
        </Variant>
        <Variant label="OutcomeButtons">
          <div className="grid gap-3">
            {([undefined, 'win', 'loss', 'draw'] as const).map((outcome) => (
              <div key={outcome ?? 'none'} className="flex flex-wrap items-center gap-3">
                <code className="w-12 text-xs">{outcome ?? '—'}</code>
                <OutcomeButtons playerId={`showcase-${outcome ?? 'none'}`} outcome={outcome} />
              </div>
            ))}
          </div>
        </Variant>
        <Variant label="RoundEditor · PodResults" source="src/features/trial/components/" duplicate>
          <RoundEditor
            round={roundActive}
            tournament={showcaseTournament}
            disabled={false}
            onStart={noop}
            onResult={noop}
            onComplete={noop}
            labels={trialLabels}
          />
          <div className="mt-4 max-w-md">
            <PodResults
              pod={podComplete}
              tournament={showcaseTournament}
              roundId={roundCompleted.id}
              disabled
              onResult={noop}
              labels={trialLabels}
            />
          </div>
          <p className="showcase-note">{t('app.showcase.trialDuplicate')}</p>
        </Variant>
        <Variant label="Standings">
          <Standings />
        </Variant>
        <Variant label="TournamentJoinLink">
          <TournamentJoinLink tournamentId={showcaseTournament.id} preview={showcaseJoinPreview} />
        </Variant>
        <Variant label="QrScannerModal">
          <Button
            type="button"
            className="app-button app-button--secondary"
            onClick={() => setQrOpen(true)}
          >
            <ScanLine size={16} aria-hidden="true" />
            {t('app.showcase.openQr')}
          </Button>
          {qrOpen && <QrScannerModal preview onClose={() => setQrOpen(false)} onScan={noop} />}
        </Variant>
      </ShowcaseSection>
    </ShowcaseTournamentProvider>
  );
}

export function StatisticsSection() {
  const { t } = useTranslation();
  const glyphs = [
    [
      'CountUp',
      <strong className="text-3xl" key="c">
        <CountUp value={128} />
      </strong>,
    ],
    ['KillTally', <KillTally count={13} key="k" />],
    ['FlameTrail', <FlameTrail count={5} key="f" />],
    ['RoundPips', <RoundPips count={12} key="r" />],
    ['SwordLink', <SwordLink key="s" />],
    ['BalanceGlyph', <BalanceGlyph difference={2} key="b" />],
    ['ArrowGlyph +', <ArrowGlyph value={4} key="a1" />],
    ['ArrowGlyph −', <ArrowGlyph value={-3} key="a2" />],
    ['ArrowGlyph 0', <ArrowGlyph value={0} key="a3" />],
    ['Sparkline', <Sparkline scores={[3, 5, 4, 7, 6]} key="sp" />],
  ] as const;
  return (
    <ShowcaseSection
      id="statistics"
      titleKey="app.showcase.statistics"
      sources={[
        'BattleLedger · src/features/tournaments/components/BattleLedger.tsx',
        'BattleGlyphs · src/features/tournaments/components/BattleGlyphs.tsx',
        'StatisticsLedger · src/features/player/PlayerStatisticsPage.tsx',
        'OrganizerStatisticsLedger · src/features/dashboard/OrganizerStatisticsPage.tsx',
      ]}
    >
      <Variant label="BattleGlyphs">
        <ul className="showcase-glyphs">
          {glyphs.map(([name, glyph]) => (
            <li key={name}>
              {glyph}
              <code>{name}</code>
            </li>
          ))}
        </ul>
        <p className="showcase-note">{t('app.showcase.arrowNote')}</p>
      </Variant>
      <Variant label={`BattleLedger · ${t('app.showcase.complete')}`}>
        <BattleLedger
          statistics={showcaseFullStatistics}
          winMethods={showcaseWinMethodStatistics}
        />
      </Variant>
      <Variant label={`BattleLedger · ${t('app.common.round', { number: 1 })}`}>
        <BattleLedger statistics={showcaseStatistics} />
      </Variant>
      <Variant label={`BattleLedger · ${t('app.showcase.noResults')}`}>
        <BattleLedger statistics={showcaseEmptyStatistics} />
      </Variant>
      <Variant label="OrganizerStatisticsLedger">
        <OrganizerStatisticsLedger tournaments={showcaseOrganizerTournaments} />
      </Variant>
      <Variant label="StatisticsLedger">
        <StatisticsLedger {...showcasePlayerStatistics} />
      </Variant>
    </ShowcaseSection>
  );
}

export function CounterSection() {
  return (
    <ShowcaseSection
      id="counter"
      titleKey="app.shell.counter"
      sources={['CounterPage · src/features/counter/CounterPage.tsx']}
    >
      <Variant label="CounterPage">
        <div className="showcase-counter">
          <CounterPage />
        </div>
      </Variant>
    </ShowcaseSection>
  );
}

export function LandingSection() {
  const { t } = useTranslation();
  return (
    <ShowcaseSection
      id="landing"
      titleKey="app.showcase.landing"
      sources={[
        'LandingPage · src/features/landing/LandingPage.tsx',
        'src/features/landing/components/*.tsx',
      ]}
    >
      <p className="showcase-note m-0">{t('app.showcase.landingRemoved')}</p>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Variant
          label={`IntroScene · NightScroll · PodPlanner · TwoSides (${t('app.showcase.desktop')})`}
        >
          <ScaledFrame height={800} scale={0.5}>
            <iframe
              className="showcase-iframe"
              src="/"
              title={t('app.showcase.landingFrame')}
              loading="lazy"
            />
          </ScaledFrame>
        </Variant>
        <Variant label={`LandingPage (${t('app.showcase.mobile')})`}>
          <ScaledFrame width={390} height={760} scale={0.55}>
            <iframe
              className="showcase-iframe"
              src="/"
              title={t('app.showcase.landingFrame')}
              loading="lazy"
            />
          </ScaledFrame>
        </Variant>
      </div>
      <p className="showcase-note m-0">{t('app.showcase.landingFrameHint')}</p>
      <ShowcaseAuthProvider signedIn={false}>
        <div className="landing-theme grid gap-5">
          <Variant label="Faq" className="showcase-variant--bleed">
            <Faq />
          </Variant>
          <Variant label="FinalCta" className="showcase-variant--bleed">
            <FinalCta />
          </Variant>
          <Variant label="LandingFooter" className="showcase-variant--bleed">
            <LandingFooter />
          </Variant>
        </div>
      </ShowcaseAuthProvider>
    </ShowcaseSection>
  );
}

export function AdminSection() {
  const { t } = useTranslation();
  const [section, setSection] = useState<AdminTab>('overview');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'activo' | 'finalizado'>('all');
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [trendPeriod, setTrendPeriod] = useState<'week' | 'month'>('month');
  const [playerSearch, setPlayerSearch] = useState('');
  const [role, setRole] = useState<'all' | 'organizer' | 'player' | 'admin'>('all');
  const overview = showcaseAdminOverview;
  const adminSections: AdminSection[] = [
    { id: 'overview', label: t('app.admin.tabs.overview'), icon: LayoutDashboard },
    { id: 'accounts', label: t('app.admin.tabs.accounts'), icon: Users, count: 6 },
    { id: 'tournaments', label: t('app.admin.tabs.tournaments'), icon: Trophy, count: 5 },
    {
      id: 'players',
      label: t('app.admin.tabs.players'),
      shortLabel: t('app.admin.tabsShort.players'),
      icon: UserCheck,
      count: 58,
    },
    {
      id: 'details',
      label: t('app.admin.tabs.details'),
      shortLabel: t('app.admin.tabsShort.details'),
      icon: Database,
    },
    { id: 'activity', label: t('app.admin.tabs.activity'), icon: Activity },
    { id: 'access', label: t('app.admin.tabs.access'), icon: KeyRound },
  ];
  const profilesById = new Map(overview.profiles.map((profile) => [profile.id, profile]));
  const tournaments = overview.tournaments.filter(
    (tournament) =>
      (status === 'all' || tournament.status === status) &&
      tournament.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const tournamentsTable = (view: 'table' | 'cards') => (
    <div className="app-panel admin-panel">
      <AdminTournamentsTable
        tournaments={tournaments}
        profilesById={profilesById}
        isSuperAdmin
        onDelete={noop}
        view={view}
        sort={{ key: 'fecha', direction: 'desc' }}
        onSort={noop}
        maxPlayers={22}
        onOpenOrganizer={noop}
      />
    </div>
  );
  return (
    <ShowcaseSection
      id="admin"
      titleKey="app.showcase.admin"
      sources={[
        'AdminDashboard · src/features/admin/AdminDashboard.tsx',
        'src/features/admin/components/*.tsx',
      ]}
    >
      <Variant label="AuthenticatedShell · sidebarSections · AdminSectionNav · AdminHome">
        <ScaledFrame height={1500} scale={0.6}>
          <ShowcaseAuthProvider>
            <AuthenticatedShell
              wide
              sidebarSections={{
                title: t('app.admin.title'),
                render: (collapsed) => (
                  <AdminSectionNav
                    sections={adminSections}
                    active={section}
                    onSelect={setSection}
                    note={t('app.admin.description')}
                    collapsed={collapsed}
                  />
                ),
                renderMobile: () => (
                  <AdminMobileSectionNav
                    sections={adminSections}
                    active={section}
                    onSelect={setSection}
                  />
                ),
              }}
            >
              <div className="admin-console">
                <AdminHome
                  overview={overview}
                  accountCount={7}
                  adminCount={1}
                  isSuperAdmin
                  period={trendPeriod}
                  onPeriod={setTrendPeriod}
                  onOpenAccount={noop}
                />
              </div>
            </AuthenticatedShell>
          </ShowcaseAuthProvider>
        </ScaledFrame>
      </Variant>
      <Variant label={`AdminMobileSectionNav (${t('app.showcase.mobile')})`}>
        <ScaledFrame width={390} height={140} scale={0.9}>
          <AdminMobileSectionNav sections={adminSections} active={section} onSelect={setSection} />
        </ScaledFrame>
      </Variant>
      <Variant label="AdminToolbar · AdminSegmented · FilterSelect">
        <div className="app-panel admin-panel">
          <AdminToolbar
            search={search}
            onSearch={setSearch}
            searchLabel={t('app.admin.tournaments.search')}
            total={t('app.admin.shownOfTotal', { shown: tournaments.length, total: 5 })}
            actions={
              <>
                <AdminSegmented
                  label={t('app.admin.view.label')}
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'table', label: t('app.admin.view.table'), icon: Table },
                    { value: 'cards', label: t('app.admin.view.cards'), icon: LayoutGrid },
                  ]}
                />
                <FilterSelect
                  label={t('app.admin.filters.status')}
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: 'all', label: t('app.admin.filters.all'), count: 5 },
                    { value: 'activo', label: t('app.admin.filters.active'), count: 2 },
                    { value: 'finalizado', label: t('app.admin.filters.finished'), count: 3 },
                  ]}
                />
              </>
            }
          />
        </div>
      </Variant>
      <Variant label="AdminToolbar · FilterSelect">
        <div className="app-panel admin-panel">
          <AdminToolbar
            search=""
            onSearch={noop}
            searchLabel={t('app.admin.accounts.search')}
            total={t('app.admin.total', { count: 6 })}
            actions={
              <FilterSelect
                label={t('app.admin.filters.role')}
                value={role}
                onChange={setRole}
                options={[
                  { value: 'all', label: t('app.admin.filters.all'), count: 6 },
                  { value: 'organizer', label: t('app.admin.filters.organizers'), count: 3 },
                  { value: 'player', label: t('app.admin.filters.players'), count: 2 },
                  { value: 'admin', label: t('app.admin.filters.admins'), count: 1 },
                ]}
              />
            }
          />
        </div>
      </Variant>
      <Variant label={`AdminTournamentsTable · ${t('app.admin.view.table')}`}>
        {tournamentsTable('table')}
      </Variant>
      <Variant label={`AdminTournamentsTable · ${t('app.admin.view.cards')}`}>
        {tournamentsTable('cards')}
      </Variant>
      <Variant label="SuperAdminPlayerManagement">
        <ShowcaseAuthProvider superAdmin>
          <SuperAdminPlayerManagement
            search={playerSearch}
            tournamentFilter=""
            sortValue=""
            page={1}
            onChange={(changes) => {
              if (typeof changes.q === 'string') setPlayerSearch(changes.q);
            }}
            preview={[
              {
                ...showcaseTournament,
                // Un jugador vinculado a una cuenta, para ver su etiqueta y "Editar" desactivado.
                players: showcaseTournament.players.map((player, index) =>
                  index === 0 ? { ...player, profileId: 'acc-1' } : player,
                ),
              },
            ]}
          />
        </ShowcaseAuthProvider>
      </Variant>
      <Variant label="AdminAccountsTable">
        <div className="app-panel admin-panel">
          <AdminAccountsTable
            profiles={overview.profiles}
            managedUsersById={new Map()}
            isSuperAdmin={false}
            sort={{ key: 'registro', direction: 'desc' }}
            onSort={noop}
            onOpen={noop}
            onEdit={noop}
            onDelete={noop}
          />
        </div>
      </Variant>
    </ShowcaseSection>
  );
}
