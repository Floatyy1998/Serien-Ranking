/**
 * Vorschau-Zustände für die neuen Sektionen. Nur im Dev-Server sichtbar
 * (`/dev/ui-preview`) — echte Daten liegen erst vor, wenn genug geschaut wurde
 * bzw. das Backend das Abbruch-Aggregat schreibt.
 */

import { useEffect, useMemo, useState, type ContextType } from 'react';
import type { Series } from '../../types/Series';
import { AuthContext } from '../../contexts/AuthContext';
import { RatingFolderSheet } from '../Ratings/RatingFolderSheet';
import {
  BookmarkAdd,
  Delete as DeleteIcon,
  Send,
  Star as StarIcon,
  VisibilityOff,
} from '@mui/icons-material';
import { AddToListButton } from '../../components/detail/AddToListButton';
import '../SeriesDetail/SeriesDetailPage.css';
import type { SharedList } from '../../lib/rating/sharedList';
import { renderListCollage } from '../../services/share/listCollage';
import { listSubtitle } from '../SharedList/listSubtitle';
import { SharedListPage } from '../SharedList/SharedListPage';
import { ShareFolderSheet } from '../Ratings/ShareFolderSheet';
import {
  EmojiEvents,
  ListAlt,
  Group,
  InfoOutlined,
  LocalFireDepartment,
  Movie,
  PlayCircle,
  PersonAddAlt1,
  Public,
  Timer,
  Tv,
} from '@mui/icons-material';
import { PageHeader, TabSwitcher } from '../../components/ui';
import { QuickFilterPanel } from '../../components/ui/input/QuickFilterPanel';
import { ratingsQuickFilters } from '../../components/ui/input/QuickFilterConstants';
import {
  RatingFolderActionsSheet,
  RatingFolderBar,
  RatingFolderGrid,
} from '../Ratings/RatingFolderGrid';
import '../Ratings/RatingsPage.css';
import { WatchNextHeader } from '../WatchNext/components/WatchNextHeader';
import '../WatchNext/WatchNextPage.css';
import { MediaActionsSheet } from '../../features/mediaActions/MediaActionsSheet';
import { MediaCarouselSection } from '../HomePage/sections/MediaCarouselSection';
import { PodiumSection } from '../Leaderboard/PodiumSection';
import { RankingList } from '../Leaderboard/RankingList';
import { SelfStandBand } from '../Leaderboard/SelfStandBand';
import { TrophyHistory } from '../Leaderboard/TrophyHistory';
import type { LeaderboardEntry, MonthlyTrophy } from '../../types/Leaderboard';
import '../Leaderboard/LeaderboardPage.css';
import { useTheme } from '../../contexts/ThemeContext';
import { SeriesListContext, useSeriesList } from '../../contexts/SeriesListContext';
import { MovieListContext } from '../../contexts/MovieListContext';
import { WatchPlanSheet } from '../Calendar/WatchPlanSheet';
import '../Calendar/WatchPlan.css';
import type { WatchPlanEntry } from '../../lib/watch/watchPlan';
import { ProviderChangeNotification } from '../../components/ui/notification/ProviderChangeNotification';
import { ProfileItemCard } from '../../components/ui/item/ProfileItemCard';
import { PLACEHOLDER_SVG } from '../../lib/image/posterPlaceholder';
import { FilmKalenderCard } from '../FilmKalender/FilmKalenderCard';
import type { FilmReleaseEntry } from '../FilmKalender/filmReleaseData';
import '../AnimeSeason/AnimeSeasonPage.css';
import { FriendComparisonCard } from '../FriendProfile/FriendComparisonCard';
import { FriendCurrentlyWatchingCard } from '../FriendProfile/FriendCurrentlyWatchingCard';
import { FriendPetCard } from '../FriendProfile/FriendPetCard';
import { IncomingRequestActions } from '../FriendProfile/IncomingRequestActions';
import { FriendAnticipationSection } from '../FriendProfile/FriendAnticipationSection';
import type { Pet } from '../../types/pet.types';
import '../FriendProfile/FriendProfilePage.css';
import { CountdownHeroCard } from '../Countdown/CountdownHeroCard';
import { CountdownListItem } from '../Countdown/CountdownListItem';
import { CountdownBanner } from '../HomePage/cards/CountdownBanner';
import type { SeriesCountdown } from '../../hooks/watch/useSeriesCountdowns';
import type { MovieCountdown } from '../../lib/watch/movieCountdown';
import { DropOffView } from '../SeriesDetail/sections/DropOffSection';
import type { CatchUpPlan, CatchUpVariant } from '../../lib/watch/catchUpPlan';
import type { DropOffInsight } from '../../lib/watch/dropOff';
import { SingleEpisodeCard, EpisodeGroupCard } from '../Calendar/EpisodeCard';
import {
  DateGroupHeader,
  MovieCard,
  SearchBar as HistorySearchBar,
  SeriesAccordion,
  SingleEpisodeCard as HistoryEpisodeCard,
  TimeRangeChips as HistoryTimeChips,
} from '../RecentlyWatched/RecentlyWatchedComponents';
import type { WatchedEpisode, WatchedMovie } from '../RecentlyWatched/EpisodeDataManager';
import { CalendarViewModeContext } from '../Calendar/calendarViewMode';
import type { WeeklyEpisode } from '../../hooks/watch/useWeeklyEpisodes';
import '../Countdown/CountdownPage.css';
import '../Calendar/CalendarPage.css';
import '../RecentlyWatched/RecentlyWatchedPage.css';

const DAY_MS = 24 * 60 * 60 * 1000;
const inDays = (days: number) => new Date(Date.now() + days * DAY_MS);

const variant = (over: Partial<CatchUpVariant> = {}): CatchUpVariant => ({
  episodes: 41,
  hours: 28,
  projectedDate: inDays(133),
  willMakeIt: false,
  daysLate: 86,
  ...over,
});

const plan = (over: Partial<CatchUpPlan> = {}): CatchUpPlan => ({
  shouldShow: true,
  daysUntilTarget: 47,
  episodesPerWeek: 4.2,
  requiredPerWeek: 6.1,
  current: variant(),
  withoutFiller: null,
  fillerSavesIt: false,
  ...over,
});

const insight = (over: Partial<DropOffInsight> = {}): DropOffInsight => ({
  shouldShow: true,
  decided: 143,
  completionRate: 0.29,
  seasons: [
    { seasonNumber: 1, quitters: 12, share: 0.08 },
    { seasonNumber: 2, quitters: 61, share: 0.43 },
    { seasonNumber: 3, quitters: 20, share: 0.14 },
    { seasonNumber: 4, quitters: 8, share: 0.06 },
  ],
  worstSeason: { seasonNumber: 2, quitters: 61, share: 0.43 },
  holdPoint: { episodeNumber: 6, completionAfter: 0.89 },
  ...over,
});

const Case = ({ label, children }: { label: string; children: React.ReactNode }) => {
  const { currentTheme } = useTheme();
  return (
    <div style={{ marginBottom: 18 }}>
      <p
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          margin: '0 0 6px 0',
          color: currentTheme.text.muted,
        }}
      >
        {label}
      </p>
      {children}
    </div>
  );
};

