import { WrappedPreview } from './WrappedPreview';
import { ReadingListPage } from '../Reading/list/ReadingListPage';
import { ReadingDiscoverPage } from '../Reading/discover/ReadingDiscoverPage';
import { ReadingStatsPage } from '../Reading/stats/ReadingStatsPage';
import { ReadingHistoryPage } from '../Reading/history/ReadingHistoryPage';
import { ReadingCatchUpPage } from '../Reading/list/ReadingCatchUpPage';
import {
  BulkHighlightPreview,
  HomeNudgePreview,
  SeasonMarkNudgePreview,
} from './SeasonMarkPreviews';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  HintDeckMultiPreview,
  HintAnimeMangaPreview,
  HintHiddenProviderPreview,
  HintProviderPreview,
  HintRecapPreview,
  HintUnsubscribedPreview,
  HintDeckNewSeasonPreview,
  HintDeckSinglePreview,
  InviteSheetPreview,
  DeleteProgressPreview,
  HintDeckUnratedPreview,
} from './HintDeckPreviews';
import { ImageCropSheet } from '../../components/ui/overlay/ImageCropSheet';
import { AvatarViewerHost } from '../../components/AvatarViewerHost';
import { ZoomableImage } from '../../components/ui/overlay/ZoomableImage';
import { PageTourSheet } from '../../features/tour/PageTourSheet';
import '../Chats/ChatPages.css';
import { PAGE_TOURS } from '../../features/tour/data/pageTours';
import { showAvatar } from '../../lib/image/avatarViewer';
import { ThemePage } from '../Theme/ThemePage';
import { SettingsPage } from '../Settings/SettingsPage';
import { HomeLayoutPage } from '../HomeLayout';
import { PatchNotesPage } from '../PatchNotes/PatchNotesPage';
import {
  LitComparePreview,
  OutfitClashPreview,
  PetCreationPreview,
  PetsPagePreview,
} from './PetsPagePreview';
import {
  PetItemsPreview,
  PetReviveElixirPreview,
  StreakPassPreview,
  XpBoostListPreview,
} from './PetItemsPreview';
import {
  PetPlaygroundPreview,
  PetPoseGalleryPreview,
  PetStagePreview,
  SignatureStripPreview,
} from './PetPreviews';
import { SplashScreen } from '../../components/ui/overlay/SplashScreen';
import { AppPageByParam, MoviePagePreview, SeriesPagePreview } from './DetailPreviews';
import { ScrollEscapeDetailPreview, ScrollEscapeHeaderPreview } from './ScrollEscapePreviews';
import {
  ActivityHeaderPreview,
  FriendsEmptyPreview,
  FriendsListPreview,
  PublicProfilesPreview,
} from './SocialPreviews';
import {
  OnboardingFocusPreview,
  OnboardingReadingPreview,
  OnboardingWelcomeReadingPreview,
  ReadingHomePreview,
  ReadingCatchUpMangaPreview,
  ReadingSubpagePreview,
  SettingsFocusPreview,
} from './FocusPreviews';
import {
  CatchUpPreview,
  CountdownMoviesPreview,
  RecentStartsPreview,
  RatingsYearFilterPreview,
  DropOffPreview,
  FriendAddCardPreview,
  FriendInsightsPreview,
  FriendCalendarAddPreview,
  RatingFolderActionsPreview,
  RatingFolderBarPreview,
  SharedListGuestPreview,
  SharedListUserPreview,
  ListCollagePreview,
  ShareFolderSheetPreview,
  DetailActionsPreview,
  RatingItemActionsPreview,
  RewatchListPreview,
  RewatchActionsPreview,
  RewatchHomeRowPreview,
  RewatchEditSheetPreview,
  WatchNextBadgePreview,
  WatchNextFilterPreview,
  RatingFoldersPreview,
  HistoryMoviesPreview,
  LeaderboardEmptyPreview,
  LeaderboardPreview,
  UnhideProviderPreview,
  WatchPlanGroupPreview,
  WatchPlanNewPreview,
  IncomingRequestPreview,
  FilmKalenderCardPreview,
} from './NewFeaturePreviews';
import {
  BookDetailPreview,
  BookImportPreview,
  BookSearchPreview,
  BookSeriesAddPreview,
  IsbnScannerPreview,
  BookShelfPreview,
  BookDetailMangaPreview,
  BookDetailBareMangaPreview,
  BookDetailMangaOfferPreview,
  BooksEmptyPreview,
  BooksOverviewPreview,
  BookStatsPreview,
  CoinEggPreview,
  FriendBooksInsightsPreview,
  ReadingHubPreview,
  ReadingLibraryTab,
} from './BooksPreviews';
import { ChatReplyPreview, EpisodeSharePreview } from './ChatSharePreviews';
import { DuoShellPreview } from './DuoShellPreview';
import { HomeSectionColorsPreview } from './HomeSectionColorsPreview';
import { AdminTicketsPreview } from './AdminTicketsPreview';
import {
  ManualSeriesEditorPreview,
  SuggestSeriesLinkPreview,
  SuggestSeriesPreview,
} from './ManualSeriesPreviews';
import { ProfileStatsPreview } from './ProfilePreviews';
import { RatingsBooksPreview } from './RatingsPreviews';
import { TasteMatchOverviewPreview, TasteMatchReadingPreview } from './TasteMatchPreviews';
import { NotificationHubPreview } from './NotificationPreviews';
import {
  BookOverlaySearchPreview,
  MovieHeroAddPreview,
  SeriesHeroPreview,
  PeopleSearchPreview,
  PersonPagePreview,
} from './PersonPreviews';
import {
  MangaDetailForeignPreview,
  MangaDetailOwnedPreview,
  MangaDetailBandPreview,
  MangaDetailVolumesPreview,
  MangaHistoryPreview,
  MangaLayoutPreview,
  MangaOverviewPreview,
  MangaSearchPreview,
} from './MangaPreviews';

