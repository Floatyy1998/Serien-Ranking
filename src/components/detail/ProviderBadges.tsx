import { Tooltip } from '@mui/material';
import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { getOptimalTextColor } from '../../theme/colorUtils';
import {
  getProviderTitleUrl,
  handleProviderLinkClick,
  providerNeedsClipboardCopy,
} from '../../lib/provider/providerLinks';
import { getProviderLogoUrl } from '../../lib/provider/providerMerge';
import { resellerChannelBrand } from '../../lib/provider/providerName';
import { t } from '../../services/i18n';
import { pickProviderRegion, providerTiers, watchRegion } from '../../services/settings/region';

interface Provider {
  provider_id?: number;
  provider_name?: string;
  logo_path?: string;
  logo?: string;
  id?: number;
  name?: string;
}

interface ProviderRegionEntry {
  flatrate?: Provider[];
  ads?: Provider[];
}

interface ProviderBadgesProps {
  providers?:
    | Provider[]
    | ({
        results?: Record<string, ProviderRegionEntry | undefined>;
        flatrate?: Provider[];
      } & Record<string, unknown>)
    | null;
  size?: 'small' | 'medium' | 'large';
  maxDisplay?: number;
  showNames?: boolean;
  /** Titel für Deep Link Suche (Serie/Film Name) */
  searchTitle?: string;
  /** TMDB ID für direktere Links (falls verfügbar) */
  tmdbId?: number;
  /** Media Type für spezifischere Links */
  mediaType?: 'tv' | 'movie';
  /** Selbst gepflegte Serien: der Anbieter ist von Hand gesetzt und gilt überall. */
  allowAll?: boolean;
}