const countdown = (seriesId: number, title: string, daysUntil: number): SeriesCountdown => ({
  seriesId,
  title,
  posterUrl: PLACEHOLDER_SVG,
  nextDate: inDays(daysUntil).toISOString().slice(0, 10),
  daysUntil,
  seasonNumber: 2,
  type: 'season-start',
});

const movieCountdown = (
  movieId: number,
  title: string,
  daysUntil: number,
  release: MovieCountdown['release']
): MovieCountdown => ({
  type: 'movie-release',
  movieId,
  title,
  posterUrl: PLACEHOLDER_SVG,
  nextDate: inDays(daysUntil).toISOString().slice(0, 10),
  daysUntil,
  release,
});

const noop = () => {};

/** Aufhol-Plan: in der Hero-Karte und als Zeile in den Listenkarten, im echten Grid. */
export const CatchUpPreview = () => (
  <div className="cd-list" style={{ padding: 16 }}>
    <CountdownHeroCard
      item={countdown(1, 'One Piece', 12)}
      onClick={noop}
      plan={plan({
        current: variant({ episodes: 30, daysLate: 24 }),
        withoutFiller: variant({ episodes: 19, willMakeIt: true, daysLate: 0 }),
        fillerSavesIt: true,
      })}
    />
    <p className="cd-section-label">Weitere (6)</p>
    <CountdownListItem
      item={countdown(2, 'Percy Jackson: Die Serie', 13)}
      index={0}
      onClick={noop}
    />
    <CountdownListItem
      item={countdown(3, 'Abbott Elementary', 67)}
      index={1}
      onClick={noop}
      plan={plan({
        episodesPerWeek: 0,
        requiredPerWeek: 0.6,
        current: variant({ episodes: 5, projectedDate: null }),
      })}
    />
    <CountdownListItem
      item={countdown(4, 'Blade Runner 2099', 17)}
      index={2}
      onClick={noop}
      plan={plan()}
    />
    <CountdownListItem
      item={countdown(5, 'Only Murders in the Building', 30)}
      index={3}
      onClick={noop}
      plan={plan({
        requiredPerWeek: 1.2,
        current: variant({ episodes: 6, willMakeIt: true, daysLate: 0, projectedDate: inDays(10) }),
      })}
    />
    <CountdownListItem
      item={movieCountdown(8, 'Avengers: Doomsday', 28, 'cinema')}
      index={4}
      onClick={noop}
    />
    <CountdownListItem
      item={movieCountdown(9, 'Knives Out 4', 41, 'digital')}
      index={4}
      onClick={noop}
    />
    <CountdownListItem item={countdown(6, 'Harry Potter', 47)} index={4} onClick={noop} />
    <CountdownListItem item={countdown(7, 'Ahsoka', 74)} index={5} onClick={noop} />
  </div>
);

const recentStarts = [
  { ...countdown(11, 'Stranger Things', -1), seasonNumber: 5 },
  movieCountdown(12, 'Avengers: Doomsday', -2, 'cinema'),
  { ...countdown(13, 'One Punch Man', -4), type: 'mid-season-return' as const },
  movieCountdown(14, 'Knives Out 4', -6, 'digital'),
];

/** „Gerade gestartet“: zweites Banner auf der Startseite und Abschnitt der Countdown-Seite. */
export const RecentStartsPreview = () => (
  <div style={{ padding: '16px 0' }}>
    <div style={{ padding: '0 20px' }}>
      <Case label="Startseite, wenn kein Start angekündigt ist">{null}</Case>
    </div>
    <CountdownBanner countdown={recentStarts[0]} totalCount={recentStarts.length} navigate={noop} />
    <div style={{ padding: '24px 20px 0' }}>
      <Case label="Countdown-Seite (/countdowns)">{null}</Case>
      <TabSwitcher
        className="cd-tabs"
        tabs={[
          { id: 'all', label: 'Alle', count: 26 },
          { id: 'series', label: 'Serien', count: 22 },
          { id: 'movies', label: 'Filme', count: 4 },
          { id: 'recent', label: 'Gerade gestartet', count: recentStarts.length },
        ]}
        activeTab="recent"
        onTabChange={noop}
      />
      <div className="cd-list cd-list--flat">
        {recentStarts.map((item, i) => (
          <CountdownListItem key={i} item={item} index={i} onClick={noop} />
        ))}
      </div>
    </div>
  </div>
);

/** Film-Countdowns: Startseiten-Banner, Filter und gemischte Liste. */
export const CountdownMoviesPreview = () => (
  <div style={{ padding: '16px 0' }}>
    <CountdownBanner
      countdown={movieCountdown(8, 'Avengers: Doomsday', 28, 'cinema')}
      totalCount={5}
      navigate={noop}
    />
    <div style={{ padding: '0 20px' }}>
      <TabSwitcher
        className="cd-tabs"
        tabs={[
          { id: 'all', label: 'Alle', count: 5 },
          { id: 'series', label: 'Serien', count: 2 },
          { id: 'movies', label: 'Filme', count: 3 },
        ]}
        activeTab="all"
        onTabChange={noop}
      />
      <div className="cd-list">
        <CountdownHeroCard
          item={movieCountdown(8, 'Avengers: Doomsday', 28, 'cinema')}
          onClick={noop}
        />
        <p className="cd-section-label">Weitere (4)</p>
        <CountdownListItem
          item={countdown(2, 'Percy Jackson: Die Serie', 30)}
          index={0}
          onClick={noop}
        />
        <CountdownListItem
          item={movieCountdown(9, 'Knives Out 4', 41, 'digital')}
          index={1}
          onClick={noop}
        />
        <CountdownListItem
          item={movieCountdown(10, 'The Batman: Part II', 0, 'unknown')}
          index={2}
          onClick={noop}
        />
        <CountdownListItem item={countdown(7, 'Ahsoka', 74)} index={3} onClick={noop} />
      </div>
    </div>
  </div>
);

/** Aussteiger-Radar: Sektion auf der Serien-Detailseite. Kopfzeile klappt auf. */
export const DropOffPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div style={{ padding: 16 }}>
      <Case label="Serie bricht in Staffel 2 weg (aufklappbar)">
        <DropOffView insight={insight()} currentTheme={currentTheme} isMobile={false} />
      </Case>

      <Case label="Hält ihr Publikum">
        <DropOffView
          insight={insight({
            completionRate: 0.82,
            worstSeason: null,
            holdPoint: null,
            seasons: [
              { seasonNumber: 1, quitters: 9, share: 0.06 },
              { seasonNumber: 2, quitters: 7, share: 0.05 },
            ],
          })}
          currentTheme={currentTheme}
          isMobile={false}
        />
      </Case>

      <Case label="Harter Einstieg, danach stabil">
        <DropOffView
          insight={insight({
            completionRate: 0.55,
            worstSeason: null,
            holdPoint: { episodeNumber: 3, completionAfter: 0.91 },
          })}
          currentTheme={currentTheme}
          isMobile={false}
        />
      </Case>

      <Case label="Zu wenig Daten (rendert nichts)">
        <DropOffView insight={null} currentTheme={currentTheme} isMobile={false} />
      </Case>
    </div>
  );
};

