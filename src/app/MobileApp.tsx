import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useRatingsOriginTracker } from '../hooks/ui/useRatingsOrigin';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Layout, ScrollEscapeHost, ScrollToTop } from '../components/layout';
import { MainTabs } from '../components/layout/MainTabs';
import { MAIN_TAB_PATHS } from '../config/navItems';
import { useAuth } from '../contexts/AuthContext';
import { ADMIN_UID } from '../config/admin';
import { useOptimizedFriends } from '../contexts/OptimizedFriendsContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useAdminHealthAlert } from '../hooks/admin/useAdminHealthAlert';
import { usePetGiftReceiver } from '../hooks/pet/usePetGiftReceiver';
import { useNetworkStatus } from '../hooks/platform/useNetworkStatus';
import { t } from '../services/i18n';
import { showToast } from '../lib/interaction/toast';
import { getPendingInviteCode } from '../services/invite/pendingInvite';
import { LoadingSpinner } from '../components/ui/feedback/LoadingSpinner';
import { PushOptInPrompt } from '../components/PushOptInPrompt';
import { WidgetDataSync } from '../components/WidgetDataSync';
import { SharedListSync } from '../components/SharedListSync';
import { MediaActionsHost } from '../features/mediaActions/MediaActionsHost';
import { CrossoverHost } from '../features/crossover/CrossoverHost';
import { EpisodeRatingSheetHost } from '../components/EpisodeRatingSheetHost';
import { AvatarViewerHost } from '../components/AvatarViewerHost';
import { SeasonalHost } from '../components/seasonal/SeasonalHost';
import { bindOwnPhotoURL } from '../services/profile/ownProfilePhoto';
import { PageTourHost } from '../features/tour';
import '../styles/App.css';

// Haupt-Tabs leben in MainTabs (Keep-Alive) — hier nur die übrigen Routen
import {
  SeriesDetailPage,
  MovieDetailPage,
  PersonPage,
  ThemePage,
  HomeLayoutPage,
  WrappedPage,
  ActorUniversePage,
  SettingsPage,
  EpisodeManagementPage,
  EpisodeDiscussionPage,
  RatingEditorPage,
  FriendProfilePage,
  TasteMatchPage,
  TasteProfilePage,
  WatchJourneyPage,
  HiddenSeriesPage,
  ImpressumPage,
  PrivacyPage,
  DiscussionFeedPage,
  OnboardingPage,
  PatchNotesPage,
  AdminDashboardPage,
  BugReportPage,
  SuggestSeriesPage,
  MangaDetailPage,
  MangaSearchPage,
  ReadingLayoutPage,
  ReadingListPage,
  ReadingCatchUpPage,
  ReadingHistoryPage,
  ReadingStatsPage,
  ReadingDiscoverPage,
  ReadingGenrePage,
  BookSearchPage,
  BookDetailPage,
  BookImportPage,
  AnimeSeasonPage,
  SerienKalenderPage,
  FilmKalenderPage,
  ChatsPage,
  ChatThreadPage,
  preloadRoutes,
  SharedListPage,
} from './lazyRoutes';

// Nur im Dev-Server: Vorschau aller neuen Pet-Inhalte unter /dev/pet-preview
const DevPetPreviewPage = import.meta.env.DEV
  ? lazy(() => import('../pages/DevPetPreview').then((m) => ({ default: m.DevPetPreviewPage })))
  : null;

// Nur im Dev-Server: Overlays und Sheets in mehreren Fensterbreiten unter
// /dev/ui-preview — faengt Layout-Fehler, die nur auf breiten Fenstern auftreten.
const DevUiPreviewPage = import.meta.env.DEV
  ? lazy(() => import('../pages/DevUiPreview').then((m) => ({ default: m.DevUiPreviewPage })))
  : null;

