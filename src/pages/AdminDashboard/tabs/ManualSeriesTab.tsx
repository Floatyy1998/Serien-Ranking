import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Add, ContentCopy, LiveTv } from '@mui/icons-material';
import { showToast } from '../../../lib/interaction/toast';
import {
  countManualEpisodes,
  emptyManualSeries,
  findAdoptCandidates,
} from '../../../lib/series/manualSeries';
import {
  adoptManualSeries,
  deleteManualSeries,
  fetchManualSeries,
  rejectManualSubmission,
  releaseManualSeries,
} from '../../../services/catalog/manualSeries';
import { fetchStaticCatalogSeries } from '../../../services/catalog/staticCatalog';
import type { CatalogSeries } from '../../../types/CatalogTypes';
import type { ManualSeriesDef, ManualSubmission } from '../../../types/ManualSeries';
import { copyTextToClipboard } from '../../../utils/clipboard';
import { getImageUrl } from '../../../utils/imageUrl';
import { ManualSeriesEditor } from './parts/ManualSeriesEditor';

const TONE_ADOPTED = '#f2a648';
const TONE_OWN = '#5cc8a8';
const TONE_PENDING = '#ff5c7a';

const formatDate = (ts?: number): string => (ts ? new Date(ts).toLocaleDateString('de-DE') : '—');
const errorText = (e: unknown): string => (e as Error)?.message || 'unbekannt';

interface Editing {
  id: number | null;
  def: ManualSeriesDef;
  submission?: ManualSubmission;
}