/* Provider-Wechsel bei ausgeblendeten Serien — Angebot zum Wiedereinblenden. */

const POSTER = PLACEHOLDER_SVG;

const hiddenChange = (id: number, title: string, providers: string[]) => ({
  series: { id, title, poster: { poster: POSTER } },
  addedProviders: providers,
  removedProviders: [],
  currentProviders: providers,
});

export const UnhideProviderPreview = () => (
  <div style={{ padding: 16 }}>
    <Case label="Eine ausgeblendete Serie ist zurueck">
      <ProviderChangeNotification
        variant="hidden"
        changes={[hiddenChange(1, 'The Expanse', ['Amazon Prime Video'])]}
        onDismiss={() => {}}
        onUnhide={() => {}}
      />
    </Case>

    <Case label="Mehrere — mit Karussell und langem Titel">
      <ProviderChangeNotification
        variant="hidden"
        changes={[
          hiddenChange(2, 'Der Herr der Ringe: Die Ringe der Macht', ['Amazon Prime Video']),
          hiddenChange(3, 'Dark', ['Netflix', 'Joyn Plus']),
          hiddenChange(4, 'Fringe', ['Disney Plus']),
        ]}
        onDismiss={() => {}}
        onUnhide={() => {}}
      />
    </Case>

    <Case label="Zum Vergleich: normaler Provider-Wechsel">
      <ProviderChangeNotification
        changes={[hiddenChange(5, 'Severance', ['Apple TV Plus'])]}
        onDismiss={() => {}}
      />
    </Case>
  </div>
);

/* Freundesprofil: Titel des Freundes in die eigene Liste uebernehmen. */

const provider = (name: string) => ({ id: 1, name, logo: POSTER });

export const FriendAddCardPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div style={{ padding: 16 }}>
      <Case label="Karten-Raster wie auf dem Freundesprofil">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
            gap: 12,
          }}
        >
          <ProfileItemCard
            title="Dark"
            posterUrl={POSTER}
            isMovie={false}
            rating={9.1}
            progress={64}
            statusText="S2 · E5"
            providers={[provider('Netflix')]}
            year="2017"
            genres="Mystery"
            currentTheme={currentTheme}
            onClick={() => {}}
            onAdd={() => {}}
          />
          <ProfileItemCard
            title="Severance"
            posterUrl={POSTER}
            isMovie={false}
            rating={8.7}
            progress={100}
            providers={[provider('Apple TV Plus'), provider('Netflix')]}
            year="2022"
            genres="Drama"
            currentTheme={currentTheme}
            onClick={() => {}}
            inList
            onAdd={() => {}}
          />
          <ProfileItemCard
            title="Der Herr der Ringe: Die Gefaehrten"
            posterUrl={POSTER}
            isMovie
            rating={9.4}
            watched
            providers={[]}
            year="2001"
            genres="Fantasy"
            currentTheme={currentTheme}
            onClick={() => {}}
            adding
            onAdd={() => {}}
          />
          <ProfileItemCard
            title="Ohne Hinzufuegen-Knopf"
            posterUrl={POSTER}
            isMovie={false}
            rating={7.2}
            progress={18}
            statusText="Kap. 23 / 125"
            mediaType="none"
            providers={[provider('Disney Plus')]}
            year="2019"
            genres="Action"
            currentTheme={currentTheme}
            onClick={() => {}}
          />
        </div>
      </Case>
    </div>
  );
};

const folge = (over: Partial<WeeklyEpisode> = {}): WeeklyEpisode => ({
  seriesId: 95396,
  seriesTitle: 'Severance',
  poster: PLACEHOLDER_SVG,
  seasonNumber: 2,
  episodeNumber: 7,
  episodeName: 'Chikhai Bardo',
  airDate: '2026-09-18',
  watched: false,
  seasonIndex: 1,
  episodeIndex: 6,
  runtime: 48,
  providerNames: [],
  providers: [],
  userRating: 0,
  ...over,
});

const addSlot = (zustand: 'frei' | 'laeuft' | 'drin') => ({
  inList: () => zustand === 'drin',
  adding: () => zustand === 'laeuft',
  add: () => {},
});

/** Fremder Kalender: der Knopf, der eine Serie in die eigene Liste holt. */
export const FriendCalendarAddPreview = () => (
  <div style={{ padding: 16 }}>
    {(['frei', 'laeuft', 'drin'] as const).map((zustand) => (
      <Case
        key={zustand}
        label={
          zustand === 'frei'
            ? 'Noch nicht in meiner Liste'
            : zustand === 'laeuft'
              ? 'Wird hinzugefügt'
              : 'Schon in meiner Liste'
        }
      >
        <CalendarViewModeContext.Provider value={{ readOnly: true, addToList: addSlot(zustand) }}>
          <div className="cal-day-episodes" style={{ display: 'grid', gap: 10, maxWidth: 300 }}>
            <SingleEpisodeCard
              ep={folge({ userRating: 8.4 })}
              backdropSrc={undefined}
              onMarkWatched={() => {}}
              onRateSeries={() => {}}
            />
            <SingleEpisodeCard
              ep={folge({ watched: true, episodeNumber: 6, episodeName: 'Attila' })}
              backdropSrc={undefined}
              onMarkWatched={() => {}}
              onRateSeries={() => {}}
            />
            <EpisodeGroupCard
              group={{
                seriesId: 1396,
                seriesTitle: 'Breaking Bad',
                episodes: [
                  folge({ seriesId: 1396, seriesTitle: 'Breaking Bad', episodeNumber: 3 }),
                  folge({
                    seriesId: 1396,
                    seriesTitle: 'Breaking Bad',
                    episodeNumber: 4,
                    episodeIndex: 3,
                    watched: true,
                  }),
                ],
              }}
              backdropSrc={undefined}
              isExpanded={false}
              onToggle={() => {}}
              onMarkWatched={() => {}}
              onRateSeries={() => {}}
            />
          </div>
        </CalendarViewModeContext.Provider>
      </Case>
    ))}
  </div>
);

/** Verlauf: ein Tag mit Folgen und Filmen nebeneinander. */
const historyEpisode: WatchedEpisode = {
  seriesId: 1396,
  seriesName: 'Breaking Bad',
  seriesPoster: PLACEHOLDER_SVG,
  seasonIndex: 2,
  episodeIndex: 6,
  episodeName: 'Fly',
  episodeNumber: 10,
  seasonNumber: 3,
  firstWatchedAt: new Date(),
  watchCount: 1,
  daysAgo: 0,
  dateSource: 'firstWatched',
};

const historyMovie = (over: Partial<WatchedMovie> = {}): WatchedMovie => ({
  movieId: 693134,
  title: 'Dune: Part Two',
  poster: PLACEHOLDER_SVG,
  watchedAt: new Date(),
  daysAgo: 0,
  rating: 9.2,
  runtime: 167,
  year: '2024',
  dateSource: 'watched',
  ...over,
});