// Themed Spinner statt rohem "Loading..."-Text — das hier ist der Suspense-
// Fallback, den Nutzer beim ersten Besuch fast jeder Lazy-Route sehen
/** Alte Lese-Adressen: Filter aus der URL wandern mit auf die gemeinsame Seite. */
const KeepSearchRedirect = ({ to, extra }: { to: string; extra?: string }) => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  for (const [key, value] of new URLSearchParams(extra))
    if (!params.has(key)) params.set(key, value);
  const query = params.toString();
  return <Navigate to={query ? `${to}?${query}` : to} replace />;
};

const PageLoader = () => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: 'var(--vh, 100vh)',
      background: 'var(--theme-background, #000000)',
    }}
  >
    <LoadingSpinner />
  </div>
);

export const MobileApp = () => {
  const { onboardingComplete, user } = useAuth() || {};
  const location = useLocation();
  useRatingsOriginTracker();

  // Nur die Startseite setzt homeConfig — bei einem Start auf einer anderen
  // Seite (Push, Deep Link, Onboarding) wartete der Splash sonst bis zum Limit.
  const startsOnHome = location.pathname === '/' || location.pathname === '/watch';
  useEffect(() => {
    if (!startsOnHome) window.setAppReady?.('homeConfig', true);
  }, [startsOnHome]);
  const { unreadActivitiesCount, unreadRequestsCount, friendActivities, friendRequests } =
    useOptimizedFriends();
  const { unreadCount: notificationUnreadCount, notifications: generalNotifications } =
    useNotifications();

  useNetworkStatus();

  const totalUnread = unreadActivitiesCount + unreadRequestsCount + notificationUnreadCount;

  // Build ticker messages from recent activities
  const tickerMessages = useMemo(() => {
    if (totalUnread === 0) return [];
    const messages: string[] = [];

    for (const activity of friendActivities.slice(0, 5)) {
      const name = activity.userName || t('Jemand');
      switch (activity.type) {
        case 'series_added':
        case 'movie_added':
          messages.push(
            t('{name} hat "{title}" hinzugefügt', { name, title: activity.itemTitle ?? '' })
          );
          break;
        case 'series_rated':
        case 'rating_updated':
        case 'movie_rated':
        case 'rating_updated_movie':
          messages.push(
            t('{name} hat "{title}" mit {rating}/10 bewertet', {
              name,
              title: activity.itemTitle ?? '',
              rating: activity.rating ?? '',
            })
          );
          break;
        case 'series_added_to_watchlist':
        case 'movie_added_to_watchlist':
          messages.push(
            t('{name} hat "{title}" auf die Watchlist gesetzt', {
              name,
              title: activity.itemTitle ?? '',
            })
          );
          break;
      }
    }

    for (const req of friendRequests) {
      messages.push(
        t('{name} möchte dein Freund werden', { name: req.fromUsername || t('Jemand') })
      );
    }

    for (const notif of generalNotifications.filter((n) => !n.read).slice(0, 3)) {
      messages.push(notif.title);
    }

    return messages;
  }, [totalUnread, friendActivities, friendRequests, generalNotifications]);

  const [tickerIndex, setTickerIndex] = useState(0);
  const tickerRef = useRef(tickerIndex);

  useEffect(() => {
    tickerRef.current = tickerIndex;
  }, [tickerIndex]);

  // Einladungscode aus dem Link einlösen, sobald das Konto eingerichtet ist.
  const uid = user?.uid;
  useEffect(() => {
    if (!uid || onboardingComplete === false || !getPendingInviteCode()) return;
    void import('../services/invite/inviteService')
      .then((m) => m.redeemPendingInvite())
      .then((result) => {
        if (result === 'ok') {
          showToast(t('Eingelöst! Dein Geschenk wartet in den Benachrichtigungen.'), 4500);
        }
      })
      .catch(() => {});
  }, [uid, onboardingComplete]);

  // Cycle through ticker messages in the tab title
  useEffect(() => {
    if (totalUnread === 0 || tickerMessages.length === 0) {
      document.title = 'TV-RANK';
      return;
    }

    const safeIndex = tickerRef.current % tickerMessages.length;
    document.title = `(${totalUnread}) ${tickerMessages[safeIndex]} — TV-RANK`;

    if (tickerMessages.length <= 1) return;

    const interval = setInterval(() => {
      setTickerIndex((prev) => {
        const next = (prev + 1) % tickerMessages.length;
        document.title = `(${totalUnread}) ${tickerMessages[next]} — TV-RANK`;
        return next;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [totalUnread, tickerMessages]);

  useAdminHealthAlert();
  usePetGiftReceiver();

  // Preload lazy route chunks + cleanup old tickets in the background.
  // Ticket-Cleanup liest die komplette bugTickets-Liste — nach der Regel-
  // Haertung darf das nur der Admin (sonst permission-denied). Deshalb nur
  // fuer den Admin ausloesen.
  // Eigenes Profilbild an das Konto binden — eine Quelle fuer alle Avatare.
  useEffect(() => {
    bindOwnPhotoURL(user?.uid);
  }, [user?.uid]);

  useEffect(() => {
    preloadRoutes({ isAdmin: user?.uid === ADMIN_UID });
    // .catch nicht vergessen: nach einem Deploy sind die Chunk-Hashes eines
    // lange offenen Tabs weg, Hosting liefert dann die index.html und der
    // import() lehnt mit "not a valid JavaScript MIME type" ab. Ohne catch
    // waere das eine unbehandelte Rejection. Den Reload schaerft
    // preloadRoutes() oben, das im selben Effekt laeuft.
    const quiet = () => {};
    if (user?.uid === ADMIN_UID) {
      import('../pages/BugReport/useBugReportData').then((m) => m.cleanupOldTickets()).catch(quiet);
    }
    if (user?.uid) {
      import('../services/notifications/pushNotifications')
        .then((m) => m.initNativePush(user.uid))
        .catch(quiet);
      import('../services/settings/languageSync')
        .then((m) => m.syncAppLanguageToProfile(user.uid))
        .catch(quiet);
      import('../services/settings/timezoneSync')
        .then((m) => m.syncTimezoneToProfile(user.uid))
        .catch(quiet);
      import('../services/discussion/spoilerReveals')
        .then((m) => m.syncSpoilerReveals(user.uid))
        .catch(quiet);
      import('../services/settings/spoilerMode')
        .then((m) => m.syncSpoilerLevel(user.uid))
        .catch(quiet);
    }
  }, [user?.uid]);

  // Redirect to onboarding if not complete
  if (onboardingComplete === false && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  const isTabPath = MAIN_TAB_PATHS.has(location.pathname);

  return (
    <div className="mobile-app">
      <ScrollToTop />
      <PushOptInPrompt />
      <WidgetDataSync />
      <SharedListSync />
      <MediaActionsHost />
      <CrossoverHost />
      <EpisodeRatingSheetHost />
      <PageTourHost />
      <AvatarViewerHost />
      <SeasonalHost />
      <ScrollEscapeHost />
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <div style={{ display: isTabPath ? undefined : 'none' }}>
            <Layout>
              <MainTabs />
            </Layout>
          </div>
          {!isTabPath && (
            <Routes>
              {/* Onboarding - Full-screen, no Layout */}
              <Route path="/onboarding" element={<OnboardingPage />} />

              {/* Additional Pages */}
              <Route
                path="/discussions"
                element={
                  <Layout hideNav>
                    <DiscussionFeedPage />
                  </Layout>
                }
              />
              <Route
                path="/theme"
                element={
                  <Layout hideNav>
                    <ThemePage />
                  </Layout>
                }
              />
              <Route
                path="/home-layout"
                element={
                  <Layout hideNav>
                    <HomeLayoutPage />
                  </Layout>
                }
              />
              <Route
                path="/taste-profile"
                element={
                  <Layout hideNav>
                    <TasteProfilePage />
                  </Layout>
                }
              />
              {/* Wrapped routes - config wird in WrappedPage aus Firebase geprüft */}
              <Route path="/wrapped" element={<WrappedPage />} />
              <Route path="/wrapped/:year" element={<WrappedPage />} />
              <Route
                path="/actor-universe"
                element={
                  <Layout hideNav>
                    <ActorUniversePage />
                  </Layout>
                }
              />
              <Route
                path="/settings"
                element={
                  <Layout hideNav>
                    <SettingsPage />
                  </Layout>
                }
              />

              {/* Detail Pages */}
              <Route
                path="/series/:id"
                element={
                  <Layout hideNav>
                    <SeriesDetailPage />
                  </Layout>
                }
              />
              <Route
                path="/episodes/:id"
                element={
                  <Layout hideNav>
                    <EpisodeManagementPage />
                  </Layout>
                }
              />
              <Route
                path="/episode/:seriesId/s/:seasonNumber/e/:episodeNumber"
                element={
                  <Layout hideNav>
                    <EpisodeDiscussionPage />
                  </Layout>
                }
              />
              <Route
                path="/rating/:type/:id"
                element={
                  <Layout hideNav>
                    <RatingEditorPage />
                  </Layout>
                }
              />
              <Route
                path="/movie/:id"
                element={
                  <Layout hideNav>
                    <MovieDetailPage />
                  </Layout>
                }
              />
              <Route
                path="/person/:id"
                element={
                  <Layout hideNav>
                    <PersonPage />
                  </Layout>
                }
              />
              <Route
                path="/friend/:id"
                element={
                  <Layout hideNav>
                    <FriendProfilePage />
                  </Layout>
                }
              />
              <Route path="/taste-match/:friendId" element={<TasteMatchPage />} />
              <Route path="/watch-journey" element={<WatchJourneyPage />} />
              <Route path="/hidden-series" element={<HiddenSeriesPage />} />
              <Route path="/list/:id" element={<SharedListPage />} />
              <Route
                path="/anime-season"
                element={
                  <Layout hideNav>
                    <AnimeSeasonPage />
                  </Layout>
                }
              />
              <Route
                path="/serien-kalender"
                element={
                  <Layout hideNav>
                    <SerienKalenderPage />
                  </Layout>
                }
              />
              <Route
                path="/film-kalender"
                element={
                  <Layout hideNav>
                    <FilmKalenderPage />
                  </Layout>
                }
              />
              <Route
                path="/patch-notes"
                element={
                  <Layout hideNav>
                    <PatchNotesPage />
                  </Layout>
                }
              />
              {DevPetPreviewPage && (
                <Route
                  path="/dev/pet-preview"
                  element={
                    <Layout hideNav>
                      <DevPetPreviewPage />
                    </Layout>
                  }
                />
              )}
              {DevUiPreviewPage && <Route path="/dev/ui-preview" element={<DevUiPreviewPage />} />}
              <Route
                path="/admin"
                element={
                  <Layout hideNav>
                    <AdminDashboardPage />
                  </Layout>
                }
              />
              <Route
                path="/bug-report"
                element={
                  <Layout hideNav>
                    <BugReportPage />
                  </Layout>
                }
              />
              <Route
                path="/suggest-series"
                element={
                  <Layout hideNav>
                    <SuggestSeriesPage />
                  </Layout>
                }
              />
              {/* Manga Pages - specific routes before :id */}
              <Route
                path="/manga/ratings"
                element={<KeepSearchRedirect to="/ratings" extra="tab=books" />}
              />
              <Route
                path="/manga/search"
                element={
                  <Layout hideNav>
                    <MangaSearchPage />
                  </Layout>
                }
              />
              <Route path="/manga/catch-up" element={<Navigate to="/reading/catch-up" replace />} />
              <Route
                path="/manga/hidden"
                element={<KeepSearchRedirect to="/ratings" extra="tab=books&status=hidden" />}
              />
              <Route
                path="/manga/recently-read"
                element={<Navigate to="/reading/history" replace />}
              />
              <Route path="/manga/stats" element={<Navigate to="/reading/stats" replace />} />
              <Route
                path="/manga/discover"
                element={<KeepSearchRedirect to="/reading/discover" />}
              />
              <Route path="/manga/journey" element={<Navigate to="/reading/stats" replace />} />
              <Route path="/manga/reading-list" element={<Navigate to="/reading/list" replace />} />
              <Route
                path="/manga/collection"
                element={<KeepSearchRedirect to="/ratings" extra="tab=books&medium=manga" />}
              />
              <Route
                path="/reading/list"
                element={
                  <Layout hideNav>
                    <ReadingListPage />
                  </Layout>
                }
              />
              <Route
                path="/reading/catch-up"
                element={
                  <Layout hideNav>
                    <ReadingCatchUpPage />
                  </Layout>
                }
              />
              <Route
                path="/reading/ratings"
                element={<KeepSearchRedirect to="/ratings" extra="tab=books" />}
              />
              <Route
                path="/reading/history"
                element={
                  <Layout hideNav>
                    <ReadingHistoryPage />
                  </Layout>
                }
              />
              <Route
                path="/reading/stats"
                element={
                  <Layout hideNav>
                    <ReadingStatsPage />
                  </Layout>
                }
              />
              <Route
                path="/reading/library"
                element={<KeepSearchRedirect to="/ratings" extra="tab=books" />}
              />
              <Route
                path="/reading/discover"
                element={
                  <Layout hideNav>
                    <ReadingDiscoverPage />
                  </Layout>
                }
              />
              <Route
                path="/reading/genre/:id"
                element={
                  <Layout hideNav>
                    <ReadingGenrePage />
                  </Layout>
                }
              />
              <Route
                path="/reading/layout"
                element={
                  <Layout hideNav>
                    <ReadingLayoutPage />
                  </Layout>
                }
              />
              <Route
                path="/manga/layout"
                element={
                  <Layout hideNav>
                    <ReadingLayoutPage />
                  </Layout>
                }
              />
              <Route
                path="/manga/:id"
                element={
                  <Layout hideNav>
                    <MangaDetailPage />
                  </Layout>
                }
              />
              {/* Bücher - feste Unterseiten vor :bookId */}
              <Route
                path="/books/search"
                element={
                  <Layout hideNav>
                    <BookSearchPage />
                  </Layout>
                }
              />
              <Route
                path="/books/shelf"
                element={<KeepSearchRedirect to="/ratings" extra="tab=books" />}
              />
              <Route path="/books/stats" element={<Navigate to="/reading/stats" replace />} />
              <Route
                path="/books/import"
                element={
                  <Layout hideNav>
                    <BookImportPage />
                  </Layout>
                }
              />
              <Route
                path="/books/:bookId"
                element={
                  <Layout hideNav>
                    <BookDetailPage />
                  </Layout>
                }
              />

              {/* Legal Pages */}
              <Route
                path="/impressum"
                element={
                  <Layout hideNav>
                    <ImpressumPage />
                  </Layout>
                }
              />
              <Route
                path="/privacy"
                element={
                  <Layout hideNav>
                    <PrivacyPage />
                  </Layout>
                }
              />

              {/* Redirect old routes */}
              <Route path="/chats" element={<ChatsPage />} />
              <Route path="/chat/:friendId" element={<ChatThreadPage />} />
              <Route
                path="/profile/:id"
                element={
                  <Layout hideNav>
                    <FriendProfilePage />
                  </Layout>
                }
              />
              <Route path="/friends" element={<Navigate to="/activity?tab=friends" />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          )}
        </Suspense>
      </ErrorBoundary>
    </div>
  );
};
