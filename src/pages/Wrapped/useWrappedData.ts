import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type firebase from 'firebase/compat/app';
import { useAuth } from '../../contexts/AuthContext';
import { useWrappedConfig } from '../../hooks/wrapped/useWrappedConfig';
import type { WrappedStats, WrappedSlideConfig } from '../../types/Wrapped';
import { DEFAULT_SLIDE_CONFIG } from '../../types/Wrapped';
import { calculateWrappedStats } from '../../services/wrapped/wrappedCalculator';
import { getTmdbApiKey, tmdbFetch } from '../../services/api/tmdbClient';
import { WatchActivityService } from '../../services/watchActivity/watchActivityService';
import { fetchMangaEvents } from '../../services/discussion/readActivityService';
import { useMangaList } from '../../contexts/MangaListContext';
import { useBooksList } from '../../contexts/BooksListContext';
import { fetchBookEvents } from '../../services/books/bookService';
import { calculateBookWrappedStats } from '../../services/wrapped/books';
import type { CompactBookEvent } from '../../lib/books/bookEvents';
import type { WrappedMangaEvent } from '../../services/wrapped/manga';
import { t } from '../../services/i18n';
import { countsForWrapped, wrappedCutoff } from '../../lib/wrapped/wrappedPeriod';
import { fillMissingProviders, PROVIDER_BACKFILL_YEAR } from '../../lib/wrapped/providerBackfill';
import {
  fetchStaticCatalogMovies,
  fetchStaticCatalogSeries,
} from '../../services/catalog/staticCatalog';

const SLIDE_TRANSITION_MS = 800;

async function fetchPosterForSeries(seriesId: number): Promise<string | undefined> {
  if (!getTmdbApiKey()) return undefined;
  try {
    const data = await tmdbFetch<{ poster_path?: string | null }>(`tv/${seriesId}`);
    return data.poster_path || undefined;
  } catch (error) {
    console.error(`Failed to fetch poster for series ${seriesId}:`, error);
  }
  return undefined;
}

async function fetchPosterForMovie(movieId: number): Promise<string | undefined> {
  if (!getTmdbApiKey()) return undefined;
  try {
    const data = await tmdbFetch<{ poster_path?: string | null }>(`movie/${movieId}`);
    return data.poster_path || undefined;
  } catch (error) {
    console.error(`Failed to fetch poster for movie ${movieId}:`, error);
  }
  return undefined;
}

async function enrichStatsWithPosters(stats: WrappedStats): Promise<WrappedStats> {
  const enrichedSeries = await Promise.all(
    stats.topSeries.map(async (series) => {
      if (!series.poster) {
        const poster = await fetchPosterForSeries(series.id);
        return { ...series, poster };
      }
      return series;
    })
  );

  const enrichedMovies = await Promise.all(
    stats.topMovies.map(async (movie) => {
      if (!movie.poster) {
        const poster = await fetchPosterForMovie(movie.id);
        return { ...movie, poster };
      }
      return movie;
    })
  );

  // Erstes/letztes Mal und die längste Session zeigen ebenfalls ein Poster. Was
  // schon in den Top-Listen steckt, wird wiederverwendet statt neu geladen.
  const known = new Map<string, string>();
  for (const s of enrichedSeries) if (s.poster) known.set(`tv:${s.id}`, s.poster);
  for (const m of enrichedMovies) if (m.poster) known.set(`movie:${m.id}`, m.poster);
  const posterFor = async (kind: 'tv' | 'movie', id: number): Promise<string | undefined> => {
    const key = `${kind}:${id}`;
    const hit = known.get(key);
    if (hit) return hit;
    const poster = kind === 'tv' ? await fetchPosterForSeries(id) : await fetchPosterForMovie(id);
    if (poster) known.set(key, poster);
    return poster;
  };
  const withPoster = async (watch: WrappedStats['firstWatch']) =>
    !watch || watch.poster
      ? watch
      : { ...watch, poster: await posterFor(watch.type === 'movie' ? 'movie' : 'tv', watch.id) };

  const binge = stats.longestBingeSession;

  return {
    ...stats,
    topSeries: enrichedSeries,
    topMovies: enrichedMovies,
    firstWatch: await withPoster(stats.firstWatch),
    lastWatch: await withPoster(stats.lastWatch),
    longestBingeSession:
      binge && !binge.poster ? { ...binge, poster: await posterFor('tv', binge.seriesId) } : binge,
  };
}