export const ProviderBadges: React.FC<ProviderBadgesProps> = ({
  providers,
  size = 'small',
  maxDisplay = 3,
  showNames = false,
  searchTitle,
  tmdbId, // Für Direkt-Links zur Titelseite (siehe getProviderTitleUrl)
  mediaType, // 'tv' | 'movie' — medientyp-spezifische Direkt-Links
  allowAll = false,
}) => {
  const { currentTheme } = useTheme();
  if (!providers || (Array.isArray(providers) && providers.length === 0)) return null;

  // Allowed German streaming providers from config
  const allowedProviders = [
    'Amazon Prime Video',
    'Animation Digital Network',
    'Apple TV Plus',
    'Crunchyroll',
    'Disney Plus',
    'HBO Max',
    'Joyn Plus',
    'MagentaTV',
    'Netflix',
    'Paramount Plus',
    'RTL+',
    'WOW',
    'YouTube',
    'YouTube Premium',
  ];

  // Handle different provider data structures
  let providerList: Provider[] = [];

  // Deduplizierung: Behandle Netflix-Varianten als eines
  const normalizeProviderName = (name: string) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('netflix')) return 'Netflix';
    if (lowerName.includes('disney')) return 'Disney Plus';
    if (lowerName.includes('amazon') || lowerName.includes('prime video'))
      return 'Amazon Prime Video';
    if (lowerName.includes('paramount')) return 'Paramount Plus';
    if (lowerName.includes('apple tv')) return 'Apple TV Plus';
    if (lowerName.includes('joyn')) return 'Joyn Plus';
    if (lowerName.includes('hbo') || lowerName === 'max') return 'HBO Max';
    if (lowerName.includes('youtube'))
      return lowerName.includes('premium') ? 'YouTube Premium' : 'YouTube';
    return name;
  };

  const seenProviders = new Set<string>();

  const filterAndDedupe = (p: Provider) => {
    if (!p || !(p.provider_name || p.name || p.provider_id || p.id)) return false;
    const name = p.provider_name || p.name || '';
    // "X Channel" = Add-on innerhalb einer anderen Plattform, kein eigenes Abo
    if (name.toLowerCase().includes(' channel')) return false;
    const normalizedName = normalizeProviderName(name);

    // Check if already seen (dedupe)
    if (seenProviders.has(normalizedName)) return false;

    // Whitelist gilt nur für die DE-Region — andere Länder haben eigene Dienste
    // (Hulu, Peacock, …), die hier nicht hart gepflegt werden können.
    const isAllowed =
      allowAll ||
      watchRegion !== 'DE' ||
      allowedProviders.some(
        (allowed) =>
          normalizedName.toLowerCase().includes(allowed.toLowerCase()) ||
          allowed.toLowerCase().includes(normalizedName.toLowerCase())
      );

    if (isAllowed) {
      seenProviders.add(normalizedName);
      return true;
    }
    return false;
  };

  const toBrand = (p: Provider): Provider => {
    const brand = resellerChannelBrand(p?.provider_name || p?.name || '');
    if (!brand) return p;
    return {
      ...p,
      provider_name: brand,
      name: brand,
      logo_path: undefined,
      logo: getProviderLogoUrl(brand),
    };
  };

  if (Array.isArray(providers)) {
    providerList = providers.map(toBrand).filter(filterAndDedupe);
  } else {
    const regionEntry =
      pickProviderRegion(providers.results) ??
      pickProviderRegion(providers as Record<string, ProviderRegionEntry | undefined>);
    const tiers = providerTiers(regionEntry);
    const flat = tiers.length > 0 ? tiers : providers.flatrate;
    if (flat) providerList = flat.map(toBrand).filter(filterAndDedupe);
  }

  if (!providerList || providerList.length === 0) return null;

  const displayProviders = providerList.slice(0, maxDisplay);
  const remainingCount = providerList.length - maxDisplay;

  // Auf den Detailseiten waren die Logos bei 28px kaum zu erkennen und lagen
  // deutlich unter der empfohlenen Trefferflaeche. Ein Anbieter-Logo ist die
  // Antwort auf „wo laeuft das?" — es darf Platz beanspruchen.
  const sizeStyles = {
    small: { width: 24, height: 24, fontSize: '10px' },
    medium: { width: 38, height: 38, fontSize: '13px' },
    large: { width: 46, height: 46, fontSize: '15px' },
  };

  const style = sizeStyles[size];

  return (
    <div
      style={{
        display: 'flex',
        gap: '4px',
        alignItems: 'center',
        flexWrap: 'wrap',
      }}
    >
      {displayProviders.map((provider, index) => {
        const logoPath = provider.logo_path || provider.logo;
        // Catalog speichert vollständige URLs, TMDB-Live nur Pfade. Beides unterstützen.
        const logoSrc = logoPath
          ? logoPath.startsWith('http')
            ? logoPath
            : `https://image.tmdb.org/t/p/w500${logoPath}`
          : null;
        const providerName = provider.provider_name || provider.name || 'Unknown';
        const providerId = provider.provider_id || provider.id || index;

        // Deep Link über normalisierten Namen — bevorzugt einen Direkt-Link zur
        // Titelseite (falls TMDB-ID/mediaType ein stabiles Anbieter-Schema
        // erlauben), sonst Fallback auf die Anbieter-Suche.
        const normalizedName = normalizeProviderName(providerName);
        const deepLink = searchTitle
          ? getProviderTitleUrl(normalizedName, { tmdbId, mediaType, title: searchTitle })
          : null;

        const badgeContent = (
          <>
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={providerName}
                loading="lazy"
                decoding="async"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: '4px',
                }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}

            <div
              style={{
                display: logoSrc ? 'none' : 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
                fontSize: style.fontSize,
                fontWeight: 'bold',
                color: getOptimalTextColor(currentTheme.primary),
                background: `linear-gradient(135deg, ${currentTheme.primary} 0%, ${currentTheme.accent} 100%)`,
              }}
            >
              {providerName.substring(0, 2).toUpperCase()}
            </div>
          </>
        );

        const badgeStyle: React.CSSProperties = {
          width: style.width,
          height: style.height,
          borderRadius: '6px',
          overflow: 'hidden',
          background: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'var(--blur-sm)',
          WebkitBackdropFilter: 'var(--blur-sm)',
          padding: '2px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          cursor: deepLink ? 'pointer' : 'default',
          transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        };

        // Wenn Deep Link vorhanden, als klickbares Element rendern
        if (deepLink) {
          const tooltipText = providerNeedsClipboardCopy(normalizedName)
            ? t('{anbieter}: Titel kopieren + Suche öffnen', { anbieter: providerName })
            : t('{anbieter} öffnen', { anbieter: providerName });
          return (
            <Tooltip key={providerId} title={tooltipText} arrow>
              <a
                href={deepLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) =>
                  handleProviderLinkClick(e, normalizedName, searchTitle ?? '', deepLink)
                }
                style={{
                  ...badgeStyle,
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.1)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {badgeContent}
              </a>
            </Tooltip>
          );
        }

        return (
          <Tooltip key={providerId} title={providerName} arrow>
            <div style={badgeStyle}>{badgeContent}</div>
          </Tooltip>
        );
      })}

      {remainingCount > 0 && (
        <div
          style={{
            width: style.width,
            height: style.height,
            borderRadius: '6px',
            background: 'rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: style.fontSize,
            fontWeight: 'bold',
            color: currentTheme.text.secondary,
          }}
        >
          +{remainingCount}
        </div>
      )}

      {showNames && displayProviders.length === 1 && (
        <span
          style={{
            fontSize: '12px',
            color: currentTheme.text.secondary,
            marginLeft: '4px',
          }}
        >
          {displayProviders[0].provider_name || displayProviders[0].name || 'Unknown'}
        </span>
      )}
    </div>
  );
};