/**
 * Nur im Dev-Server: Overlays und Sheets in mehreren Fensterbreiten nebeneinander.
 *
 * Warum iframes und keine Wrapper-DIVs: Sheets liegen `position: fixed` und
 * hängen per Portal an `document.body`. In einem schmalen DIV würden sie
 * trotzdem die echte Fensterbreite benutzen, und Media-Queries wie die
 * 768px-Grenze von `.ui-sheet` griffen falsch. Ein iframe hat einen eigenen
 * Viewport — nur so sieht man wirklich, was auf einem Handy und was auf dem
 * Desktop passiert.
 *
 * `?solo=<id>` rendert genau eine Ansicht ohne Rahmen — das laden die iframes.
 */

const WIDTHS = [
  { label: 'Handy', width: 390, height: 780 },
  { label: 'Tablet', width: 768, height: 720 },
  { label: 'Desktop', width: 1280, height: 720 },
];

/** Testbild ohne Datei-Asset: quer, damit man das Verschieben sieht. */
const sampleImageFile = (): Promise<File> =>
  new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createLinearGradient(0, 0, 1200, 675);
      gradient.addColorStop(0, '#ef6f8a');
      gradient.addColorStop(1, '#f2a648');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1200, 675);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.font = 'bold 72px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('1200 x 675', 600, 360);
      // Ecken markieren, damit der Beschnitt sichtbar wird
      ctx.fillStyle = '#2b1a2e';
      for (const [x, y] of [
        [0, 0],
        [1120, 0],
        [0, 595],
        [1120, 595],
      ]) {
        ctx.fillRect(x, y, 80, 80);
      }
    }
    canvas.toBlob(
      (blob) => resolve(new File([blob ?? new Blob()], 'probe.jpg', { type: 'image/jpeg' })),
      'image/jpeg',
      0.9
    );
  });

const CropSheetPreview = () => {
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    void sampleImageFile().then(setFile);
  }, []);
  return <ImageCropSheet file={file} onCancel={() => {}} onConfirm={() => {}} busy={false} />;
};

const AvatarViewerPreview = () => {
  useEffect(() => {
    const timer = window.setTimeout(
      () => showAvatar('https://placehold.co/600x600/ef6f8a/2b1a2e.png', 'Testnutzerin'),
      50
    );
    return () => window.clearTimeout(timer);
  }, []);
  return <AvatarViewerHost />;
};

const PageTourPreview = () => {
  // Die längste Hilfe nehmen — dort bricht das Layout zuerst.
  const longest = useMemo(
    () => [...PAGE_TOURS].sort((a, b) => b.actions.length - a.actions.length)[0],
    []
  );
  return <PageTourSheet tour={longest} onClose={() => {}} />;
};

