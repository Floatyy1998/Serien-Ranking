export interface ManualEpisode {
  id?: number;
  name: string;
  airDate: string;
  airTime: string;
  runtime: number;
}

export interface ManualSeason {
  episodes: ManualEpisode[];
}

export interface ManualSeriesDef {
  title: string;
  overview: string;
  poster: string;
  backdrop: string;
  genres: string[];
  providers: string[];
  production: boolean;
  originalLanguage: string;
  originCountry: string[];
  firstAirDate: string;
  origin?: 'tmdb' | 'eigen';
  createdAt?: number;
  updatedAt?: number;
  seasons: ManualSeason[];
}

export type ManualImageKind = 'poster' | 'backdrop';

export type ManualImages = Partial<Record<ManualImageKind, string>>;

export interface ManualSubmissionRef {
  uid: string;
  id: string;
  useImages?: ManualImageKind[];
}

export interface ManualSubmission extends ManualSubmissionRef {
  name: string;
  createdAt: number;
  link: string;
  note: string;
  def: ManualSeriesDef;
  images?: ManualImages;
}

export type SeriesSuggestionStatus = 'pending' | 'approved' | 'rejected';

export interface SeriesSuggestion {
  id: string;
  status: SeriesSuggestionStatus;
  title: string;
  createdAt: number;
  seriesId: number | null;
  reason: string;
}
