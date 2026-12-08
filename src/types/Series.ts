export interface Series {
  begründung: string;
  beschreibung?: string;
  episodeCount: number;
  episodeRuntime: number;
  episodeRuntimeUnknown?: boolean;
  genre: {
    genres: string[];
  };
  id: number;
  imdb: {
    imdb_id: string;
  };
  addedAt?: string | number;
  origin_country: string[];
  original_language: string;
  original_name: string;
  popularity: number;
  vote_average: number;
  vote_count: number;
  poster: {
    poster: string;
  };
  production?: {
    production: boolean;
  };
  provider?: {
    provider: {
      id: number;
      logo: string;
      name: string;
    }[];
  };
  rating: {
    [key: string]: number;
  };
  seasonCount: number;
  seasons: {
    seasonNumber: number;
    season_number?: number; // TMDB format alternative
    episodes: {
      air_date: string;
      id: number;
      name: string;
      watched: boolean;
      watchCount?: number;
      firstWatchedAt?: string;
      lastWatchedAt?: string;
      /** Eigene Folgenbewertung 1–10 (aus dem kompakten r-Feld). */
      userRating?: number;
      runtime?: number;
      episode_number?: number; // TMDB format
      /** Absolute Folgennummer ueber die ganze Serie — ueberlebt auch eine
       *  Umgruppierung der Staffeln und wird in die Watch-Daten geschrieben. */
      absoluteNumber?: number;
      season_number?: number; // Vom seriesAdapter gesetzt (äußerer Season-Key als Quelle)
      airDate?: string; // Alternative date format
      firstAired?: string; // Another alternative date format
      airstamp?: string; // ISO 8601 UTC timestamp from TVMaze
    }[];
  }[];
  title: string;
  watchtime: number;
  wo: {
    wo: string;
  };
  watchlist?: boolean;
  hidden?: boolean;
  /** Physisch im Regal (DVD, Blu-ray) seit. */
  ownedAt?: string;
  rewatch?: {
    active: boolean;
    round: number;
    startedAt?: string;
    lastWatchedAt?: string;
    /**
     * Episoden-IDs die in der aktuellen Rewatch-Runde schon abgehakt wurden.
     * Entkoppelt die Rewatch-Liste vom watchCount: sobald ein Ep hier drin ist,
     * verschwindet es aus der Liste, egal ob watchCount schon das Round-Target
     * erreicht hat.
     */
    rewatchedEps?: Record<string, true>;
  };
  release_date: string;
  media_type?: string;
  // Note: userRating is stored in rating[userId], not as separate field

  // Additional optional fields from TMDB API or other sources
  overview?: string;
  backdrop?: string;
  name?: string; // Alternative to title
  genres?: { id: number; name: string }[]; // TMDB genre format
  tmdb_id?: number;
  watch_providers?: Record<string, unknown>; // Provider data from TMDB
  first_air_date?: string;
  status?: string;
  manual?: boolean;
  cast?: { id: number; name: string; character?: string; profile_path?: string }[]; // Cast data from TMDB
}