/** Chat-Bild in groß: Doppeltipp, Mausrad und Ziehen lassen sich hier prüfen. */
const LightboxPreview = () => {
  const [zoomed, setZoomed] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    void sampleImageFile().then((file) => setUrl(URL.createObjectURL(file)));
  }, []);
  if (!url) return null;
  return (
    <div className="ch-lightbox">
      <ZoomableImage src={url} alt="Testbild" onZoomChange={setZoomed} />
      {!zoomed && <span className="ch-lightbox-hint">Doppeltippen zum Vergrößern</span>}
    </div>
  );
};

const VIEWS: { id: string; label: string; render: () => React.ReactNode }[] = [
  { id: 'theme', label: 'Design', render: () => <ThemePage /> },
  { id: 'settings', label: 'Einstellungen', render: () => <SettingsPage /> },
  { id: 'admin-tickets', label: 'Admin: Tickets', render: () => <AdminTicketsPreview /> },
  {
    id: 'manual-series-editor',
    label: 'Admin: Eigene Serie',
    render: () => <ManualSeriesEditorPreview />,
  },
  {
    id: 'manual-series-review',
    label: 'Admin: Vorschlag prüfen',
    render: () => <ManualSeriesEditorPreview review />,
  },
  { id: 'suggest-series', label: 'Serie vorschlagen', render: () => <SuggestSeriesPreview /> },
  {
    id: 'suggest-series-link',
    label: 'Serie vorschlagen: Einstieg',
    render: () => <SuggestSeriesLinkPreview />,
  },
  { id: 'wrapped', label: 'Wrapped', render: () => <WrappedPreview /> },
  { id: 'invite-sheet', label: 'Einladen', render: () => <InviteSheetPreview /> },
  { id: 'delete-progress', label: 'Konto löschen', render: () => <DeleteProgressPreview /> },
  { id: 'hint-single', label: 'Hinweis: eine Serie', render: () => <HintDeckSinglePreview /> },
  { id: 'hint-multi', label: 'Hinweis: mehrere Serien', render: () => <HintDeckMultiPreview /> },
  { id: 'hint-new', label: 'Hinweis: neue Staffel', render: () => <HintDeckNewSeasonPreview /> },
  { id: 'hint-unrated', label: 'Hinweis: bewerten', render: () => <HintDeckUnratedPreview /> },
  { id: 'hint-provider', label: 'Hinweis: Anbieter', render: () => <HintProviderPreview /> },
  {
    id: 'hint-hidden',
    label: 'Hinweis: ausgeblendet',
    render: () => <HintHiddenProviderPreview />,
  },
  { id: 'hint-unsub', label: 'Hinweis: Abo fehlt', render: () => <HintUnsubscribedPreview /> },
  { id: 'hint-manga', label: 'Hinweis: Manga-Anschluss', render: () => <HintAnimeMangaPreview /> },
  { id: 'hint-recap', label: 'Hinweis: Recap', render: () => <HintRecapPreview /> },
  { id: 'home-layout', label: 'Layout-Editor', render: () => <HomeLayoutPage /> },
  {
    id: 'scroll-escape-detail',
    label: 'Mitwandernde Leiste: Detailseite',
    render: () => <ScrollEscapeDetailPreview />,
  },
  {
    id: 'scroll-escape-header',
    label: 'Mitwandernde Leiste: Kopfzeile',
    render: () => <ScrollEscapeHeaderPreview />,
  },
  {
    id: 'taste-match-reading',
    label: 'Taste Match: Lesen',
    render: () => <TasteMatchReadingPreview />,
  },
  {
    id: 'taste-match-overview',
    label: 'Taste Match: Übersicht',
    render: () => <TasteMatchOverviewPreview />,
  },
  { id: 'profile', label: 'Profil: Watch + Lesen', render: () => <ProfileStatsPreview /> },
  { id: 'public-profiles', label: 'Öffentliche Profile', render: () => <PublicProfilesPreview /> },
  { id: 'friends-list', label: 'Freundesliste', render: () => <FriendsListPreview /> },
  { id: 'activity-header', label: 'Aktivität: Kopf', render: () => <ActivityHeaderPreview /> },
  { id: 'friends-empty', label: 'Freundesliste leer', render: () => <FriendsEmptyPreview /> },
  { id: 'reading-home', label: 'Startseite: Lesen', render: () => <ReadingHomePreview /> },
  {
    id: 'onboarding-focus',
    label: 'Onboarding: Auftakt',
    render: () => <OnboardingFocusPreview />,
  },
  {
    id: 'onboarding-welcome-reading',
    label: 'Onboarding: Kuration Lesen',
    render: () => <OnboardingWelcomeReadingPreview />,
  },
  {
    id: 'onboarding-reading',
    label: 'Onboarding: Lesen',
    render: () => <OnboardingReadingPreview />,
  },
  {
    id: 'settings-focus',
    label: 'Einstellungen: Schwerpunkt',
    render: () => <SettingsFocusPreview />,
  },
  { id: 'ratings-books', label: 'Bewertungen: Bücher', render: () => <RatingsBooksPreview /> },
  { id: 'pet-poses', label: 'Pet: Posen', render: () => <PetPoseGalleryPreview levels={[1]} /> },
  {
    id: 'pet-poses-50',
    label: 'Pet: Posen 50',
    render: () => <PetPoseGalleryPreview levels={[50]} />,
  },
  {
    id: 'pet-poses-spooky',
    label: 'Pet: Kostüme',
    render: () => <PetPoseGalleryPreview season="spooky" />,
  },
  { id: 'pet-stage', label: 'Pet: Bühne', render: () => <PetStagePreview /> },
  {
    id: 'pet-dock-trio',
    label: 'Pet: Dock zu dritt',
    render: () => <PetStagePreview initialCompanions={2} />,
  },
  { id: 'pet-sig', label: 'Pet: Spezialbewegungen', render: () => <SignatureStripPreview /> },
  { id: 'pet-play', label: 'Pet: Spielplatz', render: () => <PetPlaygroundPreview /> },
  {
    id: 'pet-play-dead',
    label: 'Pet: Spielplatz tot',
    render: () => <PetPlaygroundPreview background="flowerMeadow" dead />,
  },
  {
    id: 'pet-stage-dead',
    label: 'Pet: Dock tot',
    render: () => <PetStagePreview initialDead />,
  },
  { id: 'pets-page', label: 'Pets: Seite', render: () => <PetsPagePreview /> },
  { id: 'pet-create', label: 'Pets: Erschaffen', render: () => <PetCreationPreview /> },
  { id: 'pet-items', label: 'Pets: Vorräte', render: () => <PetItemsPreview /> },
  { id: 'pet-boosts', label: 'Pets: XP-Boosts', render: () => <XpBoostListPreview /> },
  {
    id: 'pet-revive-elixir',
    label: 'Pets: Wiederbeleben mit Elixier',
    render: () => <PetReviveElixirPreview />,
  },
  { id: 'streak-pass', label: 'Streak: Freischein', render: () => <StreakPassPreview /> },
  {
    id: 'pet-create-named',
    label: 'Pets: Erschaffen mit Name',
    render: () => <PetCreationPreview name="Mochi" cancel />,
  },
  { id: 'pet-outfit-clash', label: 'Pet: Outfit-Kombis', render: () => <OutfitClashPreview /> },
  { id: 'pet-lit', label: 'Pet: Licht', render: () => <LitComparePreview /> },
  {
    id: 'pets-page-full',
    label: 'Pets: Seite volles Outfit',
    render: () => <PetsPagePreview level={34} worn={['crown', 'heartGlasses', 'auroraScarf']} />,
  },
  {
    id: 'pets-page-low',
    label: 'Pets: Seite Lv 3',
    render: () => <PetsPagePreview level={3} worn={['beanie']} />,
  },
  {
    id: 'pet-play-meadow',
    label: 'Pet: Spielplatz Wiese',
    render: () => <PetPlaygroundPreview background="flowerMeadow" />,
  },
  {
    id: 'splash-spooky',
    label: 'Splash: Spooky',
    render: () => <SplashScreen previewSeason="spooky" />,
  },
  {
    id: 'splash-christmas',
    label: 'Splash: Weihnachten',
    render: () => <SplashScreen previewSeason="christmas" />,
  },
  {
    id: 'splash-newyear',
    label: 'Splash: Neujahr',
    render: () => <SplashScreen previewSeason="newyear" />,
  },
  {
    id: 'splash-valentine',
    label: 'Splash: Valentinstag',
    render: () => <SplashScreen previewSeason="valentine" />,
  },
  { id: 'splash', label: 'Splash: normal', render: () => <SplashScreen previewSeason={null} /> },
  { id: 'manga', label: 'Manga: Übersicht', render: () => <MangaOverviewPreview /> },
  { id: 'manga-detail', label: 'Manga: Detail', render: () => <MangaDetailOwnedPreview /> },
  {
    id: 'manga-detail-volumes',
    label: 'Manga: Detail in Bänden',
    render: () => <MangaDetailVolumesPreview />,
  },
  {
    id: 'manga-detail-band',
    label: 'Manga: Band aus der Suche (Kapitel-Leser)',
    render: () => <MangaDetailBandPreview />,
  },
  { id: 'manga-foreign', label: 'Manga: Vorschau', render: () => <MangaDetailForeignPreview /> },
  { id: 'manga-search', label: 'Manga: Suche', render: () => <MangaSearchPreview /> },
  { id: 'manga-layout', label: 'Manga: Layout', render: () => <MangaLayoutPreview /> },
  { id: 'manga-history', label: 'Manga: Verlauf', render: () => <MangaHistoryPreview /> },
  { id: 'books', label: 'Bücher: Übersicht', render: () => <BooksOverviewPreview /> },
  { id: 'books-empty', label: 'Bücher: leer', render: () => <BooksEmptyPreview /> },
  { id: 'book-detail', label: 'Bücher: Detail', render: () => <BookDetailPreview /> },
  {
    id: 'book-detail-manga',
    label: 'Bücher: Manga-Band',
    render: () => <BookDetailMangaPreview />,
  },
  {
    id: 'book-detail-manga-offer',
    label: 'Bücher: Manga-Band zur Wahl',
    render: () => <BookDetailMangaOfferPreview />,
  },
  {
    id: 'book-detail-manga-bare',
    label: 'Bücher: Manga-Band ohne Daten',
    render: () => <BookDetailBareMangaPreview />,
  },
  { id: 'book-search', label: 'Bücher: Suche', render: () => <BookSearchPreview /> },
  {
    id: 'book-series-add',
    label: 'Bücher: Reihe hinzufügen',
    render: () => <BookSeriesAddPreview />,
  },
  {
    id: 'book-series-add-sheet',
    label: 'Bücher: Reihe hinzufügen (Sheet)',
    render: () => <BookSeriesAddPreview sheet />,
  },
  { id: 'isbn-scanner', label: 'Bücher: ISBN-Scanner', render: () => <IsbnScannerPreview /> },
  {
    id: 'book-overlay-search',
    label: 'Bücher: Such-Overlay',
    render: () => <BookOverlaySearchPreview />,
  },
  { id: 'app-page', label: 'App-Seite (?p=home|ratings|…)', render: () => <AppPageByParam /> },
  { id: 'series-page', label: 'Serie: ganze Seite', render: () => <SeriesPagePreview /> },
  { id: 'movie-page', label: 'Film: ganze Seite', render: () => <MoviePagePreview /> },
  { id: 'person', label: 'Personen: Seite', render: () => <PersonPagePreview /> },
  { id: 'movie-hero-add', label: 'Film: Hinzufügen', render: () => <MovieHeroAddPreview /> },
  { id: 'series-hero', label: 'Serie: Kopf', render: () => <SeriesHeroPreview /> },
  { id: 'people-search', label: 'Suche: Personen + Manga', render: () => <PeopleSearchPreview /> },
  { id: 'book-shelf', label: 'Bücher: Regal', render: () => <BookShelfPreview /> },
  { id: 'book-stats', label: 'Bücher: Statistik', render: () => <BookStatsPreview /> },
  { id: 'episode-share', label: 'Chat: Folge teilen', render: () => <EpisodeSharePreview /> },
  { id: 'chat-reply', label: 'Chat: Antworten + Links', render: () => <ChatReplyPreview /> },
  { id: 'notifications', label: 'Benachrichtigungen', render: () => <NotificationHubPreview /> },
  {
    id: 'notifications-friends',
    label: 'Benachrichtigungen: nur Freunde',
    render: () => <NotificationHubPreview friendsOnly />,
  },
  { id: 'patch-notes', label: 'Patch Notes', render: () => <PatchNotesPage /> },
  {
    id: 'friend-books',
    label: 'Freund: Geschenkideen',
    render: () => <FriendBooksInsightsPreview />,
  },
  { id: 'book-import', label: 'Bücher: Import', render: () => <BookImportPreview /> },
  { id: 'reading-hub', label: 'Lesen: Alle', render: () => <ReadingHubPreview /> },
  {
    id: 'reading-list',
    label: 'Lesen: Leseliste',
    render: () => <ReadingSubpagePreview page={<ReadingListPage />} />,
  },
  {
    id: 'reading-library',
    label: 'Lesen: Bibliothek',
    render: () => <ReadingSubpagePreview page={<ReadingLibraryTab />} />,
  },
  {
    id: 'reading-discover',
    label: 'Lesen: Entdecken',
    render: () => <ReadingSubpagePreview page={<ReadingDiscoverPage />} />,
  },
  {
    id: 'reading-stats',
    label: 'Lesen: Statistik',
    render: () => <ReadingSubpagePreview page={<ReadingStatsPage />} />,
  },
  {
    id: 'reading-history',
    label: 'Lesen: Verlauf',
    render: () => <ReadingSubpagePreview page={<ReadingHistoryPage />} />,
  },
  {
    id: 'reading-catch-up',
    label: 'Lesen: Aufholen',
    render: () => <ReadingSubpagePreview page={<ReadingCatchUpPage />} />,
  },
  {
    id: 'reading-catch-up-manga',
    label: 'Lesen: Aufholen (Manga, lange Titel)',
    render: () => <ReadingCatchUpMangaPreview page={<ReadingCatchUpPage />} />,
  },
  { id: 'coin-egg', label: 'Lesen: Flos Münze', render: () => <CoinEggPreview /> },
  {
    id: 'coin-egg-photo',
    label: 'Lesen: Flos Münze (Profilbild)',
    render: () => <CoinEggPreview photo />,
  },
  { id: 'incomingrequest', label: 'Eingehende Anfrage', render: () => <IncomingRequestPreview /> },
  { id: 'friendinsights', label: 'Freund: Insights', render: () => <FriendInsightsPreview /> },
  { id: 'crop', label: 'Bild zuschneiden', render: () => <CropSheetPreview /> },
  { id: 'lightbox', label: 'Chat-Bild groß', render: () => <LightboxPreview /> },
  { id: 'avatar', label: 'Profilbild groß', render: () => <AvatarViewerPreview /> },
  { id: 'tour', label: 'Seitenhilfe', render: () => <PageTourPreview /> },
  { id: 'leaderboard', label: 'Rangliste', render: () => <LeaderboardPreview /> },
  {
    id: 'leaderboard-empty',
    label: 'Rangliste: ohne Freunde',
    render: () => <LeaderboardEmptyPreview />,
  },
  { id: 'catchup', label: 'Aufhol-Plan', render: () => <CatchUpPreview /> },
  { id: 'countdown-movies', label: 'Film-Countdown', render: () => <CountdownMoviesPreview /> },
  { id: 'recent-starts', label: 'Gerade gestartet', render: () => <RecentStartsPreview /> },
  { id: 'dropoff', label: 'Aussteiger-Radar', render: () => <DropOffPreview /> },
  { id: 'unhide', label: 'Wieder einblenden', render: () => <UnhideProviderPreview /> },
  { id: 'friendadd', label: 'Freundesprofil-Karten', render: () => <FriendAddCardPreview /> },
  { id: 'historymovies', label: 'Verlauf: Filme', render: () => <HistoryMoviesPreview /> },
  {
    id: 'calendaradd',
    label: 'Freundes-Kalender: hinzufügen',
    render: () => <FriendCalendarAddPreview />,
  },
  { id: 'ratingfolders', label: 'Bewertungs-Listen', render: () => <RatingFoldersPreview /> },
  { id: 'ratingfolderbar', label: 'Listen-Kopf', render: () => <RatingFolderBarPreview /> },
  {
    id: 'sharedlist-guest',
    label: 'Geteilte Liste (Gast)',
    render: () => <SharedListGuestPreview />,
  },
  { id: 'sharedlist-user', label: 'Geteilte Liste', render: () => <SharedListUserPreview /> },
  { id: 'listcollage', label: 'Listen-Collage', render: () => <ListCollagePreview /> },
  { id: 'detailactions', label: 'Detail-Aktionen', render: () => <DetailActionsPreview /> },
  { id: 'sharefolder', label: 'Liste teilen', render: () => <ShareFolderSheetPreview /> },
  {
    id: 'ratingfolderactions',
    label: 'Liste: Long-Press',
    render: () => <RatingFolderActionsPreview />,
  },
  {
    id: 'ratingitemactions',
    label: 'Titel: Long-Press',
    render: () => <RatingItemActionsPreview />,
  },
  { id: 'rewatch-list', label: 'Rewatch-Liste: Listen', render: () => <RewatchListPreview /> },
  {
    id: 'rewatch-actions',
    label: 'Rewatch-Liste: Long-Press',
    render: () => <RewatchActionsPreview />,
  },
  {
    id: 'rewatch-home',
    label: 'Rewatch-Liste: Startseite',
    render: () => <RewatchHomeRowPreview />,
  },
  {
    id: 'rewatch-edit',
    label: 'Rewatch-Liste: Bearbeiten',
    render: () => <RewatchEditSheetPreview />,
  },
  {
    id: 'rewatch-new',
    label: 'Rewatch-Liste: Anlegen',
    render: () => <RewatchEditSheetPreview fresh />,
  },
  { id: 'watchnextfilter', label: 'Weiter: Filter', render: () => <WatchNextFilterPreview /> },
  { id: 'plan-new', label: 'Plan: Serientermin', render: () => <WatchPlanNewPreview /> },
  { id: 'plan-group', label: 'Plan: Reihe', render: () => <WatchPlanGroupPreview /> },
  {
    id: 'yearfilter',
    label: 'Filter: Erscheinungsjahr',
    render: () => <RatingsYearFilterPreview />,
  },
  { id: 'watchnextbadge', label: 'Weiter: Filter aktiv', render: () => <WatchNextBadgePreview /> },
  { id: 'duo-shell', label: 'Shell: Safe-Areas / iPhone Duo', render: () => <DuoShellPreview /> },
  {
    id: 'season-mark-nudge',
    label: 'Staffel abhaken + Tipp',
    render: () => <SeasonMarkNudgePreview />,
  },
  {
    id: 'season-mark-home',
    label: 'Startseite: Weiterschauen + Tipp',
    render: () => <HomeNudgePreview />,
  },
  {
    id: 'home-section-colors',
    label: 'Startseite: Sektionsfarben',
    render: () => <HomeSectionColorsPreview />,
  },
  {
    id: 'season-mark-overview',
    label: 'Übersicht nach dem Tipp',
    render: () => <BulkHighlightPreview />,
  },
  {
    id: 'film-kalender-card',
    label: 'Film-Kalender: Karte',
    render: () => <FilmKalenderCardPreview />,
  },
];