export const HistoryMoviesPreview = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('dune');
  const [days, setDays] = useState(30);
  const group = [
    { ...historyEpisode, episodeName: 'Fly', episodeNumber: 10, episodeIndex: 9 },
    { ...historyEpisode, episodeName: 'Half Measures', episodeNumber: 12, episodeIndex: 11 },
    {
      ...historyEpisode,
      episodeName: 'Full Measure',
      episodeNumber: 13,
      episodeIndex: 12,
      watchCount: 3,
    },
  ];

  return (
    <div style={{ padding: 16 }}>
      {/* content-visibility haelt die Karten im Screenshot leer */}
      <style>{'.rw-card { content-visibility: visible; }'}</style>

      <div style={{ margin: '0 -16px 18px' }}>
        <HistorySearchBar searchQuery={query} onSearchChange={setQuery} />
        <HistoryTimeChips
          timeRanges={[
            { days: 7, label: '7 Tage' },
            { days: 30, label: '30 Tage' },
            { days: 90, label: '3 Monate' },
          ]}
          daysToShow={days}
          onTimeRangeChange={setDays}
        />
      </div>

      <div className="rw-group">
        <DateGroupHeader displayDate="Heute" episodeCount={1} movieCount={2} />
        <div className="rw-cards">
          <HistoryEpisodeCard
            episode={{
              ...historyEpisode,
              seriesName: 'Die Verräter — Vertraue Niemandem',
              episodeName: 'Folge 8',
              seasonNumber: 4,
              episodeNumber: 8,
            }}
            isCompleting={false}
            onRewatch={() => {}}
            onNavigateToSeries={() => {}}
            onNavigateToEpisode={() => {}}
            onNavigateToDiscussion={() => {}}
          />
          <HistoryEpisodeCard
            episode={historyEpisode}
            isCompleting={false}
            onRewatch={() => {}}
            onNavigateToSeries={() => {}}
            onNavigateToEpisode={() => {}}
            onNavigateToDiscussion={() => {}}
          />
          <MovieCard movie={historyMovie()} onNavigateToMovie={() => {}} />
          <MovieCard
            movie={historyMovie({
              movieId: 27205,
              title: 'Ein sehr langer Filmtitel, der umbrechen müsste',
              rating: 0,
              runtime: undefined,
              dateSource: 'rated',
            })}
            onNavigateToMovie={() => {}}
          />
        </div>
      </div>

      <div className="rw-group">
        <DateGroupHeader displayDate="Gestern" episodeCount={3} movieCount={1} />
        <div className="rw-cards">
          <SeriesAccordion
            seriesId={1396}
            episodes={group}
            dateKey="gestern"
            isExpanded={!open}
            completingEpisodes={new Set()}
            onToggle={() => setOpen((v) => !v)}
            onRewatch={() => {}}
            onNavigateToSeries={() => {}}
            onNavigateToEpisode={() => {}}
            onNavigateToDiscussion={() => {}}
          />
          <MovieCard
            movie={historyMovie({ movieId: 155, title: 'The Dark Knight', rating: 8.7 })}
            onNavigateToMovie={() => {}}
          />
        </div>
      </div>
    </div>
  );
};

/* ── Rangliste (Neubau) ─────────────────────────────────────────
   Echte Sektionen mit erfundenen Zahlen. Das Kommando-Deck ist hier
   nachgebaut, weil es in der Seite selbst am Daten-Hook haengt. */

const lbEntry = (
  rank: number,
  displayName: string,
  value: number,
  isCurrentUser = false
): LeaderboardEntry => ({
  uid: `u${rank}`,
  displayName,
  value,
  rank,
  isCurrentUser,
});

const LB_ENTRIES: LeaderboardEntry[] = [
  lbEntry(1, 'Konrad', 45360),
  lbEntry(2, 'VIC', 36245, true),
  lbEntry(3, 'BeLLe', 30110),
  lbEntry(4, 'catcatcat', 21480),
  lbEntry(5, 'Miriam', 15900),
  lbEntry(6, 'Jonas', 9240),
  lbEntry(7, 'Ein sehr langer Anzeigename', 3120),
];

const LB_TROPHIES: MonthlyTrophy[] = [
  {
    monthKey: '2026-08',
    category: 'watchtimeThisMonth',
    first: { uid: 'u1', displayName: 'Konrad', score: 1890 },
    second: { uid: 'u2', displayName: 'VIC', score: 1420 },
    third: { uid: 'u3', displayName: 'BeLLe', score: 980 },
  },
  {
    monthKey: '2026-07',
    category: 'watchtimeThisMonth',
    first: { uid: 'u2', displayName: 'VIC', score: 2210 },
    second: { uid: 'u4', displayName: 'catcatcat', score: 1670 },
    third: { uid: 'u1', displayName: 'Konrad', score: 1310 },
  },
];

