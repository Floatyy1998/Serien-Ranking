import { ManualSeriesEditor } from '../AdminDashboard/tabs/parts/ManualSeriesEditor';
import { SuggestSeriesPage } from '../SuggestSeries';
import { SuggestSeriesLink } from '../../components/search/SuggestSeriesLink';
import type { ManualSeriesDef, ManualSubmission } from '../../types/ManualSeries';
import '../AdminDashboard/adminKit.css';
import '../AdminDashboard/AdminDashboardPage.css';

const DEF: ManualSeriesDef = {
  title: 'Adrian vs. Falk - Flieg mich Baby',
  overview:
    'Adrian und Falk buchen sich gegenseitig Flüge an unbekannte Orte. Wer ankommt, muss ohne Geld wieder nach Hause finden.',
  poster: '',
  backdrop: '',
  genres: ['Reality', 'Action & Adventure'],
  providers: ['YouTube'],
  production: true,
  originalLanguage: 'de',
  originCountry: ['DE'],
  firstAirDate: '2026-11-22',
  origin: 'tmdb',
  seasons: [
    {
      episodes: [
        {
          id: 8194528,
          name: 'Wir buchen uns gegenseitig Flüge. Dann müssen wir ohne Geld zurück',
          airDate: '2026-11-22',
          airTime: '17:00',
          runtime: 50,
        },
        {
          id: 8194552,
          name: 'Rausschmiss zum schlechtesten Zeitpunkt',
          airDate: '2026-11-25',
          airTime: '17:00',
          runtime: 41,
        },
        { name: '', airDate: '', airTime: '17:00', runtime: 0 },
      ],
    },
  ],
};

const SUBMISSION: ManualSubmission = {
  uid: 'demoUid0000000000',
  id: '-Nvorschlag001',
  name: 'Lena',
  createdAt: Date.now() - 3 * 3_600_000,
  link: 'https://www.youtube.com/playlist?list=PL0000000000',
  note: 'Läuft jeden Sonntag um 17 Uhr.',
  def: { ...DEF, origin: 'eigen', genres: [] },
};

const noop = () => {};

export const ManualSeriesEditorPreview = ({ review = false }: { review?: boolean }) => (
  <div className="admin-content" style={{ paddingTop: 20 }}>
    <ManualSeriesEditor
      id={review ? null : 344136}
      initial={review ? SUBMISSION.def : DEF}
      submission={review ? SUBMISSION : undefined}
      onSaved={noop}
      onClose={noop}
    />
  </div>
);

export const SuggestSeriesPreview = () => <SuggestSeriesPage />;

export const SuggestSeriesLinkPreview = () => (
  <div style={{ padding: 20 }}>
    <SuggestSeriesLink query="Adrian vs. Falk" />
  </div>
);
