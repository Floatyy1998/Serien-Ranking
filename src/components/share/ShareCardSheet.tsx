/**
 * ShareCardSheet - Bottom-Sheet mit Karten-Vorschau + „Teilen"-Button.
 *
 * Zeigt die 1080×1920-ShareCard per transform: scale() verkleinert an und
 * exportiert beim Teilen den unskalierten Karten-Knoten als PNG.
 *
 * Das Bild entsteht schon beim Öffnen, die Knöpfe geben es nur noch weiter.
 *
 * CORS-Fallback: schlägt der Export fehl (z. B. TMDB-Poster/Avatare nicht
 * einbettbar), wird die Karte einmal OHNE externe Bilder neu gerendert und
 * der Export wiederholt; erst danach gibt es einen Fehler-Toast.
 */

import { ContentCopyRounded, DownloadRounded, IosShare } from '@mui/icons-material';
import { LoadingSpinner } from '../ui/feedback/LoadingSpinner';
import { motion } from 'framer-motion';
import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { hapticError, hapticTap } from '../../lib/interaction/haptics';
import { tapScale } from '../../lib/motion';
import {
  canCopyImage,
  canDownloadImage,
  copyImage,
  downloadImage,
  exportNodeAsImage,
  shareOrDownload,
} from '../../services/share/shareCard';
import { showToast } from '../../lib/interaction/toast';
import { BottomSheet } from '../ui';
import { SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from './ShareCardFrame';
import { t } from '../../services/i18n';
import './ShareCardSheet.css';

/** Vorschau-Maßstab: 1080×1920 → 216×384, passt auch auf kleine Phones. */
const PREVIEW_SCALE = 0.2;

const PREPARE_DELAY_MS = 350;

interface ShareCardSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** Überschrift im Sheet (z. B. „Stats teilen"). */
  sheetTitle: string;
  /** Dateiname des exportierten PNGs. */
  filename: string;
  /** Begleittext, den Messenger als Bildunterschrift übernehmen können. */
  shareText: string;
  /** Rendert die Karte; bei showImages=false ohne externe Bilder (CORS-Fallback). */
  renderCard: (showImages: boolean) => React.ReactNode;
}

export const ShareCardSheet: React.FC<ShareCardSheetProps> = ({
  isOpen,
  onClose,
  sheetTitle,
  filename,
  shareText,
  renderCard,
}) => {
  const { currentTheme } = useTheme();
  const cardRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showImages, setShowImages] = useState(true);
  const preparing = !image && !failed;

  // iOS lässt Teilen und Kopieren nur direkt im Tipp zu: das Bild muss vorher fertig sein.
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setImage(null);
    setFailed(false);
    setShowImages(true);
    const exportCard = async (): Promise<Blob> => {
      if (!cardRef.current) throw new Error('Karte nicht gerendert');
      return exportNodeAsImage(cardRef.current, filename);
    };
    const timer = setTimeout(async () => {
      try {
        let blob: Blob;
        try {
          blob = await exportCard();
        } catch {
          if (cancelled) return;
          // Externe Bilder (Poster/Avatare) könnten der Grund sein:
          // Karte ohne Bilder neu rendern und einmal erneut versuchen.
          setShowImages(false);
          await new Promise((resolve) => setTimeout(resolve, 120));
          blob = await exportCard();
        }
        if (!cancelled) setImage(blob);
      } catch {
        if (cancelled) return;
        setFailed(true);
        hapticError();
        showToast(t('Bild konnte nicht erstellt werden'), 2500, 'error');
      }
    }, PREPARE_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, attempt, filename]);

  const act = (action: (blob: Blob) => Promise<void> | void, errorText: string) => {
    if (busy) return;
    if (!image) {
      if (failed) setAttempt((n) => n + 1);
      return;
    }
    hapticTap();
    setBusy(true);
    (async () => {
      try {
        await action(image);
      } catch {
        hapticError();
        showToast(errorText, 2500, 'error');
      } finally {
        setBusy(false);
      }
    })();
  };

  const handleShare = () =>
    act((blob) => shareOrDownload(blob, filename, shareText), t('Teilen nicht möglich'));

  const handleCopy = () =>
    act(async (blob) => {
      if (!(await copyImage(blob))) throw new Error('Kopieren fehlgeschlagen');
      showToast(t('Bild kopiert'), 2500, 'success');
    }, t('Kopieren fehlgeschlagen'));

  const handleSave = () =>
    act((blob) => downloadImage(blob, filename), t('Bild konnte nicht erstellt werden'));

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} ariaLabel={sheetTitle} maxWidth="480px">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-4)',
          padding: '0 var(--space-5) var(--space-2)',
          overflowY: 'auto',
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            fontFamily: 'var(--font-display)',
            color: currentTheme.text.secondary,
          }}
        >
          {sheetTitle}
        </h2>

        {/* Vorschau: Karte in Originalgröße, per scale verkleinert */}
        <div
          style={{
            width: SHARE_CARD_WIDTH * PREVIEW_SCALE,
            height: SHARE_CARD_HEIGHT * PREVIEW_SCALE,
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            border: '1px solid var(--glass-border-medium)',
            boxShadow: 'var(--shadow-lg, 0 12px 40px rgba(0, 0, 0, 0.4))',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: SHARE_CARD_WIDTH,
              height: SHARE_CARD_HEIGHT,
              transform: `scale(${PREVIEW_SCALE})`,
              transformOrigin: 'top left',
            }}
          >
            {/* Dieser unskalierte Knoten wird exportiert. Er braucht feste Maße:
                ohne sie erbt er die Breite der verkleinerten Vorschau, und das
                exportierte Bild zeigt nur einen schmalen Streifen der Karte. */}
            <div ref={cardRef} style={{ width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT }}>
              {renderCard(showImages)}
            </div>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={tapScale}
          onClick={handleShare}
          disabled={preparing || busy}
          aria-label={t('Karte als Bild teilen')}
          aria-busy={preparing}
          style={{
            width: '100%',
            minHeight: 52,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--space-2)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            background: preparing
              ? `linear-gradient(135deg, ${currentTheme.primary}99, ${currentTheme.accent}99)`
              : `linear-gradient(135deg, ${currentTheme.primary}, ${currentTheme.accent})`,
            color: currentTheme.background.default,
            fontSize: 16,
            fontWeight: 700,
            fontFamily: 'var(--font-display)',
            letterSpacing: '-0.01em',
            cursor: preparing ? 'wait' : 'pointer',
            boxShadow: `0 8px 24px ${currentTheme.primary}35`,
          }}
        >
          {preparing ? (
            <>
              <LoadingSpinner
                inline
                size={20}
                borderWidth={2}
                color={currentTheme.background.default}
              />
              <span>{t('Bild wird erstellt…')}</span>
            </>
          ) : (
            <>
              <IosShare style={{ fontSize: 20 }} />
              <span>{t('Teilen')}</span>
            </>
          )}
        </motion.button>

        <div style={{ display: 'flex', gap: 'var(--space-2)', width: '100%' }}>
          {canCopyImage() && (
            <button
              type="button"
              className="share-card-secondary"
              onClick={handleCopy}
              disabled={preparing || busy}
            >
              <ContentCopyRounded style={{ fontSize: 18 }} />
              <span>{t('Bild kopieren')}</span>
            </button>
          )}
          {canDownloadImage() && (
            <button
              type="button"
              className="share-card-secondary"
              onClick={handleSave}
              disabled={preparing || busy}
            >
              <DownloadRounded style={{ fontSize: 18 }} />
              <span>{t('Bild speichern')}</span>
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