/** Folien, die mitten im Wechsel gerade noch zu sehen sind. */
function slidesOnScreen(container: HTMLElement | null): number[] {
  const track = container?.firstElementChild;
  if (!container || !track) return [];
  const frame = container.getBoundingClientRect();
  if (frame.height <= 0) return [];
  const offset = (frame.top - track.getBoundingClientRect().top) / frame.height;
  return [Math.floor(offset), Math.ceil(offset)];
}

export interface UseWrappedDataResult {
  // Config
  year: number;
  wrappedConfig: { enabled: boolean; year: number; loading: boolean };
  user: firebase.User | null | undefined;
  navigate: ReturnType<typeof useNavigate>;

  // Data state
  stats: WrappedStats | null;
  loading: boolean;
  error: string | null;

  // Slide navigation
  currentSlide: number;
  mountedSlides: ReadonlySet<number>;
  enabledSlides: WrappedSlideConfig[];
  nextSlide: () => void;
  prevSlide: () => void;

  // Event handlers
  containerRef: React.RefObject<HTMLDivElement | null>;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleTouchEnd: (e: React.TouchEvent) => void;

  // Share
}

export const useWrappedData = (): UseWrappedDataResult => {
  const { year: yearParam } = useParams<{ year?: string }>();
  const navigate = useNavigate();
  const authContext = useAuth();
  const user = authContext?.user;
  const wrappedConfig = useWrappedConfig();

  const [stats, setStats] = useState<WrappedStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [lingeringSlides, setLingeringSlides] = useState<number[]>([]);
  const lingerTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);

  const year = yearParam ? parseInt(yearParam) : wrappedConfig.year;

  // Aktivierte Slides basierend auf Konfiguration. Memoisiert, sonst wechselt die
  // Referenz bei jedem Render → goToSlide/next/prev bekommen neue Identität → die
  // Keyboard-/Wheel-Listener-Effekte hängen sich bei jedem Render neu ein/aus.
  const hasManga = (stats?.manga?.totalChapters ?? 0) + (stats?.manga?.totalVolumes ?? 0) > 0;
  const { allBookList } = useBooksList();
  const [bookEvents, setBookEvents] = useState<CompactBookEvent[]>([]);
  const [now] = useState(() => Date.now());
  // Auch die Buchliste endet am Stichtag: ein danach beendetes Buch zählt nicht mehr mit.
  const bookStats = useMemo(
    () =>
      calculateBookWrappedStats(
        allBookList.filter(
          (book) => !book.completedAt || countsForWrapped(Date.parse(book.completedAt), year)
        ),
        bookEvents,
        year,
        Math.min(now, wrappedCutoff(year) - 1)
      ),
    [allBookList, bookEvents, year, now]
  );
  const hasBooks = !!bookStats;
  const enabledSlides = useMemo(
    () =>
      DEFAULT_SLIDE_CONFIG.filter(
        (s) =>
          s.enabled && (s.type !== 'top_manga' || hasManga) && (s.type !== 'top_books' || hasBooks)
      ).sort((a, b) => a.order - b.order),
    [hasManga, hasBooks]
  );

  // Manga-Cover kommen aus der eigenen Sammlung (AniList-URLs, kein TMDB-Abruf nötig).
  const { allMangaList } = useMangaList();
  const statsWithMangaPosters = useMemo(() => {
    if (!stats) return stats;
    if (!stats.manga) return { ...stats, books: bookStats };
    const posters = new Map(allMangaList.map((m) => [m.anilistId, m.poster]));
    return {
      ...stats,
      books: bookStats,
      manga: {
        ...stats.manga,
        topManga: stats.manga.topManga.map((m) => ({ ...m, poster: posters.get(m.anilistId) })),
      },
    };
  }, [stats, allMangaList, bookStats]);

  useEffect(() => {
    const loadData = async () => {
      if (!user) {
        setError(t('Bitte melde dich an, um deinen Jahresrückblick zu sehen.'));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const needsProviderBackfill = year === PROVIDER_BACKFILL_YEAR;
        const [allEvents, allBinges, allMangaEvents, allReadEvents, catalogSeries, catalogMovies] =
          await Promise.all([
            WatchActivityService.getEventsForYear(user.uid, year),
            WatchActivityService.getBingeSessionsForYear(user.uid, year),
            fetchMangaEvents(user.uid, year).catch(() => []),
            fetchBookEvents(user.uid, year).catch(() => []),
            needsProviderBackfill ? fetchStaticCatalogSeries().catch(() => null) : null,
            needsProviderBackfill ? fetchStaticCatalogMovies().catch(() => null) : null,
          ]);
        // Stichtag: gezählt wird bis einschließlich 5.12., damit der Rückblick
        // während seiner Laufzeit (6.12. bis 12.12.) immer denselben Stand zeigt.
        const events = fillMissingProviders(
          allEvents.filter((e) => countsForWrapped(Date.parse(e.timestamp), year)),
          year,
          catalogSeries,
          catalogMovies
        );
        const bingeSessions = allBinges.filter((b) =>
          countsForWrapped(Date.parse(b.startedAt), year)
        );
        const mangaEvents = allMangaEvents.filter((e) => countsForWrapped(e.ts * 1000, year));
        const readEvents = allReadEvents.filter((e) => countsForWrapped(e.ts * 1000, year));
        setBookEvents(readEvents);

        if (events.length === 0 && mangaEvents.length === 0 && readEvents.length === 0) {
          setError(t('Keine Daten für {year} gefunden. Schau mehr Serien und Filme!', { year }));
          setLoading(false);
          return;
        }

        let calculatedStats = calculateWrappedStats(
          events,
          bingeSessions,
          year,
          mangaEvents as WrappedMangaEvent[]
        );
        calculatedStats = await enrichStatsWithPosters(calculatedStats);

        setStats(calculatedStats);
        setError(null);
      } catch (err) {
        console.error('Error loading wrapped data:', err);
        setError(t('Fehler beim Laden der Daten.'));
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, year]);

  const goToSlide = useCallback(
    (index: number) => {
      const maxIndex = enabledSlides.length - 1;
      const newIndex = Math.max(0, Math.min(index, maxIndex));
      setLingeringSlides(slidesOnScreen(containerRef.current));
      clearTimeout(lingerTimer.current);
      lingerTimer.current = setTimeout(() => setLingeringSlides([]), SLIDE_TRANSITION_MS + 100);
      setCurrentSlide(newIndex);
    },
    [enabledSlides]
  );

  useEffect(() => () => clearTimeout(lingerTimer.current), []);

  // iOS beendet die Seite, wenn alle Folien samt Kulisse gleichzeitig im DOM liegen.
  const mountedSlides = useMemo(
    () => new Set([currentSlide - 1, currentSlide, currentSlide + 1, ...lingeringSlides]),
    [currentSlide, lingeringSlides]
  );

  const nextSlide = useCallback(() => {
    goToSlide(currentSlide + 1);
  }, [currentSlide, goToSlide]);

  const prevSlide = useCallback(() => {
    goToSlide(currentSlide - 1);
  }, [currentSlide, goToSlide]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        nextSlide();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        prevSlide();
      } else if (e.key === 'Escape') {
        navigate(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextSlide, prevSlide, navigate]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touchEndY = e.changedTouches[0].clientY;
    const diff = touchStartY.current - touchEndY;

    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
  };

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      if (e.deltaY > 0) {
        nextSlide();
      } else if (e.deltaY < 0) {
        prevSlide();
      }
    },
    [nextSlide, prevSlide]
  );

  // `loading` in den Abhängigkeiten: beim ersten Lauf steht noch der Ladebildschirm, der Container fehlt.
  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false });
      return () => container.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel, loading]);

  return {
    year,
    wrappedConfig,
    user,
    navigate,
    stats: statsWithMangaPosters,
    loading,
    error,
    currentSlide,
    mountedSlides,
    enabledSlides,
    nextSlide,
    prevSlide,
    containerRef,
    handleTouchStart,
    handleTouchEnd,
  };
};
