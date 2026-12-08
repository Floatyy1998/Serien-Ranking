import { Add, AddPhotoAlternate, DeleteOutlined, Wallpaper } from '@mui/icons-material';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DetailStage } from '../../components/detail/kit/DetailKit';
import { ProviderPicker } from '../../components/provider/ProviderPicker';
import { PageHeader, PageLayout } from '../../components/ui';
import { useTheme } from '../../contexts/ThemeContext';
import {
  prepareSuggestionImage,
  SUGGESTION_IMAGE_ACCEPT,
  suggestionImageProblem,
} from '../../lib/image/suggestionImage';
import { showToast } from '../../lib/interaction/toast';
import {
  emptyManualSeries,
  isYouTubeLink,
  normalizeSuggestionLink,
  validateSuggestion,
  type SuggestionProblem,
} from '../../lib/series/manualSeries';
import { ManualSeriesError } from '../../services/catalog/manualSeries';
import {
  fetchMySuggestions,
  submitSuggestion,
  type MySuggestions,
} from '../../services/catalog/seriesSuggestions';
import { dateLocale, t } from '../../services/i18n';
import type {
  ManualImageKind,
  ManualImages,
  ManualSeriesDef,
  SeriesSuggestionStatus,
} from '../../types/ManualSeries';
import './SuggestSeriesPage.css';

interface DraftEpisode {
  key: number;
  name: string;
  airDate: string;
  airTime: string;
  runtime: string;
}

const QUICK_PROVIDERS = ['YouTube'];

let keySeq = 0;
const newEpisode = (previous?: DraftEpisode): DraftEpisode => ({
  key: ++keySeq,
  name: '',
  airDate: '',
  airTime: previous?.airTime ?? '',
  runtime: '',
});

const problemText = (problem: SuggestionProblem): string =>
  problem === 'title'
    ? t('Bitte gib einen Titel an.')
    : problem === 'link'
      ? t('Bitte gib einen gültigen Link an.')
      : t('Jede Staffel braucht mindestens eine Folge.');

const statusText = (status: SeriesSuggestionStatus): string =>
  status === 'approved'
    ? t('Freigegeben')
    : status === 'rejected'
      ? t('Abgelehnt')
      : t('Wartet auf Prüfung');

