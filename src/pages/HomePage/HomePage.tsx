import AutoAwesome from '@mui/icons-material/AutoAwesome';
import { AnimatePresence, motion } from 'framer-motion';
import React, { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { t } from '../../services/i18n';
import { showToast } from '../../lib/interaction/toast';
import { SectionHeader } from '../../components/ui';
import { PendingMarker } from '../../components/ui/feedback/PendingMarker';
import { SeriesNotificationHub } from './sheets/SeriesNotificationHub';
import { CaseOpeningOverlay } from '../../components/pet/CaseOpeningOverlay';
import { QuickRatingSheet } from '../../components/ui/overlay/QuickRatingSheet';
import { useSeriesList } from '../../contexts/SeriesListContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useEpisodeSwipeHandlers } from '../../hooks/watch/useEpisodeSwipeHandlers';
import { openSeasonTools } from '../../hooks/watch/bulkMarkNudge';
import { useProactiveRecaps } from '../../hooks/watch/useProactiveRecaps';
import { useSeasonalRecommendations } from '../../hooks/discover/useSeasonalRecommendations';
import { useCountdowns } from '../../hooks/watch/useCountdowns';
import { useUnsubscribedNewSeasons } from '../../hooks/watch/useUnsubscribedNewSeasons';
import { useTMDBTrending } from '../../hooks/discover/useTMDBTrending';
import { useTopRated } from '../../hooks/discover/useTopRated';
import { useRewatchListItems } from './hooks/useRewatchListItems';
import { useWebWorkerStatsOptimized } from '../../hooks/data/useWebWorkerStatsOptimized';
import { CatchUpCard } from './cards/CatchUpCard';
import { RatingQueueCard } from './cards/RatingQueueCard';
import { CountdownBanner } from './cards/CountdownBanner';
import { HiddenSeriesCard } from './cards/HiddenSeriesCard';
import { QuickActionsSection, SecondaryActionsSection } from './sections/HomeActionSections';
import { NotificationSheet } from './sheets/NotificationSheet';
import { PosterNavSheet } from '../../components/ui/overlay/PosterNavSheet';
import { StatsGrid } from './cards/StatsGrid';
import { TasteMatchCard } from './cards/TasteMatchCard';
import { TasteProfileCard } from './cards/TasteProfileCard';
import { TonightCard } from './cards/TonightCard';
import { WatchJourneyCard } from './cards/WatchJourneyCard';
import { WatchStreakCard } from './cards/WatchStreakCard';
import { DailySpinCard } from './cards/DailySpinCard';
import { StreamingReminderCard } from './cards/StreamingReminderCard';
import { ActivityMarquee } from './cards/ActivityMarquee';
import { MilestoneBoxCard } from './cards/MilestoneBoxCard';
import { WrappedNotification } from './sheets/WrappedNotification';
import { useHomeConfig } from './hooks/useHomeConfig';
import { usePetEnabled } from '../../hooks/pet/usePetEnabled';
import { useRewatchHandler } from './hooks/useRewatchHandler';
import { useUnifiedNotifications } from './hooks/useUnifiedNotifications';
import { GreetingSection } from './sections/GreetingSection';
import { AdminMessageBanner } from './cards/AdminMessageBanner';
import { EmailVerifyCard } from './cards/EmailVerifyCard';
import { useGreetingIdentity } from './hooks/useGreetingIdentity';
import { FocusSuggestionCard } from './cards/FocusSuggestionCard';
import { CustomizeHomeLink } from './cards/CustomizeHomeLink';
import { ContinueWatchingSection } from './sections/ContinueWatchingSection';
import { RewatchSection } from './sections/RewatchSection';
import { TodayEpisodesSection } from './sections/TodayEpisodesSection';
import { NewOnSubscriptionsSection } from './sections/NewOnSubscriptionsSection';
import { MediaCarouselSection } from './sections/MediaCarouselSection';

// „Für dich"-Karten, die nur mit eingeschaltetem Pet Sinn ergeben.
const PET_FOR_YOU_CARDS = new Set(['daily-spin', 'milestone-box']);

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const handleOpenSeasonTools = useCallback(
    (seriesId: number, seasonIndex: number) => openSeasonTools(navigate, seriesId, seasonIndex),
    [navigate]
  );
  const authContext = useAuth();
  const user = authContext?.user ?? null;

  // All hooks must be called unconditionally (before any return)
  const identity = useGreetingIdentity(user);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  const {
    seriesWithNewSeasons,
    inactiveSeries,
    inactiveRewatches,
    clearNewSeasons,
    clearInactiveSeries,
    clearInactiveRewatches,
    unratedSeries,
    clearUnratedSeries,
    providerChanges,
    clearProviderChanges,
    hiddenProviderChanges,
    clearHiddenProviderChanges,
    toggleHideSeries,
    animeMangaHandoffs,
    clearAnimeMangaHandoffs,
  } = useSeriesList();
  const { currentTheme } = useTheme();
  const { countdowns, recent: recentStarts } = useCountdowns();
  const proactiveRecaps = useProactiveRecaps();
  const config = useHomeConfig(user?.uid ?? '');
  const petEnabled = usePetEnabled();
  const notifs = useUnifiedNotifications();
  const { entries: unsubscribedNewSeasons, dismiss: dismissUnsubscribedNewSeasons } =
    useUnsubscribedNewSeasons(seriesWithNewSeasons);

  const handleUnhideSeries = useCallback(
    async (seriesId: number) => {
      try {
        await toggleHideSeries(seriesId, false);
        showToast(t('Serie wird wieder angezeigt'), 2500, 'success');
      } catch {
        showToast(t('Fehler beim Ändern des Status.'), 2500, 'error');
      }
    },
    [toggleHideSeries]
  );

  const {
    continueWatching,
    swipingContinueEpisodes,
    setSwipingContinueEpisodes,
    dragOffsetsContinue,
    setDragOffsetsContinue,
    completingContinueEpisodes,
    hiddenContinueEpisodes,
    handleContinueEpisodeComplete,
    todayEpisodes,
    swipingEpisodes,
    setSwipingEpisodes,
    dragOffsetsEpisodes,
    setDragOffsetsEpisodes,
    completingEpisodes,
    hiddenEpisodes,
    handleEpisodeComplete,
    swipeDirections,
    quickRatingOpen,
    quickRatingSeries,
    quickRatingSeasonNumber,
    closeQuickRating,
    saveQuickRating,
  } = useEpisodeSwipeHandlers({ onOpenSeasonTools: handleOpenSeasonTools });

  const {
    rewatchEpisodes,
    completingRewatches,
    hiddenRewatches,
    swipingRewatches,
    dragOffsetsRewatches,
    rewatchSwipeDirections,
    handleRewatchComplete,
    handleRewatchSwipeStart,
    handleRewatchSwipeDrag,
    handleRewatchSwipeEnd,
  } = useRewatchHandler();

  const [posterNav, setPosterNav] = useState<{
    open: boolean;
    seriesId: number;
    title: string;
    episodePath: string;
  }>({ open: false, seriesId: 0, title: '', episodePath: '' });
  const [showNotifications, setShowNotifications] = useState(false);
  const onRatedCallbackRef = useRef<(() => void) | null>(null);
  const [caseOpeningDrop, setCaseOpeningDrop] = useState<{
    dropId: string;
    accessoryId: string;
    rarity: string;
  } | null>(null);

  const stats = useWebWorkerStatsOptimized();
  const { trending, loading: trendingLoading } = useTMDBTrending();
  const seasonal = useSeasonalRecommendations();
  const topRated = useTopRated();
  const rewatchListItems = useRewatchListItems();

  // React 19: defer the heavy below-the-fold lists so they don't block the
  // above-the-fold paint. When trending/topRated arrive, the render is
  // interruptible — user interactions (scroll, tap) stay snappy even if the
  // posters lists are mid-render.
  const deferredTrending = useDeferredValue(trending);
  const deferredTopRated = useDeferredValue(topRated);
  const deferredSeasonalItems = useDeferredValue(seasonal.items);

  // Early returns after all hooks
  if (!authContext || !user) {
    return <div>{t('Weiterleitung…')}</div>;
  }

  const handlePosterClick = (seriesId: number, title: string, episodePath: string) => {
    setPosterNav({ open: true, seriesId, title, episodePath });
  };

  const handleContinueSwipeStart = (key: string) =>
    setSwipingContinueEpisodes((prev) => new Set(prev).add(key));
  const handleContinueSwipeDrag = (key: string, offset: number) =>
    setDragOffsetsContinue((prev) => ({ ...prev, [key]: offset }));
  const handleContinueSwipeEnd = (key: string) => {
    setSwipingContinueEpisodes((prev) => {
      const s = new Set(prev);
      s.delete(key);
      return s;
    });
    setDragOffsetsContinue((prev) => {
      const o = { ...prev };
      delete o[key];
      return o;
    });
  };

  const handleTodaySwipeStart = (key: string) =>
    setSwipingEpisodes((prev) => new Set(prev).add(key));
  const handleTodaySwipeDrag = (key: string, offset: number) =>
    setDragOffsetsEpisodes((prev) => ({ ...prev, [key]: offset }));
  const handleTodaySwipeEnd = (key: string) => {
    setSwipingEpisodes((prev) => {
      const s = new Set(prev);
      s.delete(key);
      return s;
    });
    setDragOffsetsEpisodes((prev) => {
      const o = { ...prev };
      delete o[key];
      return o;
    });
  };

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'activity-marquee':
        return <ActivityMarquee key="activity-marquee" scope="watch" />;

      case 'quick-actions':
        return <QuickActionsSection key="quick-actions" config={config} navigate={navigate} />;

      case 'secondary-actions':
        return (
          <SecondaryActionsSection key="secondary-actions" config={config} navigate={navigate} />
        );

      case 'countdown':
        // Ein Banner: der nächste Start; ist nichts angekündigt, der zuletzt gestartete Titel.
        // Alle gerade gestarteten stehen auf der Countdown-Seite im Reiter „Gerade gestartet“.
        if (countdowns.length > 0) {
          return (
            <CountdownBanner
              key="countdown"
              countdown={countdowns[0]}
              totalCount={countdowns.length}
              navigate={navigate}
            />
          );
        }
        if (recentStarts.length === 0) return null;
        return (
          <CountdownBanner
            key="countdown"
            countdown={recentStarts[0]}
            totalCount={recentStarts.length}
            navigate={navigate}
          />
        );

      case 'for-you': {
        const comps: Record<string, React.ReactNode> = {
          tonight: <TonightCard key="tonight" />,
          'watch-streak': <WatchStreakCard key="watch-streak" />,
          'daily-spin': <DailySpinCard key="daily-spin" />,
          'milestone-box': <MilestoneBoxCard key="milestone-box" />,
          'taste-profile': <TasteProfileCard key="taste-profile" />,
          'taste-match': <TasteMatchCard key="taste-match" />,
          'watch-journey': <WatchJourneyCard key="watch-journey" />,
          'rating-queue': <RatingQueueCard key="rating-queue" />,
          'catch-up': <CatchUpCard key="catch-up" />,
          'streaming-reminder': <StreamingReminderCard key="streaming-reminder" />,
          'hidden-series': <HiddenSeriesCard key="hidden-series" />,
        };
        const visible = config.forYouOrder.filter(
          (id) => !config.hiddenForYou.includes(id) && (petEnabled || !PET_FOR_YOU_CARDS.has(id))
        );
        if (visible.length === 0) return null;
        return (
          <section key="for-you" style={{ marginBottom: 'var(--home-section-gap)' }}>
            <SectionHeader
              icon={<AutoAwesome />}
              iconColor={currentTheme.accent}
              title={t('Für dich')}
            />
            <div
              style={{
                // Breite Screens: Karten kacheln statt endlos zu stapeln. Die
                // 20px-Eigenmargins der Karten dienen als Spalten-Gutter.
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 460px), 1fr))',
                gap: '12px 0',
                // Jede Karte behält ihre eigene Höhe — sonst wächst die Nachbarkarte mit, wenn eine aufklappt.
                alignItems: 'start',
              }}
            >
              {visible.map((id) => comps[id])}
            </div>
          </section>
        );
      }

      case 'stats':
        return (
          <div key="stats" style={{ padding: '0 20px', marginBottom: '20px' }}>
            <StatsGrid />
          </div>
        );

      case 'continue-watching':
        return (
          <ContinueWatchingSection
            key="continue-watching"
            items={continueWatching}
            hiddenEpisodes={hiddenContinueEpisodes}
            completingEpisodes={completingContinueEpisodes}
            swipingEpisodes={swipingContinueEpisodes}
            dragOffsets={dragOffsetsContinue}
            swipeDirections={swipeDirections}
            onSwipeStart={handleContinueSwipeStart}
            onSwipeDrag={handleContinueSwipeDrag}
            onSwipeEnd={handleContinueSwipeEnd}
            onComplete={handleContinueEpisodeComplete}
            onPosterClick={handlePosterClick}
          />
        );

      case 'rewatches':
        return (
          <RewatchSection
            key="rewatches"
            episodes={rewatchEpisodes}
            hiddenRewatches={hiddenRewatches}
            completingRewatches={completingRewatches}
            swipingRewatches={swipingRewatches}
            dragOffsets={dragOffsetsRewatches}
            swipeDirections={rewatchSwipeDirections}
            onSwipeStart={handleRewatchSwipeStart}
            onSwipeDrag={handleRewatchSwipeDrag}
            onSwipeEnd={handleRewatchSwipeEnd}
            onComplete={handleRewatchComplete}
            onPosterClick={handlePosterClick}
          />
        );

      case 'today-episodes':
        return (
          <TodayEpisodesSection
            key="today-episodes"
            episodes={todayEpisodes}
            hiddenEpisodes={hiddenEpisodes}
            completingEpisodes={completingEpisodes}
            swipingEpisodes={swipingEpisodes}
            dragOffsets={dragOffsetsEpisodes}
            swipeDirections={swipeDirections}
            onSwipeStart={handleTodaySwipeStart}
            onSwipeDrag={handleTodaySwipeDrag}
            onSwipeEnd={handleTodaySwipeEnd}
            onComplete={handleEpisodeComplete}
            onPosterClick={handlePosterClick}
          />
        );

      case 'rewatch-list':
        return (
          <MediaCarouselSection
            key="rewatch-list"
            variant="rewatch-list"
            items={rewatchListItems}
            title={t('Nochmal schauen')}
            onSeeAll={() => navigate('/ratings?tab=folders&folder=rewatch')}
          />
        );

      case 'new-on-subs':
        return <NewOnSubscriptionsSection key="new-on-subs" />;

      case 'seasonal':
        return (
          <MediaCarouselSection
            key="seasonal"
            variant="seasonal"
            items={deferredSeasonalItems}
            title={seasonal.title}
            loading={seasonal.loading}
          />
        );

      case 'trending':
        return (
          <MediaCarouselSection
            key="trending"
            variant="trending"
            items={deferredTrending}
            title={t('Trending diese Woche')}
            loading={trendingLoading}
          />
        );

      case 'top-rated':
        return (
          <MediaCarouselSection
            key="top-rated"
            variant="top-rated"
            items={deferredTopRated}
            title={t('Bestbewertet')}
            onSeeAll={() => navigate('/ratings')}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div style={{ overflowY: 'auto', position: 'relative' }}>
      {notifs.badgePending && <PendingMarker />}
      <GreetingSection
        displayName={identity.displayName}
        photoURL={identity.photoURL}
        totalUnreadBadge={notifs.totalUnreadBadge}
        onNotificationsOpen={() => setShowNotifications(true)}
        watchedEpisodes={stats.watchedEpisodes}
        totalMovies={stats.totalMovies}
        progress={stats.progress}
        todayEpisodes={stats.todayEpisodes}
        showStatPods={!config.hiddenHeader.includes('stat-pods')}
      />

      <SeriesNotificationHub
        proactiveRecaps={proactiveRecaps}
        unsubscribedNewSeasons={unsubscribedNewSeasons}
        onDismissUnsubscribed={dismissUnsubscribedNewSeasons}
        providerChanges={providerChanges}
        onDismissProvider={clearProviderChanges}
        hiddenProviderChanges={hiddenProviderChanges}
        onDismissHiddenProvider={clearHiddenProviderChanges}
        onUnhideSeries={handleUnhideSeries}
        seriesWithNewSeasons={seriesWithNewSeasons}
        onDismissNewSeasons={clearNewSeasons}
        inactiveSeries={inactiveSeries}
        onDismissInactive={clearInactiveSeries}
        inactiveRewatches={inactiveRewatches}
        onDismissInactiveRewatch={clearInactiveRewatches}
        unratedSeries={unratedSeries}
        onDismissUnrated={clearUnratedSeries}
        animeMangaHandoffs={animeMangaHandoffs}
        onDismissAnimeManga={clearAnimeMangaHandoffs}
      />

      <WrappedNotification />

      <EmailVerifyCard />

      <AdminMessageBanner />

      <FocusSuggestionCard />

      <AnimatePresence initial={false}>
        {config.visibleSections.map((sectionId) => {
          const content = renderSection(sectionId);
          if (content === null) return null;
          return (
            <motion.div
              key={sectionId}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {content}
            </motion.div>
          );
        })}
      </AnimatePresence>

      <CustomizeHomeLink />

      <PosterNavSheet
        posterNav={posterNav}
        onClose={() => setPosterNav((prev) => ({ ...prev, open: false }))}
      />

      <NotificationSheet
        isOpen={showNotifications}
        onClose={() => {
          setShowNotifications(false);
          // Erst beim Schließen als gelesen markieren — solange das Sheet offen
          // ist, bleibt sichtbar, welche Einträge neu sind.
          notifs.handleMarkAllNotificationsRead();
        }}
        notifications={notifs.unifiedNotifications}
        onMarkAllRead={notifs.handleMarkAllNotificationsRead}
        onMarkAsRead={notifs.markAsRead}
        onDismissAnnouncement={notifs.dismissAnnouncement}
        onAcceptRequest={notifs.acceptFriendRequest}
        onDeclineRequest={notifs.declineFriendRequest}
        onAcceptRecommendation={notifs.acceptRecommendation}
        onDeclineRecommendation={notifs.declineRecommendation}
        onOpenCaseOpening={setCaseOpeningDrop}
      />

      {petEnabled && (
        <CaseOpeningOverlay dropData={caseOpeningDrop} onClose={() => setCaseOpeningDrop(null)} />
      )}

      <QuickRatingSheet
        isOpen={quickRatingOpen}
        onClose={() => {
          closeQuickRating();
          onRatedCallbackRef.current = null;
        }}
        seriesTitle={quickRatingSeries?.title || ''}
        seasonNumber={quickRatingSeasonNumber}
        genres={quickRatingSeries?.genre?.genres}
        initialGenreRatings={quickRatingSeries?.rating}
        itemId={quickRatingSeries?.id}
        onRate={async (rating, genreRatings) => {
          await saveQuickRating(rating, genreRatings);
          onRatedCallbackRef.current?.();
          onRatedCallbackRef.current = null;
        }}
      />
    </div>
  );
};