export const LeaderboardPreview = () => {
  const [period, setPeriod] = useState<'month' | 'total'>('total');
  const [cat, setCat] = useState('watchtimeMinutes');

  const cats =
    period === 'total'
      ? [
          { id: 'watchtimeMinutes', label: 'Watchtime', icon: <Timer sx={{ fontSize: 16 }} /> },
          { id: 'seriesStarted', label: 'Serien', icon: <Tv sx={{ fontSize: 16 }} /> },
          { id: 'movies', label: 'Filme', icon: <Movie sx={{ fontSize: 16 }} /> },
          { id: 'episodes', label: 'Episoden', icon: <PlayCircle sx={{ fontSize: 16 }} /> },
          {
            id: 'streakAllTime',
            label: 'Längste Streak',
            icon: <EmojiEvents sx={{ fontSize: 16 }} />,
          },
        ]
      : [
          {
            id: 'episodesThisMonth',
            label: 'Episoden',
            icon: <PlayCircle sx={{ fontSize: 16 }} />,
          },
          { id: 'moviesThisMonth', label: 'Filme', icon: <Movie sx={{ fontSize: 16 }} /> },
          { id: 'watchtimeThisMonth', label: 'Watchtime', icon: <Timer sx={{ fontSize: 16 }} /> },
          {
            id: 'streakThisMonth',
            label: 'Monats-Streak',
            icon: <LocalFireDepartment sx={{ fontSize: 16 }} />,
          },
        ];

  return (
    <div className="lb-root" style={{ background: 'var(--color-background-default)' }}>
      <div className="lb-page">
        <PageHeader title="Rangliste" subtitle="Watchtime · Aller Zeiten" sticky={false} />

        <div className="lb-deck">
          <div className="lb-deck-row">
            <div className={`lb-seg ${period === 'total' ? 'lb-seg--off' : ''}`}>
              <button className="lb-seg-btn lb-seg-btn--on">
                <Group sx={{ fontSize: 15 }} />
                <span>Freunde</span>
              </button>
              <button className="lb-seg-btn">
                <Public sx={{ fontSize: 15 }} />
                <span>Alle</span>
              </button>
            </div>
            <div className="lb-seg">
              <button
                className={`lb-seg-btn ${period === 'month' ? 'lb-seg-btn--on' : ''}`}
                onClick={() => setPeriod('month')}
              >
                <span>Monat</span>
              </button>
              <button
                className={`lb-seg-btn ${period === 'total' ? 'lb-seg-btn--on' : ''}`}
                onClick={() => setPeriod('total')}
              >
                <span>Gesamt</span>
              </button>
            </div>
          </div>

          <div className="lb-cats">
            {cats.map((c) => (
              <button
                key={c.id}
                className={`lb-cat ${c.id === cat ? 'lb-cat--active' : ''}`}
                onClick={() => setCat(c.id)}
              >
                {c.icon}
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="lb-explain">
          <InfoOutlined sx={{ fontSize: 14 }} />
          <span>Alles, was du je gesehen hast — ohne Wertung</span>
        </button>

        <SelfStandBand
          entries={LB_ENTRIES}
          category="watchtimeMinutes"
          unit=""
          categoryLabel="Watchtime"
        />
        <PodiumSection topThree={LB_ENTRIES.slice(0, 3)} category="watchtimeMinutes" unit="" />
        <RankingList
          entries={LB_ENTRIES.slice(3)}
          category="watchtimeMinutes"
          unit=""
          leaderValue={LB_ENTRIES[0].value}
        />
        <TrophyHistory trophies={LB_TROPHIES} currentUserId="u2" />
        <div className="lb-bottom-pad" />
      </div>
    </div>
  );
};

export const LeaderboardEmptyPreview = () => (
  <div className="lb-root" style={{ background: 'var(--color-background-default)' }}>
    <div className="lb-page">
      <PageHeader title="Rangliste" sticky={false} />
      <div className="lb-deck">
        <div className="lb-deck-row">
          <div className="lb-seg">
            <button className="lb-seg-btn lb-seg-btn--on">
              <Group sx={{ fontSize: 15 }} />
              <span>Freunde</span>
            </button>
            <button className="lb-seg-btn">
              <Public sx={{ fontSize: 15 }} />
              <span>Alle</span>
            </button>
          </div>
          <div className="lb-seg">
            <button className="lb-seg-btn lb-seg-btn--on">
              <span>Monat</span>
            </button>
            <button className="lb-seg-btn">
              <span>Gesamt</span>
            </button>
          </div>
        </div>
        <div className="lb-cats">
          <button className="lb-cat lb-cat--active">
            <PlayCircle sx={{ fontSize: 16 }} />
            <span>Episoden</span>
          </button>
          <button className="lb-cat">
            <Movie sx={{ fontSize: 16 }} />
            <span>Filme</span>
          </button>
          <button className="lb-cat">
            <Timer sx={{ fontSize: 16 }} />
            <span>Watchtime</span>
          </button>
          <button className="lb-cat">
            <LocalFireDepartment sx={{ fontSize: 16 }} />
            <span>Monats-Streak</span>
          </button>
        </div>
      </div>

      <section className="lb-empty">
        <div className="lb-empty-orbit">
          <Group style={{ fontSize: 30, color: 'var(--theme-accent)' }} />
        </div>
        <h2 style={{ color: 'var(--color-text-secondary)' }}>Noch keine Freunde</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Füge Freunde hinzu, um in der Rangliste gegeneinander anzutreten!
        </p>
        <button className="lb-empty-cta">
          <PersonAddAlt1 style={{ fontSize: 18 }} />
          Freunde finden
        </button>
      </section>
    </div>
  </div>
);

const TMDB = (path: string) => `https://image.tmdb.org/t/p/w342${path}`;
const previewFolders = [
  { id: 'f1', name: 'Marvel', createdAt: 1, items: new Set(['m_1', 'm_2', 'm_3', 'm_4', 's_5']) },
  { id: 'f2', name: 'Lieblingsfilme', createdAt: 2, items: new Set(['m_6', 'm_7']) },
  { id: 'f3', name: 'Mit Freunden', createdAt: 3, items: new Set<string>() },
];
const previewFolderData = {
  f1: {
    count: 5,
    posters: [
      TMDB('/or06FN3Dka5tukK1e9sl16pB3iy.jpg'),
      TMDB('/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg'),
      TMDB('/78lPtwv72eTNqFW9COBYI0dWDJa.jpg'),
      TMDB('/r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg'),
    ],
  },
  f2: {
    count: 2,
    posters: [TMDB('/3bhkrj58Vtu7enYsRolD1fZdja1.jpg'), TMDB('/qJ2tW6WMUDux911r6m7haRef0WH.jpg')],
  },
  f3: { count: 0, posters: [] },
};

export const RatingFoldersPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div className="ratings-page" style={{ background: currentTheme.background.default }}>
      <TabSwitcher
        tabs={[
          { id: 'series', label: 'Serien', icon: Tv, count: 1214 },
          { id: 'movies', label: 'Filme', icon: Movie, count: 87 },
          { id: 'folders', label: 'Listen', icon: ListAlt, count: 3 },
        ]}
        activeTab="folders"
        onTabChange={() => {}}
        className="ui-tabs--equal"
        style={{ margin: '16px 20px 16px 20px' }}
      />
      <div className="ratings-content">
        <RatingFolderGrid
          theme={currentTheme}
          folders={previewFolders}
          previews={previewFolderData}
          onOpen={() => {}}
          onCreate={() => {}}
          onLongPress={() => {}}
        />
      </div>
    </div>
  );
};

export const RatingFolderBarPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div className="ratings-page" style={{ background: currentTheme.background.default }}>
      <div className="ratings-content">
        <RatingFolderBar
          theme={currentTheme}
          folder={previewFolders[0]}
          count={5}
          onBack={() => {}}
          onEdit={() => {}}
          onShare={() => {}}
        />
      </div>
    </div>
  );
};

export const RatingFolderActionsPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div className="ratings-page" style={{ background: currentTheme.background.default }}>
      <RatingFolderActionsSheet
        theme={currentTheme}
        folder={previewFolders[0]}
        onClose={() => {}}
        onEdit={() => {}}
        onShare={() => {}}
        onDelete={() => {}}
      />
    </div>
  );
};

export const RatingItemActionsPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div className="ratings-page" style={{ background: currentTheme.background.default }}>
      <MediaActionsSheet
        state={{
          target: { type: 'movie', id: 1, title: 'Guardians of the Galaxy' },
          title: 'Guardians of the Galaxy',
          poster: '/r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg',
          owned: false,
          rating: 0,
          watched: false,
        }}
        folders={previewFolders.map((f, i) => (i === 0 ? { ...f, items: new Set(['m_1']) } : f))}
        busy={false}
        onClose={() => {}}
        onAdd={() => {}}
        onRate={() => {}}
        onMarkWatched={() => {}}
        onToggleRewatch={() => {}}
        onToggleFolder={() => {}}
        onCreateFolder={() => {}}
      />
    </div>
  );
};

