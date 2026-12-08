/**
 * Business-Logik der SearchPage: Suchzustand, TMDB-Suche,
 * Session-Persistenz und Listen-Aktionen.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useDeviceType } from '../../hooks/platform/useDeviceType';
import { useMovieList } from '../../contexts/MovieListContext';
import { useSeriesList } from '../../contexts/SeriesListContext';
import {
  useQuickRatingSheet,
  type QuickRatingSheetState,
} from '../../hooks/rating/useQuickRatingSheet';
import { preloadImage } from '../../lib/image/preloadImage';
import { withManualHits } from '../../lib/series/manualSeries';
import { rankSearchResults } from '../../lib/text/searchRelevance';
import { backendFetch } from '../../services/api/backendApi';
import { t } from '../../services/i18n';
import { markMovieWatched } from '../../services/rating/quickRating';
import { tmdbFetch } from '../../services/api/tmdbClient';
import { searchManualSeries } from '../../services/catalog/manualSeries';
import { logMovieAdded, logSeriesAdded } from '../../features/badges/minimalActivityLogger';
import { isMovieWatched, overallRatingValue } from '../../lib/rating/rating';
import { filterItemsByActiveProviders } from '../Discover/watchProviderFilter';
import type { Movie as MovieType } from '../../types/Movie';
import { getImageUrl } from '../../utils/imageUrl';
import type { Series } from '../../types/Series';

export interface SearchResult {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  poster_path?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  popularity?: number;
  media_type?: string;
  type: 'series' | 'movie';
  inList: boolean;
  /** Eigene Gesamtbewertung (0 = unbewertet), live aus der eigenen Liste. */
  userRating?: number;
  /** Nur Filme: schon als gesehen markiert oder bewertet. */
  watched?: boolean;
}

export type SearchTypeFilter = 'all' | 'series' | 'movies' | 'people';

type AddOutcome = 'added' | 'exists' | 'failed';

const pendingKeyOf = (item: SearchResult) => `${item.type}-${item.id}`;
const titleOf = (item: SearchResult) => item.title || item.name || '';

const withKey = (prev: Set<string>, key: string) => {
  const next = new Set(prev);
  next.add(key);
  return next;
};

const withoutKey = (prev: Set<string>, key: string) => {
  if (!prev.has(key)) return prev;
  const next = new Set(prev);
  next.delete(key);
  return next;
};

/** Schlanke TMDB-Search-Response (nur `results` wird gelesen). */
interface TmdbSearchResponse {
  results?: SearchResult[];
}

export interface UseSearchPageResult {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchType: SearchTypeFilter;
  setSearchType: (type: SearchTypeFilter) => void;
  searchResults: SearchResult[];
  loading: boolean;
  error: string | null;
  retrySearch: () => void;
  recentSearches: string[];
  popularSearches: string[];
  isDesktop: boolean;
  snackbar: { open: boolean; message: string };
  dialog: {
    open: boolean;
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
  };
  setDialog: React.Dispatch<
    React.SetStateAction<{
      open: boolean;
      message: string;
      type: 'success' | 'error' | 'info' | 'warning';
    }>
  >;
  handleItemClick: (item: SearchResult) => void;
  addToList: (item: SearchResult) => Promise<void>;
  pendingAddIds: Set<string>;
  /** Film: hinzufügen (falls nötig), als gesehen markieren, dann Schnellbewertung anbieten. */
  markWatched: (item: SearchResult) => Promise<void>;
  pendingWatchedIds: Set<string>;
  quickRating: QuickRatingSheetState;
  openQuickRating: (item: SearchResult) => void;
  closeQuickRating: () => void;
  saveQuickRating: (rating: number) => Promise<void>;
  removeRecentSearch: (term: string) => void;
  /** F7: "Läuft auf meinen Abos"-Filter. */
  onlyMyProviders: boolean;
  setOnlyMyProviders: (value: boolean) => void;
}

// Stabile Default-Referenz (Inline `new Set()` pro Render destabilisiert Callbacks).
const EMPTY_ACTIVE_PROVIDERS = new Set<string>();

/**
 * @param activeProviders Set der aktiven Abo-Provider-Namen (aus
 *   `useActiveSubscriptions`). Leer = kein Provider-Filter möglich (No-Op).
 */
