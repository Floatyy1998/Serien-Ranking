import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Add,
  ArrowBack,
  ArrowDownward,
  ArrowUpward,
  CloudDownload,
  DeleteOutlined,
  OpenInNew,
  Undo,
  UploadFile,
} from '@mui/icons-material';
import { ProviderPicker } from '../../../../components/provider/ProviderPicker';
import { genreMenuItems, providerMenuItems } from '../../../../config/menuItems';
import { showToast } from '../../../../lib/interaction/toast';
import {
  countManualEpisodes,
  emptyManualEpisode,
  moveItem,
  validateManualSeries,
} from '../../../../lib/series/manualSeries';
import {
  saveManualSeries,
  uploadManualSeriesImage,
} from '../../../../services/catalog/manualSeries';
import type {
  ManualEpisode,
  ManualImageKind,
  ManualImages,
  ManualSeriesDef,
  ManualSubmission,
} from '../../../../types/ManualSeries';
import { getImageUrl } from '../../../../utils/imageUrl';

type DraftEpisode = ManualEpisode & { key: string };
type Draft = Omit<ManualSeriesDef, 'seasons'> & { seasons: { episodes: DraftEpisode[] }[] };

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const GENRES = genreMenuItems.filter((item) => item.value !== 'All');
const PROVIDERS = providerMenuItems
  .filter((item) => item.value !== 'All')
  .map((item) => item.value);

let keySeq = 0;
const withKey = (episode: ManualEpisode): DraftEpisode => ({ ...episode, key: `e${++keySeq}` });

const toDraft = (def: ManualSeriesDef): Draft => ({
  ...def,
  seasons: def.seasons.map((season) => ({ episodes: season.episodes.map(withKey) })),
});

const fromDraft = (draft: Draft, countries: string): ManualSeriesDef => ({
  title: draft.title.trim(),
  overview: draft.overview.trim(),
  poster: draft.poster.trim(),
  backdrop: draft.backdrop.trim(),
  genres: draft.genres,
  providers: draft.providers,
  production: draft.production,
  originalLanguage: draft.originalLanguage.trim().toLowerCase() || 'de',
  originCountry: countries
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean),
  firstAirDate: draft.firstAirDate,
  seasons: draft.seasons.map((season) => ({
    episodes: season.episodes.map((episode) => ({
      ...(episode.id ? { id: episode.id } : {}),
      name: episode.name.trim(),
      airDate: episode.airDate,
      airTime: episode.airDate ? episode.airTime : '',
      runtime: Math.max(0, Math.round(Number(episode.runtime) || 0)),
    })),
  })),
});