const previewProviders = [
  { name: 'Amazon Prime Video', logo: '/pvske1MyAoymrs5bguRfVqYiM9a.jpg' },
  { name: 'Crunchyroll', logo: '/fzN5Jok5Ig1eJ7gyNGoMhnLSOfh.jpg' },
  { name: 'Disney Plus', logo: '/97yvRBw1GzX7fXprcF80er19ot.jpg' },
  { name: 'HBO Max', logo: '/jbe4gVSfRlbPTdESXhEKpornsfu.jpg' },
  { name: 'Joyn Plus', logo: '/2joD3S2goOB6lmepX35A8dmaqgM.jpg' },
  { name: 'MagentaTV', logo: '/mlqpGT1xJdHOZt2gzSuuxDCaGh1.jpg' },
  { name: 'Netflix', logo: '/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg' },
  { name: 'RTL+', logo: '/1YA79GnE5K2P7qRddcRcyzlDB0Q.jpg' },
];

export const WatchNextFilterPreview = () => (
  <WatchNextHeader
    episodeCount={42}
    customOrderActive={false}
    editModeActive={false}
    onToggleEditMode={() => {}}
    showFilter
    onToggleFilter={() => {}}
    filterInput=""
    onFilterInputChange={() => {}}
    sortOption="name-asc"
    onSort={() => {}}
    onToggleCustomOrder={() => {}}
    availableProviders={previewProviders}
    providerFilter="Crunchyroll"
    onSelectProvider={() => {}}
    availableLists={[
      { id: 'l1', name: 'Anime' },
      { id: 'l2', name: 'Marvel' },
      { id: 'l3', name: 'Mit Freunden' },
    ]}
    listFilter={null}
    onSelectList={() => {}}
    hasAnySubscription
    onlyMySubs
    onToggleOnlyMySubs={() => {}}
  />
);

export const WatchNextBadgePreview = () => (
  <WatchNextHeader
    episodeCount={12}
    customOrderActive={false}
    editModeActive={false}
    onToggleEditMode={() => {}}
    showFilter={false}
    onToggleFilter={() => {}}
    filterInput=""
    onFilterInputChange={() => {}}
    sortOption="name-asc"
    onSort={() => {}}
    onToggleCustomOrder={() => {}}
    availableProviders={previewProviders}
    providerFilter="Netflix"
    onSelectProvider={() => {}}
    availableLists={[{ id: 'l1', name: 'Anime' }]}
    listFilter="l1"
    onSelectList={() => {}}
    hasAnySubscription
    onlyMySubs={false}
    onToggleOnlyMySubs={() => {}}
  />
);

const previewSharedList: SharedList = {
  id: 'preview',
  owner: 'someone',
  ownerName: 'Konrad',
  name: 'Marvel Marathon',
  updatedAt: 0,
  items: [
    { k: 's', id: 84958, t: 'Loki', p: '/kEl2t3OhXc3Zb9FBh1AuYzRTgZp.jpg', r: 9.2, y: '2021' },
    { k: 'm', id: 1726, t: 'Iron Man', p: '/78lPtwv72eTNqFW9COBYI0dWDJa.jpg', r: 8.5, y: '2008' },
    {
      k: 'm',
      id: 24428,
      t: 'The Avengers',
      p: '/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg',
      r: 8.1,
      y: '2012',
    },
    {
      k: 's',
      id: 85271,
      t: 'WandaVision',
      p: '/glKDfE6btIRcVB5zrjspRIs4r52.jpg',
      r: 7.9,
      y: '2021',
    },
    {
      k: 'm',
      id: 299534,
      t: 'Avengers: Endgame',
      p: '/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
      y: '2019',
    },
    { k: 's', id: 61889, t: 'Daredevil', y: '2015' },
  ],
};

export const SharedListGuestPreview = () => (
  <SharedListPage listId="preview" preview={{ list: previewSharedList, guest: true }} />
);

export const SharedListUserPreview = () => (
  <SharedListPage listId="preview" preview={{ list: previewSharedList, guest: false }} />
);

export const ListCollagePreview = () => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    void renderListCollage({
      name: previewSharedList.name,
      subtitle: listSubtitle(previewSharedList.ownerName, previewSharedList.items.length),
      posterPaths: previewSharedList.items.filter((i) => i.p).map((i) => i.p as string),
    }).then((blob) => blob && setUrl(URL.createObjectURL(blob)));
  }, []);
  return url ? <img src={url} alt="" style={{ width: '100%', display: 'block' }} /> : null;
};

export const ShareFolderSheetPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div className="ratings-page" style={{ background: currentTheme.background.default }}>
      <ShareFolderSheet
        theme={currentTheme}
        folder={{ ...previewFolders[0], shared: true }}
        onClose={() => {}}
      />
    </div>
  );
};

export const DetailActionsPreview = () => {
  const { currentTheme } = useTheme();
  const size = 20;
  return (
    <div style={{ padding: 16, background: currentTheme.background.default }}>
      <div className="hero-actions">
        <button
          type="button"
          className="hero-actions__btn hero-actions__btn--primary"
          style={{
            background: `linear-gradient(135deg, ${currentTheme.primary}, ${currentTheme.accent})`,
          }}
        >
          <PlayCircle style={{ fontSize: size }} />
          <span>Episoden</span>
        </button>
        <button type="button" className="hero-actions__btn">
          <StarIcon style={{ fontSize: size }} />
        </button>
        <button type="button" className="hero-actions__btn">
          <BookmarkAdd style={{ fontSize: size }} />
        </button>
        <AddToListButton
          className="hero-actions__btn"
          iconSize={size}
          target={{ type: 'series', id: 1, title: 'Dark' }}
        />
        <button type="button" className="hero-actions__btn">
          <Send style={{ fontSize: size }} />
        </button>
        <button type="button" className="hero-actions__btn">
          <VisibilityOff style={{ fontSize: size }} />
        </button>
        <button type="button" className="hero-actions__btn hero-actions__btn--danger">
          <DeleteIcon style={{ fontSize: size }} />
        </button>
      </div>
    </div>
  );
};