export const useSearchPage = (
  activeProviders: Set<string> = EMPTY_ACTIVE_PROVIDERS
): UseSearchPageResult => {
  const navigate = useNavigate();
  const [urlParams, setUrlParams] = useSearchParams();
  const { user } = useAuth() || {};
  const { allSeriesList: seriesList, refetchAfterAdd } = useSeriesList();
  const { movieList } = useMovieList();

  const isReturning = window.history.state?.usr?.returning === true;

  const [searchQuery, setSearchQueryState] = useState(() => {
    return urlParams.get('q') || '';
  });

  const setSearchQuery = useCallback(
    (query: string) => {
      setSearchQueryState(query);
      setUrlParams(
        (prev) => {
          if (query) {
            prev.set('q', query);
          } else {
            prev.delete('q');
          }
          return prev;
        },
        { replace: true }
      );
    },
    [setUrlParams]
  );

  const [searchType, setSearchTypeState] = useState<SearchTypeFilter>(() => {
    return (urlParams.get('type') as SearchTypeFilter) || 'all';
  });

  const setSearchType = useCallback(
    (type: SearchTypeFilter) => {
      setSearchTypeState(type);
      setUrlParams(
        (prev) => {
          if (type && type !== 'all') {
            prev.set('type', type);
          } else {
            prev.delete('type');
          }
          return prev;
        },
        { replace: true }
      );
    },
    [setUrlParams]
  );

  const [searchResults, setSearchResults] = useState<SearchResult[]>(() => {
    if (isReturning) {
      const saved = sessionStorage.getItem('searchResults');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onlyMyProviders, setOnlyMyProviders] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const recent = localStorage.getItem('recentSearches');
      return recent ? (JSON.parse(recent) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [dialog, setDialog] = useState<{
    open: boolean;
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
  }>({ open: false, message: '', type: 'info' });
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });
  // IDs der Items, die gerade hinzugefuegt werden — fuer Spinner-Anzeige.
  // Key: `${type}-${id}` damit Serie und Film mit gleicher TMDB-ID kollisionsfrei sind.
  const [pendingAddIds, setPendingAddIds] = useState<Set<string>>(new Set());
  const [pendingWatchedIds, setPendingWatchedIds] = useState<Set<string>>(new Set());
  // Optimistisch: hinzugefügt / gesehen, bis Katalog und Listen nachgezogen haben.
  const [addedKeys, setAddedKeys] = useState<Set<string>>(new Set());
  const [watchedKeys, setWatchedKeys] = useState<Set<string>>(new Set());
  const { isDesktop } = useDeviceType();
  const [popularSearches] = useState([
    'Breaking Bad',
    'The Last of Us',
    'Succession',
    'Oppenheimer',
    'Barbie',
    'Wednesday',
  ]);

  // Cache results in sessionStorage for back-navigation
  useEffect(() => {
    sessionStorage.setItem('searchResults', JSON.stringify(searchResults));
  }, [searchResults]);

  // Scroll position restoration
  useEffect(() => {
    if (isReturning) {
      const savedScroll = sessionStorage.getItem('search-scroll');
      if (savedScroll) {
        const pos = parseInt(savedScroll, 10);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const container = document.querySelector('.mobile-content') as HTMLElement;
            if (container) container.scrollTo({ top: pos });
          });
        });
      }
    }
  }, [isReturning]);

  const saveToRecent = useCallback((query: string) => {
    setRecentSearches((prev) => {
      const updated = [query, ...prev.filter((s) => s !== query)].slice(0, 5);
      localStorage.setItem('recentSearches', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Eigene Titel nach ID. Memoisiert, damit der enrichedResults-Memo unten
  // stabile Item-Refs liefern kann.
  const ownedById = useMemo(
    () => ({
      series: new Map(seriesList.map((s: Series) => [s.id, s] as const)),
      movies: new Map(movieList.map((m: MovieType) => [m.id, m] as const)),
    }),
    [seriesList, movieList]
  );

  const showSnackbar = useCallback((message: string) => {
    setSnackbar({ open: true, message });
    setTimeout(() => {
      setSnackbar({ open: false, message: '' });
    }, 3000);
  }, []);

  const showError = useCallback((message: string) => {
    setDialog({ open: true, message, type: 'error' });
  }, []);

  const {
    quickRating,
    openQuickRating: openSheet,
    closeQuickRating,
    saveQuickRating,
  } = useQuickRatingSheet({ onSaved: showSnackbar, onError: showError });

  const searchTMDB = useCallback(
    async (query: string) => {
      if (!query || query.length < 2) {
        setSearchResults([]);
        return;
      }

      setLoading(true);
      setError(null);
      saveToRecent(query);

      const hasNonLatin = (text: string) => /[^ -ɏḀ-ỿ]/.test(text);

      try {
        const results: SearchResult[] = [];
        const wantSeries = searchType === 'all' || searchType === 'series';
        const wantMovies = searchType === 'all' || searchType === 'movies';

        // Erst DE laden; EN nur nachladen, wenn ein DE-Titel nicht-lateinisch ist
        // (EN dient rein als Titel-Fallback — spart die Hälfte der TMDB-Calls).
        const [seriesDE, movieDE, manualHits] = await Promise.all([
          wantSeries
            ? tmdbFetch<TmdbSearchResponse>('search/tv', { query })
            : Promise.resolve(null),
          wantMovies
            ? tmdbFetch<TmdbSearchResponse>('search/movie', { query })
            : Promise.resolve(null),
          wantSeries ? searchManualSeries(query) : Promise.resolve([]),
        ]);

        const needsEnSeries = (seriesDE?.results || []).some((i) =>
          hasNonLatin(i.name || i.title || '')
        );
        const needsEnMovies = (movieDE?.results || []).some((i) =>
          hasNonLatin(i.title || i.name || '')
        );
        const [seriesEN, movieEN] = await Promise.all([
          needsEnSeries
            ? tmdbFetch<TmdbSearchResponse>('search/tv', { query, language: 'en-US' })
            : Promise.resolve(null),
          needsEnMovies
            ? tmdbFetch<TmdbSearchResponse>('search/movie', { query, language: 'en-US' })
            : Promise.resolve(null),
        ]);

        const enSeriesMap = new Map<number, string>();
        if (seriesEN?.results) {
          for (const item of seriesEN.results) {
            enSeriesMap.set(item.id, item.name || item.title || '');
          }
        }

        const enMovieMap = new Map<number, string>();
        if (movieEN?.results) {
          for (const item of movieEN.results) {
            enMovieMap.set(item.id, item.title || item.name || '');
          }
        }

        if (seriesDE?.results) {
          results.push(
            ...seriesDE.results.map((item: SearchResult) => {
              const deName = item.name || item.title || '';
              const enName = enSeriesMap.get(item.id);
              const name = hasNonLatin(deName) && enName ? enName : deName;
              return {
                ...item,
                name,
                title: name,
                type: 'series' as const,
                // inList wird live aus den Contexts abgeleitet (s. enrichedResults)
                inList: false,
              };
            })
          );
        }

        if (movieDE?.results) {
          results.push(
            ...movieDE.results.map((item: SearchResult) => {
              const deTitle = item.title || item.name || '';
              const enTitle = enMovieMap.get(item.id);
              const title = hasNonLatin(deTitle) && enTitle ? enTitle : deTitle;
              return {
                ...item,
                title,
                name: title,
                type: 'movie' as const,
                inList: false,
              };
            })
          );
        }

        const ranked = withManualHits(
          rankSearchResults(results, query),
          manualHits.map((hit): SearchResult => ({ ...hit, type: 'series', inList: false }))
        );

        // F7: optional auf die aktiven Abos einschränken (client-seitig, weil
        // TMDBs `/search` keinen `with_watch_providers`-Filter kennt).
        const filtered =
          onlyMyProviders && activeProviders.size > 0
            ? await filterItemsByActiveProviders(ranked, activeProviders)
            : ranked;
        setSearchResults(filtered);
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
        // Page-Level-Fehler statt irreführendem „Keine Ergebnisse"
        setError(t('Suche fehlgeschlagen.'));
      } finally {
        setLoading(false);
      }
    },
    [searchType, saveToRecent, onlyMyProviders, activeProviders]
  );

  // inList/userRating/watched live ableiten — nur betroffene Items kriegen
  // einen neuen Ref, damit memo'd SearchResultCards nicht unnoetig re-rendern.
  const enrichedResults = useMemo(() => {
    return searchResults.map((r) => {
      const key = pendingKeyOf(r);
      const owned = r.type === 'series' ? ownedById.series.get(r.id) : ownedById.movies.get(r.id);
      const inList = owned !== undefined || addedKeys.has(key);
      const userRating = owned ? overallRatingValue(owned) : 0;
      const watched =
        r.type === 'movie'
          ? watchedKeys.has(key) || (owned !== undefined && isMovieWatched(owned as MovieType))
          : undefined;
      if (inList === r.inList && userRating === (r.userRating ?? 0) && watched === r.watched) {
        return r;
      }
      return { ...r, inList, userRating, watched };
    });
  }, [searchResults, ownedById, addedKeys, watchedKeys]);

  // Debounced search with skip-on-return logic. Ref statt State, damit das
  // einmalige "Skip" beim Re-Mount keine zusaetzliche Re-Render-Welle
  // ausloest (set-state-in-effect-Pattern war hier ueberfluessig).
  const skipInitialSearchRef = useRef(isReturning && searchResults.length > 0);

  useEffect(() => {
    if (skipInitialSearchRef.current) {
      skipInitialSearchRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      searchTMDB(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery, searchTMDB]);

  const handleItemClick = useCallback(
    (item: SearchResult) => {
      window.history.replaceState({ ...window.history.state, usr: { returning: true } }, '');

      const container = document.querySelector('.mobile-content') as HTMLElement;
      if (container && container.scrollTop > 0) {
        sessionStorage.setItem('search-scroll', String(container.scrollTop));
      }

      // Warm the larger poster in parallel with the lazy Detail-route chunk.
      if (item.poster_path) {
        preloadImage(getImageUrl(item.poster_path, 'w500', ''));
      }

      if (item.type === 'series') {
        navigate(`/series/${item.id}`);
      } else {
        navigate(`/movie/${item.id}`);
      }
    },
    [navigate]
  );

  const requestAdd = useCallback(
    async (item: SearchResult, uid: string): Promise<AddOutcome> => {
      const response = await backendFetch(item.type === 'series' ? '/add' : '/addMovie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: import.meta.env.VITE_USER,
          id: item.id,
          uuid: uid,
        }),
      });

      if (!response.ok) {
        const data =
          typeof response.json === 'function' ? await response.json().catch(() => null) : null;
        const message = typeof data?.error === 'string' ? data.error : '';
        return message.includes('bereits vorhanden') ? 'exists' : 'failed';
      }

      setAddedKeys((prev) => withKey(prev, pendingKeyOf(item)));
      const posterPath = item.poster_path;
      if (item.type === 'series') {
        void refetchAfterAdd(item.id);
        await logSeriesAdded(
          uid,
          item.name || item.title || 'Unbekannte Serie',
          item.id,
          posterPath
        );
      } else {
        await logMovieAdded(uid, item.title || 'Unbekannter Film', item.id, posterPath);
      }
      return 'added';
    },
    [refetchAfterAdd]
  );

  const addToList = useCallback(
    async (item: SearchResult) => {
      if (!user) {
        setDialog({
          open: true,
          message: t('Bitte einloggen um Inhalte hinzuzufügen!'),
          type: 'warning',
        });
        return;
      }

      const pendingKey = pendingKeyOf(item);
      setPendingAddIds((prev) => withKey(prev, pendingKey));

      try {
        // Nicht aus searchResults filtern — inList kommt live aus den Contexts
        // (enrichedResults); der Add-Button wird zum Bewerten-Button, sobald
        // Firebase die neue Liste pusht.
        if ((await requestAdd(item, user.uid)) === 'added') {
          showSnackbar(t('"{title}" wurde erfolgreich hinzugefügt!', { title: titleOf(item) }));
        }
      } catch (error) {
        console.error('Error adding item:', error);
        setDialog({ open: true, message: t('Fehler beim Hinzufügen des Inhalts.'), type: 'error' });
      } finally {
        setPendingAddIds((prev) => withoutKey(prev, pendingKey));
      }
    },
    [user, requestAdd, showSnackbar]
  );

  const markWatched = useCallback(
    async (item: SearchResult) => {
      if (item.type !== 'movie') return;
      if (!user) {
        setDialog({
          open: true,
          message: t('Bitte einloggen um Inhalte hinzuzufügen!'),
          type: 'warning',
        });
        return;
      }

      const pendingKey = pendingKeyOf(item);
      setPendingWatchedIds((prev) => withKey(prev, pendingKey));

      try {
        if (!item.inList && (await requestAdd(item, user.uid)) === 'failed') {
          throw new Error('add failed');
        }
        await markMovieWatched(user.uid, item.id);
        setWatchedKeys((prev) => withKey(prev, pendingKey));
        openSheet({ id: item.id, type: item.type, title: titleOf(item) }, true);
      } catch (error) {
        console.error('Error marking movie as watched:', error);
        setDialog({
          open: true,
          message: t('Der Gesehen-Status konnte nicht gespeichert werden.'),
          type: 'error',
        });
      } finally {
        setPendingWatchedIds((prev) => withoutKey(prev, pendingKey));
      }
    },
    [user, requestAdd, openSheet]
  );

  const openQuickRating = useCallback(
    (item: SearchResult) => {
      openSheet({
        id: item.id,
        type: item.type,
        title: titleOf(item),
        userRating: item.userRating,
      });
    },
    [openSheet]
  );

  const removeRecentSearch = useCallback(
    (term: string) => {
      const updated = recentSearches.filter((s) => s !== term);
      setRecentSearches(updated);
      localStorage.setItem('recentSearches', JSON.stringify(updated));
    },
    [recentSearches]
  );

  return {
    searchQuery,
    setSearchQuery,
    searchType,
    setSearchType,
    searchResults: enrichedResults,
    loading,
    error,
    retrySearch: () => searchTMDB(searchQuery),
    recentSearches,
    popularSearches,
    isDesktop,
    snackbar,
    dialog,
    setDialog,
    handleItemClick,
    addToList,
    pendingAddIds,
    markWatched,
    pendingWatchedIds,
    quickRating,
    openQuickRating,
    closeQuickRating,
    saveQuickRating,
    removeRecentSearch,
    onlyMyProviders,
    setOnlyMyProviders,
  };
};