export function SuggestSeriesPage() {
  const { currentTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [title, setTitle] = useState(() => searchParams.get('title') || '');
  const [link, setLink] = useState('');
  const [overview, setOverview] = useState('');
  const [note, setNote] = useState('');
  const [production, setProduction] = useState(true);
  const [pickedProviders, setPickedProviders] = useState<string[] | null>(null);
  const [seasons, setSeasons] = useState<DraftEpisode[][]>(() => [[newEpisode()]]);
  const [active, setActive] = useState(0);
  const [images, setImages] = useState<ManualImages>({});
  const [imageBusy, setImageBusy] = useState<ManualImageKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<MySuggestions | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickKind = useRef<ManualImageKind>('poster');
  const titleRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const field = titleRef.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  }, [title]);

  const loadMine = useCallback(async () => {
    try {
      setMine(await fetchMySuggestions());
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);

  const linkedToYouTube = isYouTubeLink(normalizeSuggestionLink(link) || '');
  const providers = pickedProviders ?? (linkedToYouTube ? ['YouTube'] : []);
  const seasonIndex = Math.min(active, seasons.length - 1);
  const episodes = seasons[seasonIndex];
  const episodeCount = seasons.reduce((sum, list) => sum + list.length, 0);
  const openCount = mine?.submissions.filter((entry) => entry.status === 'pending').length ?? 0;
  const maxOpen = mine?.maxOpen ?? 3;
  const limitText = t(
    'Du hast schon {n} offene Vorschläge. Sobald einer geprüft ist, kannst du den nächsten senden.',
    { n: maxOpen }
  );

  const changeEpisodes = (change: (list: DraftEpisode[]) => DraftEpisode[]) =>
    setSeasons((prev) => prev.map((list, i) => (i === seasonIndex ? change(list) : list)));
  const patchEpisode = (key: number, part: Partial<DraftEpisode>) =>
    changeEpisodes((list) =>
      list.map((episode) => (episode.key === key ? { ...episode, ...part } : episode))
    );

  const pickImage = (kind: ManualImageKind) => {
    pickKind.current = kind;
    fileRef.current?.click();
  };

  const takeImage = async (file: File) => {
    const kind = pickKind.current;
    setImageBusy(kind);
    try {
      const dataUrl = await prepareSuggestionImage(file, kind);
      setImages((prev) => ({ ...prev, [kind]: dataUrl }));
    } catch (e) {
      const problem = suggestionImageProblem(e);
      showToast(
        problem === 'type'
          ? t('Nur JPEG, PNG oder WebP.')
          : problem === 'size'
            ? t('Das Bild ist zu groß.')
            : t('Das Bild konnte nicht gelesen werden.'),
        4000,
        'error'
      );
    } finally {
      setImageBusy(null);
    }
  };

  const dropImage = (kind: ManualImageKind) =>
    setImages((prev) => {
      const next = { ...prev };
      delete next[kind];
      return next;
    });

  const submit = async () => {
    const normalized = normalizeSuggestionLink(link);
    const def: ManualSeriesDef = {
      ...emptyManualSeries(),
      title: title.trim(),
      overview: overview.trim(),
      production,
      providers,
      seasons: seasons.map((list) => ({
        episodes: list.map((episode) => ({
          name: episode.name.trim(),
          airDate: episode.airDate,
          airTime: episode.airDate ? episode.airTime : '',
          runtime: Math.max(0, Math.round(Number(episode.runtime) || 0)),
        })),
      })),
    };
    const problem = validateSuggestion(def, link);
    if (problem || !normalized) {
      showToast(problemText(problem ?? 'link'), 4000, 'error');
      return;
    }
    setBusy(true);
    try {
      await submitSuggestion(def, normalized, note.trim(), images);
      showToast(t('Vorschlag gesendet'), 3000);
      setTitle('');
      setLink('');
      setOverview('');
      setNote('');
      setProduction(true);
      setPickedProviders(null);
      setSeasons([[newEpisode()]]);
      setActive(0);
      setImages({});
      void loadMine();
    } catch (e) {
      const code = e instanceof ManualSeriesError ? e.code : undefined;
      showToast(
        code === 'too_many_open'
          ? limitText
          : code === 'too_large'
            ? t('Zu viele Folgen für einen Vorschlag.')
            : code === 'bad_link'
              ? problemText('link')
              : code === 'bad_image'
                ? t('Nur JPEG, PNG oder WebP.')
                : code === 'image_too_large'
                  ? t('Das Bild ist zu groß.')
                  : t('Senden fehlgeschlagen. Versuch es später noch einmal.'),
        5000,
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const mineList = loadFailed ? (
    <p className="sgs__hint">{t('Vorschläge konnten nicht geladen werden.')}</p>
  ) : mine && mine.submissions.length > 0 ? (
    <section className="sgs__mine">
      <h2 className="dk-section__title">{t('Meine Vorschläge')}</h2>
      <div className="sgs__mine-grid">
        {mine.submissions.map((entry) => (
          <div key={entry.id} className="sgs__mine-row">
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="sgs__mine-name">{entry.title}</div>
              <div className="sgs__mine-meta">
                <span className={`sgs__status sgs__status--${entry.status}`}>
                  {statusText(entry.status)}
                </span>
                {' · '}
                {new Date(entry.createdAt).toLocaleDateString(dateLocale())}
                {entry.status === 'rejected' && entry.reason ? (
                  <>
                    <br />
                    {t('Grund: {reason}', { reason: entry.reason })}
                  </>
                ) : null}
              </div>
            </div>
            {entry.status === 'approved' && entry.seriesId ? (
              <button
                type="button"
                className="sgs__btn"
                onClick={() => navigate(`/series/${entry.seriesId}`)}
              >
                {t('Zur Serie')}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  ) : null;

  const notice = (
    <div className="sgs__notice" role="note">
      <strong>{t('Nur Webserien')}</strong>
      <p>
        {t(
          'Hierher gehören nur Serien, die im Internet erscheinen, zum Beispiel auf YouTube. Serien aus dem Fernsehen oder von Streaming-Diensten wie Netflix findest du über die Suche, als Vorschlag werden sie abgelehnt.'
        )}
      </p>
    </div>
  );

  if (openCount >= maxOpen) {
    return (
      <PageLayout>
        <PageHeader
          title={t('Webserie vorschlagen')}
          gradientFrom={currentTheme.primary}
          subtitle={t('Nur für Webserien, zum Beispiel von YouTube.')}
          sticky
        />
        <div className="dk sgs">
          <div className="sgs__body">
            {notice}
            <div className="sgs__panel">
              <p className="sgs__limit">{limitText}</p>
            </div>
            {mineList}
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <div className={`dk sgs${images.poster || images.backdrop ? '' : ' sgs--blank'}`}>
      <input
        ref={fileRef}
        type="file"
        accept={SUGGESTION_IMAGE_ACCEPT}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void takeImage(file);
          e.target.value = '';
        }}
      />
      <DetailStage
        art={images.backdrop}
        wash={images.poster}
        poster={
          <div className="sgs__poster">
            {images.poster ? (
              <img src={images.poster} alt="" />
            ) : (
              <button
                type="button"
                className="sgs__poster-empty"
                disabled={imageBusy !== null}
                onClick={() => pickImage('poster')}
              >
                <AddPhotoAlternate style={{ fontSize: 34 }} />
                <span>{imageBusy === 'poster' ? t('Wird geladen…') : t('Poster hinzufügen')}</span>
                <small>{t('Hochformat, freiwillig')}</small>
              </button>
            )}
            {images.poster ? (
              <div className="sgs__poster-acts">
                <button
                  type="button"
                  className="sgs__btn sgs__btn--small"
                  disabled={imageBusy !== null}
                  onClick={() => pickImage('poster')}
                >
                  {t('Poster ändern')}
                </button>
                <button
                  type="button"
                  className="sgs__btn sgs__btn--small"
                  onClick={() => dropImage('poster')}
                >
                  {t('Poster entfernen')}
                </button>
              </div>
            ) : null}
          </div>
        }
        below={
          <>
            <label className="sgs__field sgs__field--link">
              <span className="sgs__label">{t('Link zur Webserie')}</span>
              <input
                className="glass-input"
                type="url"
                inputMode="url"
                value={link}
                maxLength={490}
                placeholder="https://www.youtube.com/playlist?list=…"
                onChange={(e) => setLink(e.target.value)}
              />
              <span className="sgs__hint">
                {t('Playlist oder Kanal, zum Beispiel auf YouTube')}
              </span>
            </label>
            <div className="sgs__field">
              <span className="sgs__label">{t('Status')}</span>
              <div className="sgs__chips">
                {(
                  [
                    [true, t('Läuft noch')],
                    [false, t('Abgeschlossen')],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={String(value)}
                    type="button"
                    className={`sgs__chip${production === value ? ' sgs__chip--on' : ''}`}
                    aria-pressed={production === value}
                    onClick={() => setProduction(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="sgs__field sgs__field--providers">
              <span className="sgs__label">{t('Wo läuft sie?')}</span>
              <ProviderPicker
                value={providers}
                onChange={setPickedProviders}
                quick={QUICK_PROVIDERS}
                chipClass="sgs__chip"
                chipOnClass="sgs__chip--on"
                inputClass="glass-input"
                searchLabel={t('Anderen Dienst suchen')}
                emptyLabel={t('Kein Dienst gefunden.')}
              />
            </div>
            {images.backdrop ? (
              <div className="sgs__actions">
                <button
                  type="button"
                  className="sgs__btn"
                  disabled={imageBusy !== null}
                  onClick={() => pickImage('backdrop')}
                >
                  <Wallpaper style={{ fontSize: 18 }} />
                  {imageBusy === 'backdrop' ? t('Wird geladen…') : t('Hintergrundbild ändern')}
                </button>
                <button type="button" className="sgs__btn" onClick={() => dropImage('backdrop')}>
                  {t('Hintergrundbild entfernen')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="sgs__backdrop-empty"
                disabled={imageBusy !== null}
                onClick={() => pickImage('backdrop')}
              >
                <Wallpaper style={{ fontSize: 30 }} />
                <span>
                  {imageBusy === 'backdrop' ? t('Wird geladen…') : t('Hintergrundbild hinzufügen')}
                </span>
                <small>{t('Querformat, freiwillig')}</small>
              </button>
            )}
          </>
        }
      >
        <h1 className="sgs__kicker">{t('Webserie vorschlagen')}</h1>
        <textarea
          ref={titleRef}
          className="sgs__title"
          rows={1}
          value={title}
          maxLength={200}
          placeholder={t('Titel der Webserie')}
          aria-label={t('Titel')}
          onChange={(e) => setTitle(e.target.value.replace(/\s*\n\s*/g, ' '))}
        />
        <p className="dk-subtitle">{t('Nur für Webserien, zum Beispiel von YouTube.')}</p>
      </DetailStage>

      <div className="sgs__body">
        {notice}
        <div className="sgs__cols">
          <section className="sgs__panel">
            <h2 className="dk-section__title">{t('Beschreibung')}</h2>
            <textarea
              className="glass-input sgs__overview"
              rows={8}
              maxLength={4000}
              value={overview}
              aria-label={t('Beschreibung')}
              placeholder={t('Worum geht es in der Webserie?')}
              onChange={(e) => setOverview(e.target.value)}
            />
            <label className="sgs__field">
              <span className="sgs__label">{t('Anmerkung')}</span>
              <input
                className="glass-input"
                value={note}
                maxLength={500}
                placeholder={t('Hinweise für die Prüfung (freiwillig)')}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </section>

          <section className="sgs__panel">
            <h2 className="dk-section__title">
              {t('Episodenliste')}
              <span className="dk-section__hint">
                {episodeCount === 1 ? t('1 Folge') : t('{n} Folgen', { n: episodeCount })}
              </span>
            </h2>
            <div className="sgs__tabs">
              {seasons.map((list, i) => (
                <button
                  key={i}
                  type="button"
                  className={`dk-tab${i === seasonIndex ? ' dk-tab--active' : ''}`}
                  aria-pressed={i === seasonIndex}
                  onClick={() => setActive(i)}
                >
                  {t('Staffel {n}', { n: i + 1 })} · {list.length}
                </button>
              ))}
              <button
                type="button"
                className="dk-tab sgs__tab-add"
                onClick={() => {
                  setSeasons((prev) => [...prev, [newEpisode()]]);
                  setActive(seasons.length);
                }}
              >
                <Add style={{ fontSize: 18 }} /> {t('Staffel hinzufügen')}
              </button>
            </div>

            <div className="sgs__episodes">
              <div className="sgs__episode sgs__episode--head" aria-hidden="true">
                <span>{t('Nr.')}</span>
                <span>{t('Titel der Folge')}</span>
                <span>{t('Erscheinungsdatum')}</span>
                <span>{t('Uhrzeit')}</span>
                <span>{t('Minuten')}</span>
                <span />
              </div>
              {episodes.map((episode, i) => (
                <div key={episode.key} className="sgs__episode">
                  <span className="sgs__episode-nr">{i + 1}</span>
                  <input
                    className="glass-input sgs__episode-name"
                    value={episode.name}
                    maxLength={300}
                    placeholder={t('Titel der Folge')}
                    aria-label={`${t('Titel der Folge')} ${i + 1}`}
                    onChange={(e) => patchEpisode(episode.key, { name: e.target.value })}
                  />
                  <input
                    className="glass-input sgs__episode-date"
                    type="date"
                    value={episode.airDate}
                    aria-label={`${t('Erscheinungsdatum')} ${i + 1}`}
                    onChange={(e) => patchEpisode(episode.key, { airDate: e.target.value })}
                  />
                  <input
                    className="glass-input sgs__episode-time"
                    type="time"
                    value={episode.airTime}
                    aria-label={`${t('Uhrzeit')} ${i + 1}`}
                    onChange={(e) => patchEpisode(episode.key, { airTime: e.target.value })}
                  />
                  <input
                    className="glass-input sgs__episode-min"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={1000}
                    value={episode.runtime}
                    placeholder={t('Minuten')}
                    aria-label={`${t('Länge in Minuten')} ${i + 1}`}
                    onChange={(e) => patchEpisode(episode.key, { runtime: e.target.value })}
                  />
                  <button
                    type="button"
                    className="sgs__icon"
                    aria-label={t('Folge entfernen')}
                    title={t('Folge entfernen')}
                    disabled={episodes.length === 1}
                    onClick={() =>
                      changeEpisodes((list) => list.filter((entry) => entry.key !== episode.key))
                    }
                  >
                    <DeleteOutlined style={{ fontSize: 20 }} />
                  </button>
                </div>
              ))}
            </div>
            <div className="sgs__actions">
              <button
                type="button"
                className="sgs__btn"
                onClick={() =>
                  changeEpisodes((list) => [...list, newEpisode(list[list.length - 1])])
                }
              >
                <Add style={{ fontSize: 18 }} /> {t('Folge hinzufügen')}
              </button>
              {seasons.length > 1 && seasonIndex === seasons.length - 1 ? (
                <button
                  type="button"
                  className="sgs__btn"
                  onClick={() => {
                    setSeasons((prev) => prev.slice(0, -1));
                    setActive(Math.max(0, seasons.length - 2));
                  }}
                >
                  {t('Staffel {n} entfernen', { n: seasonIndex + 1 })}
                </button>
              ) : null}
            </div>
            <p className="sgs__hint">
              {t(
                'Datum, Uhrzeit und Länge sind freiwillig. Die Uhrzeit gilt in deutscher Zeit. Fehlt das Datum, gilt die Folge als noch nicht angekündigt.'
              )}
            </p>
          </section>
        </div>
        {mineList}
      </div>

      <div className="sgs__sendbar">
        <p className="sgs__hint">
          {t(
            'Jeder Vorschlag wird geprüft. Nach der Freigabe steht die Serie im Katalog und in deiner Liste, du bekommst eine Benachrichtigung.'
          )}
        </p>
        <button
          type="button"
          className="sgs__btn sgs__btn--primary"
          disabled={busy || imageBusy !== null}
          onClick={() => void submit()}
        >
          {busy ? t('Wird gesendet…') : t('Vorschlag senden')}
        </button>
      </div>
    </div>
  );
}