export const FriendInsightsPreview = () => {
  const { currentTheme } = useTheme();
  const [watchedAt] = useState(() => Date.now() - 2 * 3600000);
  const own = {
    watchtimeMinutes: 1077000,
    seriesStarted: 439,
    seriesCompleted: 402,
    movies: 526,
    episodes: 30000,
  };
  const friend = {
    watchtimeMinutes: 402000,
    seriesStarted: 281,
    seriesCompleted: 216,
    movies: 56,
    episodes: 12000,
  };
  return (
    <div
      className="fp-page"
      style={{ background: currentTheme.background.default, paddingTop: 16 }}
    >
      <div className="fp-insights">
        <div className="fp-insights-content">
          <div className="fp-insights-row fp-insights-row--3">
            <FriendCurrentlyWatchingCard
              friendName="Flo"
              data={{
                seriesId: 1,
                title: 'Black Clover',
                poster: PLACEHOLDER_SVG,
                episodeCount: 12,
                daysCovered: 2,
                latestSeason: 1,
                latestEpisode: 168,
                latestWatchedAt: watchedAt,
                isRewatch: true,
                mood: 'rewatch',
                spoilerDiff: {
                  kind: 'rewatch',
                  message: 'Rewatch — kein Spoiler-Risiko',
                  warning: false,
                },
              }}
            />
            <FriendPetCard
              friendUid="preview-friend"
              pet={
                {
                  id: 'p1',
                  userId: 'preview-friend',
                  name: 'Franzok',
                  type: 'penguin',
                  color: '#4ecdc4',
                  level: 7,
                  experience: 100,
                  hunger: 0,
                  happiness: 100,
                  lastFed: new Date(),
                  episodesWatched: 140,
                  createdAt: new Date(),
                  isAlive: true,
                } as Pet
              }
              ownPetOverride={
                {
                  id: 'p-own',
                  userId: 'me',
                  name: 'Mochi',
                  type: 'cat',
                  color: 'orange',
                  level: 12,
                  experience: 0,
                  hunger: 10,
                  happiness: 90,
                  lastFed: new Date(),
                  episodesWatched: 0,
                  createdAt: new Date(),
                  isAlive: true,
                } as Pet
              }
            />
            <FriendComparisonCard
              friendName="Flo"
              own={own}
              friend={friend}
              loading={false}
              mangaChapters={{ own: 1194, friend: 1669 }}
              bookPages={{ own: 4312, friend: 980 }}
            />
          </div>
          <FriendAnticipationSection
            friendName="Flo"
            items={[
              'LIAR GAME',
              'Re:ZERO - Starting Life in Another World',
              'Clevatess',
              'Tomb Raider King',
              'I Want to Love You Till Your Dying Day',
            ].map((title, i) => ({
              seriesId: i + 10,
              title,
              poster: PLACEHOLDER_SVG,
              airDate: '2026-09-30',
              daysUntil: i + 1,
              seasonNumber: 1,
              episodeNumber: 12 + i,
              episodeTitle: i === 1 ? 'Shaula / Hero' : '',
              bothWaiting: i % 2 === 1,
            }))}
          />
        </div>
      </div>
      <div className="fp-grid-wrapper">
        <RatingFolderGrid
          theme={currentTheme}
          folders={[
            { id: 'a', name: 'Marvel', createdAt: 1, items: new Set() },
            { id: 'b', name: 'Lieblingsfilme', createdAt: 2, items: new Set() },
          ]}
          previews={{
            a: { count: 12, posters: [PLACEHOLDER_SVG, PLACEHOLDER_SVG, PLACEHOLDER_SVG] },
            b: { count: 1, posters: [PLACEHOLDER_SVG] },
          }}
          onOpen={() => undefined}
        />
      </div>
    </div>
  );
};

/* Eigener Plan: Serientermin + Rewatch */

const planPreviewSeries = {
  id: 1399,
  nmr: 1399,
  title: 'Nachtschicht',
  poster: { poster: PLACEHOLDER_SVG },
  seasons: [0, 1, 2].map((s) => ({
    seasonNumber: s,
    episodes: Array.from({ length: 10 }, (_, e) => ({
      id: 5000 + s * 100 + e,
      episode_number: e + 1,
      name: `Folge ${e + 1}`,
      air_date: '2024-01-01',
      watched: s < 2,
      watchCount: s === 0 && e < 3 ? 2 : s < 2 ? 1 : 0,
    })),
  })),
} as unknown as Series;

const PlanPreviewLists = ({ children }: { children: React.ReactNode }) => {
  const base = useSeriesList();
  return (
    <SeriesListContext.Provider
      value={{ ...base, seriesList: [planPreviewSeries], allSeriesList: [planPreviewSeries] }}
    >
      <MovieListContext.Provider
        value={{
          movieList: [],
          loading: false,
          refetchMovies: () => {},
          isOffline: false,
          isStale: false,
        }}
      >
        {children}
      </MovieListContext.Provider>
    </SeriesListContext.Provider>
  );
};

const planGroupEntries: WatchPlanEntry[] = [0, 1, 2, 3].map((i) => ({
  key: `g${i}`,
  kind: 'series',
  itemId: 1399,
  title: 'Nachtschicht',
  date: `2026-10-0${1 + i}`,
  time: '20:00',
  seasonNumber: 1,
  episodeNumber: i + 1,
  episodeId: 5000 + i,
  watchTarget: 3,
  groupId: 'grp',
  repeat: { mode: 'weekly', weekdays: [1, 4] },
  createdAt: i,
}));

export const WatchPlanNewPreview = () => (
  <PlanPreviewLists>
    <WatchPlanSheet state={{ open: true, mode: 'new', date: '2026-09-28' }} onClose={() => {}} />
  </PlanPreviewLists>
);

export const WatchPlanGroupPreview = () => (
  <PlanPreviewLists>
    <WatchPlanSheet
      state={{ open: true, mode: 'edit', entry: planGroupEntries[0] }}
      onClose={() => {}}
      entries={planGroupEntries}
    />
  </PlanPreviewLists>
);

export const RatingsYearFilterPreview = () => {
  const [year, setYear] = useState('2010-2019');
  const [quick, setQuick] = useState('');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', padding: '20px 0' }}>
      <QuickFilterPanel
        isMovieMode={false}
        isRatingsMode
        hasBottomNav={false}
        searchQuery=""
        setSearchQuery={() => {}}
        selectedGenre=""
        setSelectedGenre={() => {}}
        selectedProvider=""
        setSelectedProvider={() => {}}
        selectedQuickFilter={quick}
        setSelectedQuickFilter={setQuick}
        selectedSort="rating-desc"
        setSelectedSort={() => {}}
        selectedYear={year}
        setSelectedYear={setYear}
        quickFilters={ratingsQuickFilters}
        activeFiltersCount={year ? 1 : 0}
        clearFilters={() => setYear('')}
      />
    </div>
  );
};

export const IncomingRequestPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div style={{ padding: 16 }}>
      <Case label="Öffentliches Profil mit eingehender Anfrage">
        <header className="fp-hero">
          <div className="fp-hero-top">
            <h1 className="fp-hero-name" style={{ color: currentTheme.text.primary }}>
              Bärbel
            </h1>
          </div>
          <IncomingRequestActions name="Bärbel" responding={false} onRespond={() => {}} />
        </header>
      </Case>
      <Case label="Privates Profil mit eingehender Anfrage">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: 0, color: currentTheme.text.primary, fontSize: 20 }}>Bärbel</h2>
          <p style={{ margin: 0, color: currentTheme.text.muted, maxWidth: 320, lineHeight: 1.5 }}>
            Dieses Profil ist privat. Bibliothek, Bewertungen und Aktivität sehen nur Freunde.
          </p>
          <IncomingRequestActions name="Bärbel" responding={false} onRespond={() => {}} />
        </div>
      </Case>
    </div>
  );
};

const rewatchPreviewFolder = {
  id: 'rewatch',
  name: 'Nochmal schauen',
  createdAt: 0,
  items: new Set(['m_1', 'm_2', 's_5']),
};
const rewatchPreviewData = {
  ...previewFolderData,
  rewatch: {
    count: 3,
    posters: [
      TMDB('/or06FN3Dka5tukK1e9sl16pB3iy.jpg'),
      TMDB('/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg'),
      TMDB('/78lPtwv72eTNqFW9COBYI0dWDJa.jpg'),
    ],
  },
};

