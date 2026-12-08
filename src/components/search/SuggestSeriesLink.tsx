import { AddToQueue, ChevronRight } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { t } from '../../services/i18n';
import './SuggestSeriesLink.css';

interface SuggestSeriesLinkProps {
  query?: string;
}

export function SuggestSeriesLink({ query }: SuggestSeriesLinkProps) {
  const navigate = useNavigate();
  const title = query?.trim();
  return (
    <button
      type="button"
      className="suggest-link"
      onClick={() =>
        navigate(title ? `/suggest-series?title=${encodeURIComponent(title)}` : '/suggest-series')
      }
    >
      <span className="suggest-link__icon">
        <AddToQueue />
      </span>
      <span className="suggest-link__text">
        <span className="suggest-link__question">
          {t('Fehlt eine Webserie, zum Beispiel von YouTube?')}
        </span>
        <span className="suggest-link__action">{t('Webserie vorschlagen')}</span>
      </span>
      <ChevronRight className="suggest-link__arrow" />
    </button>
  );
}