export const DevUiPreviewPage = () => {
  const [params, setParams] = useSearchParams();
  const solo = params.get('solo');
  const selected = params.get('view') || VIEWS[0].id;

  if (solo) {
    const view = VIEWS.find((v) => v.id === solo);
    return <>{view?.render() ?? <p style={{ padding: 24 }}>Unbekannt: {solo}</p>}</>;
  }

  return (
    <div style={{ padding: '20px', paddingBottom: 'var(--page-bottom-gap)' }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 4px' }}>UI-Vorschau</h1>
      <p style={{ fontSize: 13, opacity: 0.7, margin: '0 0 16px' }}>
        Overlays in echten Fensterbreiten. Jedes Feld ist ein eigener Viewport — Media-Queries und
        <code style={{ margin: '0 4px' }}>position: fixed</code>
        verhalten sich wie auf dem Gerät.
      </p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {VIEWS.map((view) => (
          <button
            key={view.id}
            onClick={() => setParams({ view: view.id })}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              cursor: 'pointer',
              border: '1px solid rgba(255,255,255,0.2)',
              background: view.id === selected ? 'var(--color-primary)' : 'transparent',
              color: view.id === selected ? '#fff' : 'inherit',
              fontWeight: 600,
            }}
          >
            {view.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {WIDTHS.map((size) => (
          <figure key={size.label} style={{ margin: 0 }}>
            <figcaption style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>
              {size.label} · {size.width}px
            </figcaption>
            <iframe
              title={`${selected} @ ${size.width}`}
              src={`/dev/ui-preview?solo=${selected}`}
              width={size.width}
              height={size.height}
              style={{
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 12,
                background: 'var(--theme-background, #000)',
                maxWidth: '100%',
              }}
            />
          </figure>
        ))}
      </div>
    </div>
  );
};