export const RewatchListPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div className="ratings-page" style={{ background: currentTheme.background.default }}>
      <div className="ratings-content">
        <RatingFolderGrid
          theme={currentTheme}
          folders={[rewatchPreviewFolder, ...previewFolders]}
          previews={rewatchPreviewData}
          onOpen={() => {}}
          onCreate={() => {}}
          onLongPress={() => {}}
        />
      </div>
    </div>
  );
};

export const RewatchActionsPreview = () => {
  const { currentTheme } = useTheme();
  return (
    <div className="ratings-page" style={{ background: currentTheme.background.default }}>
      <MediaActionsSheet
        state={{
          target: { type: 'movie', id: 1, title: 'Guardians of the Galaxy' },
          title: 'Guardians of the Galaxy',
          poster: '/r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg',
          owned: true,
          rating: 8.5,
          watched: true,
        }}
        folders={[rewatchPreviewFolder, ...previewFolders]}
        busy={false}
        onClose={() => {}}
        onAdd={() => {}}
        onRate={() => {}}
        onMarkWatched={() => {}}
        onToggleRewatch={() => {}}
        onToggleFolder={() => {}}
        onCreateFolder={() => {}}
      />
    </div>
  );
};

export const RewatchHomeRowPreview = () => {
  const { currentTheme } = useTheme();
  const items = [
    {
      id: 1,
      type: 'movie' as const,
      title: 'Guardians of the Galaxy',
      poster: TMDB('/r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg'),
      rating: 8.5,
      genres: 'Action, Abenteuer',
      year: '2014',
    },
    {
      id: 2,
      type: 'movie' as const,
      title: 'Iron Man',
      poster: TMDB('/78lPtwv72eTNqFW9COBYI0dWDJa.jpg'),
      rating: 7.9,
      genres: 'Action, Science-Fiction',
      year: '2008',
    },
    {
      id: 5,
      type: 'series' as const,
      title: 'Loki',
      poster: TMDB('/or06FN3Dka5tukK1e9sl16pB3iy.jpg'),
      genres: 'Drama, Science-Fiction',
      year: '2021',
    },
  ];
  return (
    <div style={{ padding: '16px 0', background: currentTheme.background.default }}>
      <MediaCarouselSection
        variant="rewatch-list"
        items={items}
        title="Nochmal schauen"
        onSeeAll={() => {}}
      />
    </div>
  );
};

const previewPosters = [
  '/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
  '/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg',
  '/78lPtwv72eTNqFW9COBYI0dWDJa.jpg',
  '/r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg',
];
const previewTitles = [
  'A Certain Magical Index',
  'Andor',
  'Arcane',
  'Better Call Saul',
  'Breaking Bad',
  'Chernobyl',
  'Dark',
  'Fargo',
  'Fleabag',
  'Guardians of the Galaxy',
  'Heat',
  'Inception',
  'Loki',
  'Mad Men',
  'Mr. Robot',
  'Ozark',
  'Severance',
  'Succession',
  'The Bear',
  'The Expanse',
  'The Leftovers',
  'The Wire',
  'True Detective',
  'Twin Peaks',
  'Whiplash',
];

export const RewatchEditSheetPreview = ({ fresh = false }: { fresh?: boolean }) => {
  const { currentTheme } = useTheme();
  const auth = useMemo(
    () =>
      ({
        user: { uid: 'preview-user', displayName: 'Bärbel', photoURL: null },
        setUser: () => {},
        authStateResolved: true,
        onboardingComplete: true,
        setOnboardingComplete: () => {},
      }) as unknown as ContextType<typeof AuthContext>,
    []
  );
  const seriesCtx = useMemo(
    () =>
      ({
        allSeriesList: previewTitles.map((title, i) => ({
          id: i + 1,
          title,
          poster: { poster: previewPosters[i % previewPosters.length] },
        })),
      }) as unknown as ContextType<typeof SeriesListContext>,
    []
  );
  const movieCtx = useMemo(
    () =>
      ({
        movieList: previewTitles.map((title, i) => ({
          id: i + 1,
          title: `${title} (Film)`,
          poster: { poster: previewPosters[(i + 2) % previewPosters.length] },
        })),
        loading: false,
        refetchMovies: () => {},
        isOffline: false,
        isStale: false,
      }) as unknown as ContextType<typeof MovieListContext>,
    []
  );
  return (
    <AuthContext.Provider value={auth}>
      <SeriesListContext.Provider value={seriesCtx}>
        <MovieListContext.Provider value={movieCtx}>
          <div className="ratings-page" style={{ background: currentTheme.background.default }}>
            <RatingFolderSheet
              state={{ open: true, folder: fresh ? null : rewatchPreviewFolder }}
              offerRewatch={fresh}
              onClose={() => {}}
              onDeleted={() => {}}
            />
          </div>
        </MovieListContext.Provider>
      </SeriesListContext.Provider>
    </AuthContext.Provider>
  );
};

const FILM_KALENDER_SAMPLE: FilmReleaseEntry = {
  tmdbId: 1,
  title: 'I Play Rocky',
  poster: PLACEHOLDER_SVG,
  releaseDate: '2026-11-26',
  rating: 8.5,
  genres: 'Drama, Historie',
  overview:
    'Die Entstehung des Boxerfilms „Rocky" (1976) ist selbst Stoff für großes Kino: Der damals unbekannte Schauspieler Sylvester Stallone schreibt ein Drehbuch und besteht darauf, die Hauptrolle selbst zu spielen — gegen den Widerstand des Studios.',
  mode: 'cinema',
  providers: [],
  directors: ['Peter Farrelly'],
  cast: ['Anthony Ippolito', 'Stephan James', 'AnnaSophia Robb'],
};

export const FilmKalenderCardPreview = () => {
  const now = new Date('2026-11-19T12:00:00').getTime();
  return (
    <div style={{ padding: 20 }}>
      <div className="as-grid">
        <FilmKalenderCard entry={FILM_KALENDER_SAMPLE} inList watched now={now} onOpen={() => {}} />
        <FilmKalenderCard
          entry={{ ...FILM_KALENDER_SAMPLE, tmdbId: 2, title: 'Wicked: Teil 2', rating: 7.1 }}
          inList
          watched={false}
          now={now}
          onOpen={() => {}}
        />
        <FilmKalenderCard
          entry={{
            ...FILM_KALENDER_SAMPLE,
            tmdbId: 3,
            title: 'Zoomania 2',
            mode: 'digital',
            providers: [
              { name: 'Netflix', logo: PLACEHOLDER_SVG },
              { name: 'Disney Plus', logo: PLACEHOLDER_SVG },
            ],
            directors: ['Jared Bush', 'Byron Howard'],
            cast: ['Ginnifer Goodwin', 'Jason Bateman'],
          }}
          inList={false}
          watched={false}
          now={now}
          onOpen={() => {}}
          onAdd={() => {}}
        />
        <FilmKalenderCard
          entry={{
            ...FILM_KALENDER_SAMPLE,
            tmdbId: 4,
            title: 'Ohne Credits',
            rating: null,
            directors: [],
            cast: [],
            overview: 'Kurzer Text.',
          }}
          inList={false}
          watched={false}
          now={now}
          onOpen={() => {}}
          onAdd={() => {}}
        />
      </div>
    </div>
  );
};