const toggle = (list: string[], value: string): string[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

interface ImageFieldProps {
  kind: ManualImageKind;
  label: string;
  value: string;
  seriesId: number | null;
  pending?: string;
  onDropPending?: () => void;
  onChange: (value: string) => void;
}

function ImageField({
  kind,
  label,
  value,
  seriesId,
  pending,
  onDropPending,
  onChange,
}: ImageFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const preview = getImageUrl(value.trim(), kind === 'poster' ? 'w500' : 'w1280', '');
  const foreign = !!preview && !preview.includes('/manual-media/');

  const store = async (source: File | string) => {
    if (typeof source !== 'string' && source.size > MAX_IMAGE_BYTES) {
      showToast('Bild ist größer als 8 MB', 4000, 'error');
      return;
    }
    setBusy(true);
    try {
      onChange(await uploadManualSeriesImage(seriesId, kind, source));
      showToast('Bild liegt auf dem eigenen Server', 2500);
    } catch (e) {
      showToast(`Bild fehlgeschlagen: ${(e as Error)?.message || 'unbekannt'}`, 5000, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-ms-image">
      <span className="adm-field__label">{label}</span>
      <div className={`adm-ms-image__frame adm-ms-image__frame--${kind}`}>
        {preview || pending ? <img src={preview || pending} alt="" /> : <span>Kein Bild</span>}
      </div>
      {!preview && pending ? (
        <div className="adm-note">
          Vom Einreicher hochgeladen. Wird bei der Freigabe auf den eigenen Server übernommen.
        </div>
      ) : null}
      <input
        className="adm-input"
        placeholder="https://…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${label}: Adresse`}
      />
      <div className="adm-actions">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void store(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="adm-btn"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <UploadFile style={{ fontSize: 16, verticalAlign: -3 }} /> Datei hochladen
        </button>
        {foreign && (
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            disabled={busy}
            title="Kopiert das Bild auf den eigenen Server, damit es nicht verschwindet"
            onClick={() => void store(preview)}
          >
            <CloudDownload style={{ fontSize: 16, verticalAlign: -3 }} /> Auf eigenen Server holen
          </button>
        )}
        {value && (
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            disabled={busy}
            onClick={() => onChange('')}
          >
            Entfernen
          </button>
        )}
        {!value && pending && onDropPending ? (
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onDropPending}>
            Nicht übernehmen
          </button>
        ) : null}
      </div>
    </div>
  );
}

interface ManualSeriesEditorProps {
  id: number | null;
  initial: ManualSeriesDef;
  submission?: ManualSubmission;
  onSaved: (id: number, def: ManualSeriesDef) => void;
  onClose: () => void;
}

export function ManualSeriesEditor({
  id,
  initial,
  submission,
  onSaved,
  onClose,
}: ManualSeriesEditorProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [countries, setCountries] = useState(() => initial.originCountry.join(', '));
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify(fromDraft(toDraft(initial), initial.originCountry.join(', ')))
  );
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [removed, setRemoved] = useState<
    { season: number; index: number; episode: DraftEpisode }[]
  >([]);
  const [askedFor, setAskedFor] = useState<string | null>(null);
  const [pending, setPending] = useState<ManualImages>(() => submission?.images ?? {});
  const dropPending = (kind: ManualImageKind) =>
    setPending((prev) => ({ ...prev, [kind]: undefined }));

  useEffect(() => {
    if (!confirm) return;
    const timer = setTimeout(() => setConfirm(null), 4000);
    return () => clearTimeout(timer);
  }, [confirm]);

  const current = fromDraft(draft, countries);
  const dirty = JSON.stringify(current) !== baseline;
  const savedIds = useMemo(
    () =>
      (JSON.parse(baseline) as ManualSeriesDef).seasons.flatMap((entry) =>
        entry.episodes.flatMap((episode) => (episode.id ? [episode.id] : []))
      ),
    [baseline]
  );
  const keptIds = new Set(
    current.seasons.flatMap((entry) => entry.episodes.map((episode) => episode.id))
  );
  const lostIds = savedIds.filter((savedId) => !keptIds.has(savedId));
  const lostCount = lostIds.length;
  const lostKey = lostIds.join(',');
  const asking = lostCount > 0 && askedFor === lostKey;
  const lostText = `${lostCount} ${lostCount === 1 ? 'Folge' : 'Folgen'}`;
  const season = draft.seasons[Math.min(active, draft.seasons.length - 1)];
  const seasonIndex = Math.min(active, draft.seasons.length - 1);
  const lastSeason = seasonIndex === draft.seasons.length - 1;

  useEffect(() => {
    if (!dirty || window.electronAPI?.isElectron) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const patch = (part: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...part }));
  const patchEpisodes = (change: (episodes: DraftEpisode[]) => DraftEpisode[]) =>
    setDraft((prev) => ({
      ...prev,
      seasons: prev.seasons.map((entry, i) =>
        i === seasonIndex ? { episodes: change(entry.episodes) } : entry
      ),
    }));
  const patchEpisode = (key: string, part: Partial<ManualEpisode>) =>
    patchEpisodes((episodes) =>
      episodes.map((episode) => (episode.key === key ? { ...episode, ...part } : episode))
    );

  const addEpisode = () =>
    patchEpisodes((episodes) => [
      ...episodes,
      withKey(emptyManualEpisode(episodes[episodes.length - 1])),
    ]);

  const removeEpisode = (episode: DraftEpisode, index: number) => {
    setRemoved((prev) => [...prev, { season: seasonIndex, index, episode }]);
    patchEpisodes((episodes) => episodes.filter((entry) => entry.key !== episode.key));
  };

  const undoRemove = () => {
    const last = removed[removed.length - 1];
    if (!last) return;
    setRemoved((prev) => prev.slice(0, -1));
    setDraft((prev) => ({
      ...prev,
      seasons: prev.seasons.map((entry, i) => {
        if (i !== last.season) return entry;
        const episodes = [...entry.episodes];
        episodes.splice(Math.min(last.index, episodes.length), 0, last.episode);
        return { episodes };
      }),
    }));
    setActive(last.season);
  };

  const addSeason = () => {
    setDraft((prev) => ({
      ...prev,
      seasons: [...prev.seasons, { episodes: [withKey(emptyManualEpisode())] }],
    }));
    setActive(draft.seasons.length);
  };

  const removeLastSeason = () => {
    if (confirm !== 'season') {
      setConfirm('season');
      return;
    }
    setConfirm(null);
    setRemoved((prev) => prev.filter((entry) => entry.season < draft.seasons.length - 1));
    setDraft((prev) => ({ ...prev, seasons: prev.seasons.slice(0, -1) }));
    setActive(Math.max(0, draft.seasons.length - 2));
  };

  const close = () => {
    if (dirty && confirm !== 'close') {
      setConfirm('close');
      return;
    }
    onClose();
  };

  const discard = () => {
    if (confirm !== 'discard') {
      setConfirm('discard');
      return;
    }
    const saved = JSON.parse(baseline) as ManualSeriesDef;
    setConfirm(null);
    setAskedFor(null);
    setRemoved([]);
    setDraft(toDraft(saved));
    setCountries(saved.originCountry.join(', '));
    setActive((prev) => Math.min(prev, saved.seasons.length - 1));
  };

  const save = async (confirmed = false) => {
    const problem = validateManualSeries(current);
    if (problem) {
      showToast(problem, 4000, 'error');
      return;
    }
    if (lostCount > 0 && !confirmed) {
      setAskedFor(lostKey);
      return;
    }
    setBusy(true);
    try {
      const saved = await saveManualSeries(
        id,
        current,
        submission && {
          uid: submission.uid,
          id: submission.id,
          useImages: (['poster', 'backdrop'] as const).filter(
            (kind) => pending[kind] && !current[kind]
          ),
        }
      );
      setDraft(toDraft(saved.def));
      setRemoved([]);
      setAskedFor(null);
      setCountries(saved.def.originCountry.join(', '));
      setBaseline(
        JSON.stringify(fromDraft(toDraft(saved.def), saved.def.originCountry.join(', ')))
      );
      showToast(
        submission ? 'Freigegeben, der Einreicher ist benachrichtigt' : 'Gespeichert',
        3000
      );
      onSaved(saved.id, saved.def);
    } catch (e) {
      showToast(`Speichern fehlgeschlagen: ${(e as Error)?.message || 'unbekannt'}`, 5000, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-card">
        <div className="adm-card__head" style={{ marginBottom: 0 }}>
          <div style={{ minWidth: 0 }}>
            <div className="adm-card__title">{draft.title.trim() || 'Neue Serie'}</div>
            <div className="adm-row__meta">
              <span>
                {id ? `ID ${id}` : submission ? `Vorschlag von ${submission.name}` : 'Neu'}
              </span>
              {id ? (
                <span>{initial.origin === 'tmdb' ? 'Von TMDB übernommen' : 'Selbst angelegt'}</span>
              ) : null}
              <span>
                {draft.seasons.length} {draft.seasons.length === 1 ? 'Staffel' : 'Staffeln'}
              </span>
              <span>{countManualEpisodes(draft)} Folgen</span>
            </div>
          </div>
          <div className="adm-actions">
            <button type="button" className="adm-btn adm-btn--ghost" onClick={close}>
              <ArrowBack style={{ fontSize: 16, verticalAlign: -3 }} />{' '}
              {confirm === 'close' ? 'Änderungen verwerfen?' : 'Zur Liste'}
            </button>
            {id ? (
              <a
                className="adm-btn adm-btn--ghost"
                href={`/series/${id}`}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <OpenInNew style={{ fontSize: 16, verticalAlign: -3 }} /> Seite ansehen
              </a>
            ) : null}
          </div>
        </div>
        {submission ? (
          <div className="adm-note" style={{ marginTop: 'var(--space-3)' }}>
            Quelle:{' '}
            <a href={submission.link} target="_blank" rel="noreferrer noopener">
              {submission.link}
            </a>
            {submission.note ? ` · Anmerkung: ${submission.note}` : ''}
            <br />
            Mit „Freigeben“ kommt die Serie in den Katalog und in die Liste des Einreichers, er
            bekommt eine Benachrichtigung. Vorher Bilder, Genres und Folgen prüfen.
          </div>
        ) : null}
      </div>

      <div className="adm-card">
        <div className="adm-card__head">
          <div className="adm-card__title">Stammdaten</div>
        </div>
        <div className="adm-form">
          <label className="adm-field adm-field--wide">
            <span className="adm-field__label">Titel</span>
            <input
              className="adm-input"
              value={draft.title}
              maxLength={200}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span className="adm-field__label">Erstausstrahlung</span>
            <input
              className="adm-input"
              type="date"
              value={draft.firstAirDate}
              onChange={(e) => patch({ firstAirDate: e.target.value })}
            />
          </label>
          <div className="adm-field">
            <span className="adm-field__label">Status</span>
            <div className="adm-chips">
              {(
                [
                  [true, 'Läuft noch'],
                  [false, 'Abgeschlossen'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  className={`adm-chip${draft.production === value ? ' adm-chip--on' : ''}`}
                  aria-pressed={draft.production === value}
                  onClick={() => patch({ production: value })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="adm-field">
            <span className="adm-field__label">Originalsprache (Kürzel)</span>
            <input
              className="adm-input"
              value={draft.originalLanguage}
              maxLength={2}
              placeholder="de"
              onChange={(e) => patch({ originalLanguage: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span className="adm-field__label">Herkunftsland (Kürzel)</span>
            <input
              className="adm-input"
              value={countries}
              placeholder="DE"
              onChange={(e) => setCountries(e.target.value)}
            />
          </label>
          <label className="adm-field adm-field--wide">
            <span className="adm-field__label">Beschreibung</span>
            <textarea
              className="adm-textarea"
              rows={5}
              maxLength={4000}
              value={draft.overview}
              onChange={(e) => patch({ overview: e.target.value })}
            />
          </label>
          <div className="adm-field adm-field--wide">
            <span className="adm-field__label">Genres</span>
            <div className="adm-chips">
              {GENRES.map((genre) => {
                const on = draft.genres.includes(genre.value);
                return (
                  <button
                    key={genre.value}
                    type="button"
                    className={`adm-chip${on ? ' adm-chip--on' : ''}`}
                    aria-pressed={on}
                    onClick={() => patch({ genres: toggle(draft.genres, genre.value) })}
                  >
                    {genre.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="adm-field adm-field--wide">
            <span className="adm-field__label">Anbieter</span>
            <ProviderPicker
              value={draft.providers}
              onChange={(providers) => patch({ providers })}
              quick={PROVIDERS}
              chipClass="adm-chip"
              chipOnClass="adm-chip--on"
              inputClass="adm-input"
              searchLabel="Dienst aus einem anderen Land suchen"
              emptyLabel="Kein Dienst gefunden."
            />
            <div className="adm-note">
              Gilt in allen Ländern. Die Suche kennt jeden Dienst, den TMDB weltweit führt.
            </div>
          </div>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-card__head">
          <div className="adm-card__title">Bilder</div>
        </div>
        <div className="adm-ms-images">
          <ImageField
            kind="poster"
            label="Poster (Hochformat 2:3)"
            value={draft.poster}
            seriesId={id}
            pending={pending.poster}
            onDropPending={() => dropPending('poster')}
            onChange={(poster) => patch({ poster })}
          />
          <ImageField
            kind="backdrop"
            label="Hintergrund (Querformat 16:9)"
            value={draft.backdrop}
            seriesId={id}
            pending={pending.backdrop}
            onDropPending={() => dropPending('backdrop')}
            onChange={(backdrop) => patch({ backdrop })}
          />
        </div>
        <div className="adm-note" style={{ marginTop: 'var(--space-3)' }}>
          JPEG, PNG oder WebP bis 8 MB. Ein neues Bild gilt erst nach dem Speichern.
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-card__head">
          <div className="adm-card__title">Staffeln und Folgen</div>
          <div className="adm-card__meta">
            <strong>{countManualEpisodes(draft)}</strong> Folgen
          </div>
        </div>
        <div className="adm-chips" style={{ marginBottom: 'var(--space-3)' }}>
          {draft.seasons.map((entry, i) => (
            <button
              key={i}
              type="button"
              className={`adm-chip${i === seasonIndex ? ' adm-chip--on' : ''}`}
              aria-pressed={i === seasonIndex}
              onClick={() => setActive(i)}
            >
              Staffel {i + 1}
              <span className="adm-chip__count">{entry.episodes.length}</span>
            </button>
          ))}
          <button type="button" className="adm-chip" onClick={addSeason}>
            <Add style={{ fontSize: 15, verticalAlign: -3 }} /> Staffel
          </button>
        </div>
        <div className="adm-table__wrap">
          <table className="adm-table adm-ms-eps">
            <thead>
              <tr>
                <th>Nr.</th>
                <th>Titel</th>
                <th>Datum</th>
                <th>Uhrzeit</th>
                <th>Minuten</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {season.episodes.map((episode, i) => (
                <tr key={episode.key}>
                  <td>{i + 1}</td>
                  <td>
                    <input
                      className="adm-input adm-ms-eps__title"
                      value={episode.name}
                      maxLength={300}
                      placeholder={`Episode ${i + 1}`}
                      aria-label={`Titel Folge ${i + 1}`}
                      onChange={(e) => patchEpisode(episode.key, { name: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="adm-input adm-ms-eps__date"
                      type="date"
                      value={episode.airDate}
                      aria-label={`Datum Folge ${i + 1}`}
                      onChange={(e) => patchEpisode(episode.key, { airDate: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="adm-input adm-ms-eps__time"
                      type="time"
                      value={episode.airTime}
                      disabled={!episode.airDate}
                      aria-label={`Uhrzeit Folge ${i + 1}`}
                      onChange={(e) => patchEpisode(episode.key, { airTime: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="adm-input adm-ms-eps__min"
                      type="number"
                      min={0}
                      max={1000}
                      value={episode.runtime || ''}
                      aria-label={`Minuten Folge ${i + 1}`}
                      onChange={(e) =>
                        patchEpisode(episode.key, { runtime: Number(e.target.value) || 0 })
                      }
                    />
                  </td>
                  <td>
                    <div className="adm-ms-eps__acts">
                      <button
                        type="button"
                        className="adm-icon-btn"
                        title="Nach oben"
                        disabled={i === 0}
                        onClick={() => patchEpisodes((episodes) => moveItem(episodes, i, i - 1))}
                      >
                        <ArrowUpward style={{ fontSize: 16 }} />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        title="Nach unten"
                        disabled={i === season.episodes.length - 1}
                        onClick={() => patchEpisodes((episodes) => moveItem(episodes, i, i + 1))}
                      >
                        <ArrowDownward style={{ fontSize: 16 }} />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        title="Folge entfernen"
                        aria-label={`Folge ${i + 1} entfernen`}
                        disabled={season.episodes.length === 1}
                        onClick={() => removeEpisode(episode, i)}
                      >
                        <DeleteOutlined style={{ fontSize: 16 }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="adm-actions" style={{ marginTop: 'var(--space-3)' }}>
          <button type="button" className="adm-btn adm-btn--primary" onClick={addEpisode}>
            <Add style={{ fontSize: 16, verticalAlign: -3 }} /> Folge hinzufügen
          </button>
          {removed.length > 0 ? (
            <button type="button" className="adm-btn" onClick={undoRemove}>
              <Undo style={{ fontSize: 16, verticalAlign: -3 }} /> Entfernen rückgängig (
              {removed.length})
            </button>
          ) : null}
          {lastSeason && draft.seasons.length > 1 ? (
            <button
              type="button"
              className={`adm-btn ${confirm === 'season' ? 'adm-btn--danger' : 'adm-btn--ghost'}`}
              onClick={removeLastSeason}
            >
              {confirm === 'season'
                ? `Staffel ${seasonIndex + 1} wirklich entfernen?`
                : `Staffel ${seasonIndex + 1} entfernen`}
            </button>
          ) : null}
        </div>
        <div className="adm-note" style={{ marginTop: 'var(--space-3)' }}>
          Uhrzeit in deutscher Zeit. Ohne Uhrzeit gilt eine Folge ab ihrem Datum als erschienen,
          ohne Datum als noch nicht angekündigt. Die Reihenfolge lässt sich frei ändern, die Haken
          der Nutzer wandern mit. Der Papierkorb nimmt eine Folge aus der Liste; endgültig gelöscht
          ist sie samt den Haken der Nutzer erst, wenn du unten speicherst und das Löschen
          bestätigst. Bis dahin holt „Entfernen rückgängig“ sie zurück. Entfernen lässt sich nur die
          letzte Staffel, weil die Staffelnummern sonst verrutschen.
        </div>
      </div>

      <div
        className={`adm-savebar${
          lostCount > 0 ? ' adm-savebar--danger' : dirty || submission ? ' adm-savebar--open' : ''
        }`}
        role="region"
        aria-label="Speichern"
      >
        {asking ? (
          <>
            <div className="adm-savebar__text">
              <strong>{lostText} endgültig löschen?</strong>
              <span>
                Die Haken der Nutzer für {lostCount === 1 ? 'diese Folge' : 'diese Folgen'} gehen
                verloren und lassen sich nicht zurückholen.
              </span>
            </div>
            <div className="adm-actions">
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                disabled={busy}
                onClick={() => setAskedFor(null)}
              >
                Abbrechen
              </button>
              <button
                type="button"
                className="adm-btn adm-btn--danger"
                disabled={busy}
                onClick={() => void save(true)}
              >
                {busy ? 'Speichert…' : 'Ja, endgültig löschen'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="adm-savebar__text">
              <strong>
                {submission
                  ? 'Vorschlag noch nicht freigegeben'
                  : dirty
                    ? 'Ungespeicherte Änderungen'
                    : 'Alles gespeichert'}
              </strong>
              {lostCount > 0 ? (
                <span>
                  {lostText} {lostCount === 1 ? 'wird' : 'werden'} beim Speichern gelöscht
                </span>
              ) : dirty && !submission ? (
                <span>Erst mit dem Speichern landen sie im Katalog.</span>
              ) : null}
            </div>
            <div className="adm-actions">
              {dirty ? (
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  disabled={busy}
                  onClick={discard}
                >
                  {confirm === 'discard' ? 'Wirklich verwerfen?' : 'Verwerfen'}
                </button>
              ) : null}
              <button
                type="button"
                className={`adm-btn ${lostCount > 0 ? 'adm-btn--danger' : 'adm-btn--primary'}`}
                disabled={busy || (!dirty && !submission)}
                onClick={() => void save()}
              >
                {busy
                  ? 'Speichert…'
                  : submission
                    ? 'Freigeben'
                    : lostCount > 0
                      ? `Speichern und ${lostText} löschen`
                      : 'Speichern'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
