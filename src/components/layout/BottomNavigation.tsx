import { LiveTv, MoreHoriz } from '@mui/icons-material';
import { Badge } from '@mui/material';
import { motion } from 'framer-motion';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  MAIN_TAB_PATHS,
  NAV_SLOT_OPTIONS,
  READER_WATCH_PATH,
  READING_PATHS,
} from '../../config/navItems';
import { useAppFocus } from '../../hooks/ui/useAppFocus';
import { readsFirst } from '../../services/settings/appFocus';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useOptimizedFriends } from '../../contexts/OptimizedFriendsContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useIsNavRoot } from '../../hooks/ui/useIsNavRoot';
import { useKeyboardNavigation } from '../../hooks/ui/useKeyboardNavigation';
import { useNavSlots } from '../../hooks/ui/useNavConfig';
import { usePetEnabled } from '../../hooks/pet/usePetEnabled';
import { useTodayEpisodes } from '../../hooks/watch/useTodayEpisodes';
import { hapticTap } from '../../lib/interaction/haptics';
import { setAppBadge } from '../../services/app/nativeShell';
import { syncAppBadgeAcrossDevices } from '../../services/notifications/badgeSync';
import { t } from '../../services/i18n';
import { colors } from '../../theme/colors';
import { activeSeason } from '../../theme/seasonalThemes';
import { PetWidget } from '../pet';
import { withCoinEgg } from '../reading/coinEasterEgg';
import { DockSnowman } from '../seasonal/christmas/DockSnowman';
import { DockBottle } from '../seasonal/newyear/DockBottle';
import { NAV_SLOT_ICONS } from './navSlotIcons';
import { scrollPageToTop } from './pageScroller';
import './BottomNavigation.css';

interface NavItem {
  id: string;
  path: string;
  /** Weitere Pfade, auf denen der Eintrag aktiv ist. */
  aliases?: string[];
  icon: React.ReactNode;
  label: string;
  badge?: number | boolean;
}

