import {
  CasinoOutlined,
  LiveTvOutlined,
  LocalFireDepartmentOutlined,
  NewReleasesOutlined,
  NotificationsActive,
  PetsOutlined,
  PhoneIphone,
  TodayOutlined,
} from '@mui/icons-material';
import type { SvgIconComponent } from '@mui/icons-material';
import { memo, useEffect, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import {
  PUSH_KINDS,
  getPushKindSettings,
  setPushKindEnabled,
  type PushKind,
  type PushKindSettings,
} from '../../../lib/settings/notificationSettings';
import { t } from '../../../services/i18n';
import {
  disableNativePush,
  enableNativePush,
  isNativePushAvailable,
  isNativePushEnabled,
} from '../../../services/notifications/pushNotifications';
import { SNote, SRow, SSwitch } from '../kit/SettingsKit';

const ALL_ON = Object.fromEntries(PUSH_KINDS.map((kind) => [kind, true])) as PushKindSettings;

const kindRows = (): { kind: PushKind; icon: SvgIconComponent; title: string; sub: string }[] => [
  {
    kind: 'digest',
    icon: TodayOutlined,
    title: t('Neue Folgen heute'),
    sub: t('Morgens eine Übersicht, was heute bei deinen Serien erscheint'),
  },
  {
    kind: 'season',
    icon: NewReleasesOutlined,
    title: t('Neue Staffeln'),
    sub: t('Wenn eine deiner Serien eine neue Staffel bekommt'),
  },
  {
    kind: 'provider',
    icon: LiveTvOutlined,
    title: t('Neue Anbieter'),
    sub: t('Wenn eine deiner Serien bei einem weiteren Streaming-Dienst verfügbar wird'),
  },
  {
    kind: 'reward',
    icon: CasinoOutlined,
    title: t('Glücksrad und Mystery Box'),
    sub: t('Erinnerung, wenn du heute noch nicht gedreht hast oder eine Box wartet'),
  },
  {
    kind: 'pet',
    icon: PetsOutlined,
    title: t('Dein Pet'),
    sub: t('Wenn dein Pet Hunger hat'),
  },
  {
    kind: 'streak',
    icon: LocalFireDepartmentOutlined,
    title: t('Streak'),
    sub: t('Wenn dein Streak heute zu verfallen droht'),
  },
];

export const PushSection = memo(() => {
  const { user } = useAuth() || {};
  const pushAvailable = isNativePushAvailable();
  const [pushEnabled, setPushEnabled] = useState(isNativePushEnabled);
  const [pushBusy, setPushBusy] = useState(false);
  const [kinds, setKinds] = useState<PushKindSettings>(ALL_ON);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getPushKindSettings(user.uid).then((stored) => {
      if (cancelled) return;
      setKinds(stored);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handlePushToggle = async (enabled: boolean) => {
    if (!user || pushBusy) return;
    setPushBusy(true);
    try {
      if (enabled) {
        const ok = await enableNativePush(user.uid);
        setPushEnabled(ok);
      } else {
        await disableNativePush(user.uid);
        setPushEnabled(false);
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleKindToggle = async (kind: PushKind, enabled: boolean) => {
    if (!user) return;
    setKinds((prev) => ({ ...prev, [kind]: enabled }));
    try {
      await setPushKindEnabled(user.uid, kind, enabled);
    } catch {
      setKinds((prev) => ({ ...prev, [kind]: !enabled }));
    }
  };

  return (
    <>
      <SRow
        icon={PhoneIphone}
        title={t('Push-Benachrichtigungen')}
        subtitle={
          pushAvailable
            ? t('Neue Folgen deiner Serien und Freundschaftsanfragen direkt aufs Handy')
            : t(
                'Push kommt über die Apps für iPhone, iPad und Android und wird dort je Gerät eingeschaltet. Was du bekommst, legst du hier fest.'
              )
        }
        trailing={
          pushAvailable && (
            <SSwitch
              checked={pushEnabled}
              onChange={(next) => void handlePushToggle(next)}
              disabled={pushBusy}
              label={t('Push-Benachrichtigungen')}
            />
          )
        }
      />
      {kindRows().map((row) => (
        <SRow
          key={row.kind}
          icon={row.icon}
          title={row.title}
          subtitle={row.sub}
          trailing={
            <SSwitch
              checked={kinds[row.kind]}
              onChange={(next) => void handleKindToggle(row.kind, next)}
              disabled={loading || (pushAvailable && !pushEnabled)}
              label={row.title}
            />
          }
        />
      ))}
      <SNote icon={NotificationsActive}>
        {t(
          'Die Auswahl gilt für alle deine Geräte. Nachrichten von Freunden, Anfragen und Erinnerungen aus deinem Plan kommen immer an, solange Push eingeschaltet ist.'
        )}
      </SNote>
    </>
  );
});

PushSection.displayName = 'PushSection';