export function ManualSeriesTab() {
  const [series, setSeries] = useState<Record<string, ManualSeriesDef> | null>(null);
  const [submissions, setSubmissions] = useState<ManualSubmission[]>([]);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Record<string, CatalogSeries> | null>(null);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await fetchManualSeries();
      setSeries(data.series);
      setSubmissions(data.submissions);
    } catch (e) {
      setLoadError(errorText(e));
    }
  }, []);

  useEffect(() => {
    void load();
    fetchStaticCatalogSeries()
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, [load]);

  useEffect(() => {
    if (!confirm) return;
    const timer = setTimeout(() => setConfirm(null), 4000);
    return () => clearTimeout(timer);
  }, [confirm]);

  const rows = useMemo(
    () =>
      Object.entries(series || {})
        .map(([id, def]) => ({ id: Number(id), def }))
        .sort((a, b) => a.def.title.localeCompare(b.def.title)),
    [series]
  );

  const candidates = useMemo(
    () => findAdoptCandidates(catalog, query).filter((hit) => !series?.[hit.id]),
    [catalog, query, series]
  );

  const confirmed = (key: string): boolean => {
    if (confirm === key) {
      setConfirm(null);
      return true;
    }
    setConfirm(key);
    return false;
  };

  const adopt = async (id: number) => {
    if (!confirmed(`adopt:${id}`)) return;
    setBusy(true);
    try {
      const saved = await adoptManualSeries(id);
      setSeries((prev) => ({ ...(prev || {}), [saved.id]: saved.def }));
      setQuery('');
      setEditing(saved);
      showToast('Übernommen, TMDB fasst die Serie nicht mehr an', 3500);
    } catch (e) {
      showToast(`Übernahme fehlgeschlagen: ${errorText(e)}`, 5000, 'error');
    } finally {
      setBusy(false);
    }
  };

  const drop = async (id: number, mode: 'release' | 'delete') => {
    if (!confirmed(`${mode}:${id}`)) return;
    setBusy(true);
    try {
      await (mode === 'release' ? releaseManualSeries(id) : deleteManualSeries(id));
      setSeries((prev) => {
        const next = { ...(prev || {}) };
        delete next[id];
        return next;
      });
      showToast(mode === 'release' ? 'Wieder bei TMDB' : 'Gelöscht', 2500);
    } catch (e) {
      showToast(`Fehlgeschlagen: ${errorText(e)}`, 5000, 'error');
    } finally {
      setBusy(false);
    }
  };

  const reject = async (submission: ManualSubmission) => {
    setBusy(true);
    try {
      await rejectManualSubmission(submission, reason.trim());
      setSubmissions((prev) => prev.filter((entry) => entry.id !== submission.id));
      setRejecting(null);
      setReason('');
      showToast('Abgelehnt, der Einreicher ist benachrichtigt', 3000);
    } catch (e) {
      showToast(`Ablehnen fehlgeschlagen: ${errorText(e)}`, 5000, 'error');
    } finally {
      setBusy(false);
    }
  };

  const copyUid = async (uid: string) => {
    const ok = await copyTextToClipboard(uid);
    showToast(ok ? 'UID kopiert' : 'Kopieren fehlgeschlagen', 2000, ok ? undefined : 'error');
  };

  if (editing) {
    return (
      <ManualSeriesEditor
        key={editing.submission?.id ?? editing.id ?? 'neu'}
        id={editing.id}
        initial={editing.def}
        submission={editing.submission}
        onSaved={(id, def) => {
          const done = editing.submission;
          if (done) setSubmissions((prev) => prev.filter((entry) => entry.id !== done.id));
          setSeries((prev) => ({ ...(prev || {}), [id]: def }));
          setEditing({ id, def });
        }}
        onClose={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="adm-stack">
      <div className="adm-card">
        <div className="adm-card__head">
          <div className="adm-card__title">
            <LiveTv style={{ fontSize: 18 }} /> Eigene Serien
          </div>
          <div className="adm-card__meta">
            <button
              type="button"
              className="adm-btn adm-btn--primary"
              onClick={() => setEditing({ id: null, def: emptyManualSeries() })}
            >
              <Add style={{ fontSize: 16, verticalAlign: -3 }} /> Neue Serie
            </button>
          </div>
        </div>
        <div className="adm-note">
          Serien, die TMDB nicht führt oder wieder gelöscht hat (etwa YouTube-Formate). Sie stehen
          ganz normal im Katalog, in der Suche und im Kalender, aber kein Cron gleicht sie mehr mit
          TMDB oder TVMaze ab. Titel, Bilder, Anbieter und Folgen pflegst du hier, jede Änderung ist
          nach dem Speichern für alle sichtbar. Nutzer können Serien vorschlagen, in den Katalog
          kommt ein Vorschlag erst mit deiner Freigabe.
        </div>
      </div>

      {submissions.length > 0 ? (
        <div className="adm-card">
          <div className="adm-card__head">
            <div className="adm-card__title">Vorschläge von Nutzern</div>
            <div className="adm-card__meta">
              <strong>{submissions.length}</strong> offen
            </div>
          </div>
          <div className="adm-stack">
            {submissions.map((submission) => (
              <div
                key={submission.id}
                className="adm-row"
                style={{ '--adm-tone': TONE_PENDING } as CSSProperties}
              >
                <div className="adm-row__head" style={{ cursor: 'default' }}>
                  <div className="adm-row__bar" />
                  <div style={{ minWidth: 0, gridColumn: 'span 2' }}>
                    <div className="adm-row__title">{submission.def.title}</div>
                    <div className="adm-row__meta">
                      <span>
                        {submission.name}{' '}
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title={`UID kopieren (${submission.uid})`}
                          onClick={() => void copyUid(submission.uid)}
                          style={{
                            display: 'inline-flex',
                            verticalAlign: 'middle',
                            minWidth: 0,
                            minHeight: 0,
                            width: 22,
                            height: 22,
                          }}
                        >
                          <ContentCopy style={{ fontSize: 13 }} />
                        </button>
                      </span>
                      <span>{formatDate(submission.createdAt)}</span>
                      <span>
                        {submission.def.seasons.length}{' '}
                        {submission.def.seasons.length === 1 ? 'Staffel' : 'Staffeln'}
                      </span>
                      <span>{countManualEpisodes(submission.def)} Folgen</span>
                    </div>
                    <div className="adm-note" style={{ marginTop: 6, overflowWrap: 'anywhere' }}>
                      <a href={submission.link} target="_blank" rel="noreferrer noopener">
                        {submission.link}
                      </a>
                      {submission.note ? ` · ${submission.note}` : ''}
                    </div>
                  </div>
                  <div className="adm-row__acts adm-actions">
                    <button
                      type="button"
                      className="adm-btn adm-btn--primary"
                      disabled={busy}
                      onClick={() => setEditing({ id: null, def: submission.def, submission })}
                    >
                      Prüfen
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--ghost"
                      disabled={busy}
                      onClick={() => {
                        setReason('');
                        setRejecting(rejecting === submission.id ? null : submission.id);
                      }}
                    >
                      Ablehnen
                    </button>
                  </div>
                </div>
                {rejecting === submission.id ? (
                  <div className="adm-row__body">
                    <div className="adm-actions" style={{ paddingTop: 'var(--space-3)' }}>
                      <input
                        className="adm-input"
                        style={{ flex: 1, minWidth: 220 }}
                        placeholder="Begründung für den Einreicher (optional)"
                        maxLength={300}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        aria-label="Begründung"
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn--danger"
                        disabled={busy}
                        onClick={() => void reject(submission)}
                      >
                        Ablehnung senden
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="adm-card">
        <div className="adm-card__head">
          <div className="adm-card__title">Serie aus dem Katalog übernehmen</div>
        </div>
        <div className="adm-card__hint">
          Für Serien, die schon im Katalog stehen: Folgen, Haken und Bewertungen aller Nutzer
          bleiben erhalten, die Bilder werden auf den eigenen Server kopiert.
        </div>
        <input
          className="adm-input"
          placeholder="Katalog-ID oder Titel…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Katalog-ID oder Titel"
        />
        {query.trim() && candidates.length === 0 ? (
          <div className="adm-note" style={{ marginTop: 'var(--space-3)' }}>
            {catalog ? 'Kein passender Katalogeintrag.' : 'Katalog wird geladen…'}
          </div>
        ) : null}
        {candidates.length > 0 ? (
          <div className="adm-stack" style={{ marginTop: 'var(--space-3)' }}>
            {candidates.map((hit) => (
              <div key={hit.id} className="adm-row">
                <div className="adm-row__head" style={{ cursor: 'default' }}>
                  <div className="adm-row__bar" />
                  <img
                    className="adm-ms-thumb"
                    src={getImageUrl(hit.poster, 'w154', '') || undefined}
                    alt=""
                  />
                  <div style={{ minWidth: 0 }}>
                    <div className="adm-row__title">{hit.title}</div>
                    <div className="adm-row__meta">
                      <span>ID {hit.id}</span>
                      <span>
                        {hit.seasonCount} {hit.seasonCount === 1 ? 'Staffel' : 'Staffeln'}
                      </span>
                      <span>{hit.episodeCount} Folgen</span>
                    </div>
                  </div>
                  <div className="adm-row__acts">
                    <button
                      type="button"
                      className={`adm-btn ${
                        confirm === `adopt:${hit.id}` ? 'adm-btn--danger' : 'adm-btn--primary'
                      }`}
                      disabled={busy}
                      onClick={() => void adopt(hit.id)}
                    >
                      {confirm === `adopt:${hit.id}` ? 'Wirklich übernehmen?' : 'Übernehmen'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {loadError ? (
        <div className="adm-empty">
          <div className="adm-empty__t">Liste nicht geladen</div>
          <div className="adm-empty__s">{loadError}</div>
          <button
            type="button"
            className="adm-btn"
            style={{ marginTop: 'var(--space-3)' }}
            onClick={() => void load()}
          >
            Erneut versuchen
          </button>
        </div>
      ) : series === null ? (
        <div className="adm-empty">
          <div className="adm-empty__t">Lädt…</div>
        </div>
      ) : rows.length === 0 ? (
        <div className="adm-empty">
          <div className="adm-empty__t">Noch keine eigene Serie</div>
          <div className="adm-empty__s">
            Übernimm eine Serie aus dem Katalog oder lege eine neue an.
          </div>
        </div>
      ) : (
        rows.map(({ id, def }) => {
          const adopted = def.origin === 'tmdb';
          return (
            <div
              key={id}
              className="adm-row"
              style={{ '--adm-tone': adopted ? TONE_ADOPTED : TONE_OWN } as CSSProperties}
            >
              <div className="adm-row__head" style={{ cursor: 'default' }}>
                <div className="adm-row__bar" />
                <img
                  className="adm-ms-thumb"
                  src={getImageUrl(def.poster, 'w154', '') || undefined}
                  alt=""
                />
                <div style={{ minWidth: 0 }}>
                  <div className="adm-row__title">{def.title}</div>
                  <div className="adm-row__meta">
                    <span>{adopted ? 'Von TMDB übernommen' : 'Selbst angelegt'}</span>
                    <span>ID {id}</span>
                    <span>
                      {def.seasons.length} {def.seasons.length === 1 ? 'Staffel' : 'Staffeln'}
                    </span>
                    <span>{countManualEpisodes(def)} Folgen</span>
                    <span>Geändert {formatDate(def.updatedAt)}</span>
                  </div>
                </div>
                <div className="adm-row__acts adm-actions">
                  <button
                    type="button"
                    className="adm-btn adm-btn--primary"
                    disabled={busy}
                    onClick={() => setEditing({ id, def })}
                  >
                    Bearbeiten
                  </button>
                  {adopted ? (
                    <button
                      type="button"
                      className={`adm-btn ${
                        confirm === `release:${id}` ? 'adm-btn--danger' : 'adm-btn--ghost'
                      }`}
                      disabled={busy}
                      title="Der Cron gleicht die Serie wieder mit TMDB ab. Nur sinnvoll, wenn TMDB sie wieder führt."
                      onClick={() => void drop(id, 'release')}
                    >
                      {confirm === `release:${id}` ? 'Wirklich zurückgeben?' : 'Zurück an TMDB'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={`adm-btn ${
                      confirm === `delete:${id}` ? 'adm-btn--danger' : 'adm-btn--ghost'
                    }`}
                    disabled={busy}
                    title="Nimmt die Serie aus dem Katalog, etwa nach einer Löschanfrage. Bei Nutzern, die sie in der Liste haben, bleibt ein leerer Eintrag."
                    onClick={() => void drop(id, 'delete')}
                  >
                    {confirm === `delete:${id}` ? 'Wirklich löschen?' : 'Löschen'}
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