export const BottomNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userConfig } = useTheme();
  const season = userConfig ? activeSeason(userConfig) : null;
  const { user } = useAuth() || {};
  const petEnabled = usePetEnabled();
  const { unreadRequestsCount } = useOptimizedFriends();
  useNotifications();

  const todayEpisodes = useTodayEpisodes();
  const unwatchedToday = todayEpisodes.filter((ep) => !ep.watched).length;

  useEffect(() => {
    setAppBadge(unwatchedToday);
    // Andere Geräte per stillem aps.badge-Push nachziehen (debounced,
    // schreibt nur bei tatsächlicher Änderung).
    syncAppBadgeAcrossDevices(user?.uid, unwatchedToday);
  }, [unwatchedToday, user?.uid]);
  const navSlots = useNavSlots();
  const isNavRoot = useIsNavRoot();

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [pillPos, setPillPos] = useState({ left: 0, width: 0 });
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const reader = readsFirst(useAppFocus().focus);

  const navItems: NavItem[] = useMemo(() => {
    const slotItems: NavItem[] = navSlots
      .map((id) => NAV_SLOT_OPTIONS.find((o) => o.id === id))
      .filter((o): o is (typeof NAV_SLOT_OPTIONS)[number] => !!o)
      .map((o) =>
        reader && o.id === 'manga'
          ? { id: o.id, path: READER_WATCH_PATH, label: t('Serien'), icon: <LiveTv /> }
          : {
              id: o.id,
              path: o.path,
              aliases: o.aliases?.filter((p) => p !== READER_WATCH_PATH),
              label: t(o.label),
              icon: NAV_SLOT_ICONS[o.id],
              badge: o.id === 'calendar' && unwatchedToday > 0 ? unwatchedToday : undefined,
            }
      );

    return [
      {
        id: 'home',
        path: '/',
        aliases: reader ? READING_PATHS : undefined,
        icon: (
          <div
            style={{
              width: '24px',
              height: '24px',
              backgroundColor: 'currentColor',
              WebkitMaskImage: 'url(/tv-logo.svg)',
              maskImage: 'url(/tv-logo.svg)',
              WebkitMaskSize: 'contain',
              maskSize: 'contain' as string,
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat' as string,
              WebkitMaskPosition: 'center',
              maskPosition: 'center' as string,
            }}
          />
        ),
        label: t('Home'),
      },
      ...slotItems,
      {
        // "Mehr" öffnet den Profil-Hub (Discover, Stats, Badges, Freunde, Einstellungen usw.)
        id: 'more',
        path: '/profile',
        icon: <MoreHoriz />,
        label: t('Mehr'),
        badge: unreadRequestsCount > 0 ? unreadRequestsCount : undefined,
      },
    ];
  }, [navSlots, unwatchedToday, unreadRequestsCount, reader]);

  const getActiveIndex = () => {
    let best = 0;
    let bestLen = -1;
    navItems.forEach((item, i) => {
      for (const path of [item.path, ...(item.aliases ?? [])]) {
        const match = path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);
        if (match && path.length > bestLen) {
          best = i;
          bestLen = path.length;
        }
      }
    });
    return best;
  };

  const activeIndex = getActiveIndex();
  const pillTargetIndex = hoveredIndex ?? pendingIndex ?? activeIndex;

  // Touch feuert kein mouseleave — ohne Reset klebt die Pille am zuletzt getippten Tab
  useEffect(() => {
    setHoveredIndex(null);
    setPendingIndex(null);
  }, [location.pathname]);

  // offsetWidth 0 = Dock unsichtbar → nicht messen, sonst kaputte Pillen-Koordinaten
  useLayoutEffect(() => {
    const measure = () => {
      const el = itemRefs.current[pillTargetIndex];
      if (!el || el.offsetWidth === 0) return;

      // Die Felder sind alle gleich breit, damit die Symbole beim Seitenwechsel
      // stehen bleiben. Laengere Woerter ("Bewertungen", "Abonnements") passen
      // dort nicht hinein - dann waechst die Pille ueber ihr Feld hinaus,
      // zentriert um das Symbol. Die Nachbarn tragen nur Symbole, daneben ist
      // Luft. Zum Schluss innerhalb der Leiste halten.
      const label = el.querySelector<HTMLElement>('.nav-label');
      const labelWidth = label && label.offsetWidth > 0 ? label.scrollWidth : 0;
      const width = Math.max(el.offsetWidth - 8, labelWidth + 16);
      const mitte = el.offsetLeft + el.offsetWidth / 2;
      const grenze = containerRef.current?.clientWidth ?? el.offsetLeft + el.offsetWidth;
      const left = Math.max(2, Math.min(mitte - width / 2, grenze - width - 2));

      setPillPos({ left, width });
    };
    measure();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    // Im Beobachter erst im naechsten Frame messen: `measure` liest Layout und
    // setzt Zustand: geschieht das noch im selben Durchlauf, kann der Browser
    // die Groessenmeldungen nicht alle zustellen und meldet einen Schleifen-
    // abbruch. Mehrere Meldungen werden dabei zu einer zusammengefasst.
    let frame: number | null = null;
    const observer = new ResizeObserver(() => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        measure();
      });
    });
    observer.observe(container);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pillTargetIndex, navItems.length, location.pathname]);

  const isActive = (path: string, aliases: string[] = []) => {
    if (path === '/' && location.pathname === '/') return true;
    return [path, ...aliases].some((p) => p !== '/' && location.pathname.startsWith(p));
  };

  const handleNavigation = (item: NavItem, index: number) => {
    hapticTap();
    if (isActive(item.path, item.aliases)) {
      scrollPageToTop();
    } else {
      setPendingIndex(index);
      const go = () => navigate(item.id === 'manga' && !reader ? '/reading' : item.path);
      if (!reader && (item.id === 'manga' || navItems[activeIndex]?.id === 'manga'))
        withCoinEgg(user?.uid, go, user?.photoURL);
      else go();
    }
  };

  const { onKeyDown: handleNavKeyDown } = useKeyboardNavigation({
    itemCount: navItems.length,
    currentIndex: activeIndex,
    onIndexChange: (index) => handleNavigation(navItems[index], index),
    orientation: 'horizontal',
    loop: true,
  });

  // MAIN_TAB_PATHS-Check verhindert Renders in der versteckten Keep-Alive-Shell
  if (!isNavRoot || !MAIN_TAB_PATHS.has(location.pathname)) return null;

  const getAriaLabel = (item: NavItem, active: boolean) => {
    let label = item.label;
    if (item.badge && typeof item.badge === 'number') {
      label += `, ${t('{anzahl} neue Benachrichtigungen', { anzahl: item.badge })}`;
    }
    if (active) {
      label += ` (${t('aktuelle Seite')})`;
    }
    return label;
  };

  return (
    <>
      {petEnabled && <PetWidget unwatchedToday={unwatchedToday} />}

      <nav className="mobile-bottom-navigation" aria-label={t('Hauptnavigation')}>
        {season === 'christmas' && <DockSnowman />}
        {season === 'newyear' && <DockBottle />}
        <div
          className="nav-container"
          role="tablist"
          aria-label={t('Seitennavigation')}
          onKeyDown={handleNavKeyDown}
          ref={containerRef}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <motion.div
            className="nav-pill"
            animate={{ left: pillPos.left, width: pillPos.width }}
            transition={{ type: 'spring', stiffness: 500, damping: 40, bounce: 0 }}
          />

          {navItems.map((item, index) => {
            const active = isActive(item.path, item.aliases);
            const isTarget = index === pillTargetIndex;

            return (
              <motion.button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                role="tab"
                aria-selected={active}
                aria-current={active ? 'page' : undefined}
                aria-label={getAriaLabel(item, active)}
                tabIndex={active ? 0 : -1}
                className={`nav-item ${active ? 'active' : ''}`}
                style={{ color: isTarget ? 'var(--color-primary)' : undefined }}
                onClick={() => handleNavigation(item, index)}
                onMouseEnter={() => setHoveredIndex(index)}
                whileTap={{ opacity: 0.7 }}
              >
                <div className="nav-icon-container">
                  {item.badge && (typeof item.badge === 'boolean' || item.badge > 0) ? (
                    <Badge
                      badgeContent={item.badge}
                      color="error"
                      variant={typeof item.badge === 'boolean' ? 'dot' : 'standard'}
                      sx={{
                        '& .MuiBadge-badge': {
                          fontSize: '10px',
                          height: '15px',
                          minWidth: '15px',
                          padding: '0 3px',
                          top: '1px',
                          right: '-1px',
                          background: `linear-gradient(135deg, ${colors.status.error} 0%, ${colors.status.errorHover} 100%)`,
                          boxShadow: `0 1px 3px color-mix(in srgb, ${colors.status.error} 30%, transparent)`,
                        },
                      }}
                    >
                      <div className="nav-icon">{item.icon}</div>
                    </Badge>
                  ) : (
                    <div className="nav-icon">{item.icon}</div>
                  )}
                </div>
                <span className={`nav-label${item.label.length > 9 ? ' nav-label--long' : ''}`}>
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
