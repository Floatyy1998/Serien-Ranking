import { useEffect, useMemo, useState } from 'react';
import {
  providerCountries,
  providerLabel,
  searchDirectory,
  type DirectoryProvider,
} from '../../lib/provider/providerDirectory';
import { getProviderLogoUrl } from '../../lib/provider/providerMerge';
import { fetchProviderDirectory } from '../../services/catalog/providerDirectory';
import { dateLocale } from '../../services/i18n';
import { watchRegion } from '../../services/settings/region';
import './ProviderPicker.css';

interface ProviderPickerProps {
  value: string[];
  onChange: (next: string[]) => void;
  quick: string[];
  max?: number;
  chipClass: string;
  chipOnClass: string;
  inputClass: string;
  searchLabel: string;
  emptyLabel: string;
}

const countryNames = (codes: string[]): string => {
  if (codes.length === 0) return '';
  try {
    const names = new Intl.DisplayNames([dateLocale()], { type: 'region' });
    return codes.map((code) => names.of(code) || code).join(', ');
  } catch {
    return codes.join(', ');
  }
};

export function ProviderPicker({
  value,
  onChange,
  quick,
  max = 8,
  chipClass,
  chipOnClass,
  inputClass,
  searchLabel,
  emptyLabel,
}: ProviderPickerProps) {
  const [directory, setDirectory] = useState<DirectoryProvider[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    void fetchProviderDirectory().then((list) => {
      if (!cancelled) setDirectory(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const logos = useMemo(
    () => new Map((directory || []).map((entry) => [entry.name, entry.logo])),
    [directory]
  );
  const chips = useMemo(
    () => [...quick, ...value.filter((name) => !quick.includes(name))],
    [quick, value]
  );
  const full = value.length >= max;
  const hits = useMemo(
    () =>
      searchDirectory(directory || [], query, watchRegion, 8 + value.length)
        .filter((entry) => !value.includes(entry.name))
        .slice(0, 8),
    [directory, query, value]
  );

  const toggle = (name: string) => {
    if (value.includes(name)) onChange(value.filter((entry) => entry !== name));
    else if (!full) onChange([...value, name]);
  };

  const typed = query.trim().length > 0;

  return (
    <div className="provpick">
      <div className="provpick__row">
        {chips.map((name) => {
          const on = value.includes(name);
          const logo = logos.get(name) || getProviderLogoUrl(name);
          return (
            <button
              key={name}
              type="button"
              className={`${chipClass} provpick__chip${on ? ` ${chipOnClass}` : ''}`}
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => toggle(name)}
            >
              {logo ? <img className="provpick__logo" src={logo} alt="" loading="lazy" /> : null}
              {providerLabel(name)}
            </button>
          );
        })}
        <input
          className={`${inputClass} provpick__search`}
          type="search"
          value={query}
          maxLength={60}
          disabled={full}
          placeholder={searchLabel}
          aria-label={searchLabel}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {typed && hits.length > 0 ? (
        <div className="provpick__hits">
          {hits.map((entry) => {
            const countries = countryNames(providerCountries(entry));
            return (
              <button
                key={entry.name}
                type="button"
                className="provpick__hit"
                onClick={() => {
                  toggle(entry.name);
                  setQuery('');
                }}
              >
                <img className="provpick__hit-logo" src={entry.logo} alt="" loading="lazy" />
                <span className="provpick__hit-name">{providerLabel(entry.name)}</span>
                {countries ? <span className="provpick__hit-where">{countries}</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
      {typed && directory && hits.length === 0 ? (
        <p className="provpick__empty">{emptyLabel}</p>
      ) : null}
    </div>
  );
}
