/** Einstellungen (Settings-Bereich) — Deutsch → Englisch. */

const settings: Record<string, string> = {
  'Bild wird geladen…': 'Loading image…',
  'Bild konnte nicht geladen werden': 'That image could not be loaded',
  'Bild zuschneiden': 'Crop image',
  'Ziehen zum Verschieben, Regler zum Vergrößern': 'Drag to move, slider to zoom',
  'Als Profilbild verwenden': 'Use as profile picture',
  Vergrößern: 'Zoom',
  'Wird hochgeladen…': 'Uploading…',
  'Das ist kein Bild': 'That is not an image',
  'Bild darf maximal 10 MB groß sein': 'Images may be up to 10 MB',
  'Profilbild ändern': 'Change profile picture',
  Schließen: 'Close',
  Sprache: 'Language',
  'Auto nutzt die Gerätesprache. Sprechen wir sie nicht, erscheint die App auf Englisch.':
    "Auto uses your device language. If we don't speak it, the app will be in English.",
  'Streaming-Land': 'Streaming country',
  'Auto (aus Gerätesprache)': 'Auto (from device language)',
  'Bestimmt, für welches Land Streaming-Anbieter angezeigt werden.':
    "Sets which country's streaming providers are shown.",
  // USA, Portugal und Japan heißen im Englischen gleich — der Eintrag steht
  // trotzdem hier, damit jeder übersetzbare Schlüssel in `en/` auftaucht und
  // weitere Sprachen ihn nicht übersehen (auf Spanisch „EE. UU.", „Japón").
  USA: 'USA',
  Portugal: 'Portugal',
  Japan: 'Japan',
  Deutschland: 'Germany',
  Österreich: 'Austria',
  Schweiz: 'Switzerland',
  Großbritannien: 'United Kingdom',
  Irland: 'Ireland',
  Kanada: 'Canada',
  Australien: 'Australia',
  Frankreich: 'France',
  Italien: 'Italy',
  Spanien: 'Spain',
  Niederlande: 'Netherlands',
  Polen: 'Poland',
  Schweden: 'Sweden',
  Norwegen: 'Norway',
  Dänemark: 'Denmark',
  Finnland: 'Finland',
  Brasilien: 'Brazil',
  Mexiko: 'Mexico',
  Argentinien: 'Argentina',
  Kolumbien: 'Colombia',
  Chile: 'Chile',
  Peru: 'Peru',
  Südkorea: 'South Korea',
  Indien: 'India',
  Türkei: 'Turkey',

  // SettingsPage
  Einstellungen: 'Settings',
  'TV-Rank für Windows herunterladen': 'Download TV-Rank for Windows',
  'APK direkt herunterladen und installieren': 'Download and install the APK directly',
  'App bewerten': 'Rate the app',
  'Eine Bewertung im Store hilft anderen beim Finden':
    'A store review helps other people find TV-Rank',
  'TV-Rank beim Hochfahren starten': 'Launch TV-Rank at startup',
  Abmelden: 'Log out',

  // useSettingsData (Snackbars/Dialoge)
  'Möchtest du dich wirklich abmelden?': 'Are you sure you want to log out?',
  'Bild darf maximal 100MB groß sein': 'Image must be 100MB or smaller',
  'Profilbild erfolgreich hochgeladen!': 'Profile picture uploaded!',
  'Fehler beim Hochladen des Bildes': "Couldn't upload image",
  'Anzeigename gespeichert!': 'Display name saved!',
  'Fehler beim Speichern des Anzeigenamens': "Couldn't save display name",
  'Link kopiert!': 'Link copied!',
  'Schau dir mein TV-Rank-Profil an!': 'Check out my TV-Rank profile!',
  'Teilen nicht möglich': 'Sharing not available',

  // ProfileSection
  'Profilbild von {name}': "{name}'s profile picture",
  Benutzer: 'User',
  'Profilbild hochladen': 'Upload profile picture',
  'Tippe auf die Kamera um ein neues Profilbild hochzuladen':
    'Tap the camera to upload a new profile picture',
  Anzeigename: 'Display name',
  'Anzeigename eingeben': 'Enter display name',
  'Nicht festgelegt': 'Not set',
  'Anzeigename ändern': 'Edit display name',

  // PublicProfileSection
  'Öffentliches Profil': 'Public profile',
  'Profil öffentlich teilen': 'Share profile publicly',
  'Andere können deine Serien und Filme sehen und dich unter „Öffentliche Profile“ finden':
    'Others can see your shows and movies and find you under "Public profiles"',
  'Dein öffentlicher Link': 'Your public link',
  Teilen: 'Share',
  Kopieren: 'Copy',
  Neu: 'New',
  'Wenn aktiviert, können andere deine bewerteten Serien und Filme auch ohne Anmeldung sehen. „Neuer Link“ macht den alten Link ungültig.':
    'When enabled, others can see your rated shows and movies even without signing in. "New link" makes the old link stop working.',

  // DeleteAccountSection
  'Konto löschen': 'Delete account',
  'Dein Konto und': 'Your account and',
  'alle Daten': 'all data',
  '(Serien, Filme, Manga, Bewertungen, Statistiken, Freundschaften) werden':
    '(shows, movies, manga, ratings, statistics, friendships) will be',
  'endgültig gelöscht': 'permanently deleted',
  '. Das kann nicht rückgängig gemacht werden.': '. This cannot be undone.',
  'Passwort zur Bestätigung': 'Password to confirm',
  'Zur Bestätigung meldest du dich gleich noch einmal mit Google bzw. Apple an.':
    "To confirm, you'll sign in once more with Google or Apple.",
  'Wird gelöscht…': 'Deleting…',
  'Konto endgültig löschen': 'Permanently delete account',
  'Falsches Passwort.': 'Wrong password.',
  'Zu viele Versuche — bitte später erneut versuchen.':
    'Too many attempts — please try again later.',
  'Bestätigung abgebrochen.': 'Confirmation canceled.',
  'Löschen fehlgeschlagen. Bitte erneut versuchen.': 'Deletion failed. Please try again.',

  // SecuritySection
  'Anmeldung & Sicherheit': 'Sign-in & security',
  'Passwort muss mindestens 6 Zeichen lang sein.': 'Password must be at least 6 characters.',
  'Passwörter stimmen nicht überein.': 'Passwords do not match.',
  'Passwort ist zu schwach.': 'Password is too weak.',
  'Passwort konnte nicht gespeichert werden. Bitte erneut versuchen.':
    'Could not save the password. Please try again.',
  'Passwort gesetzt — du kannst dich jetzt zusätzlich mit E-Mail & Passwort anmelden (z. B. in der Browser-Extension).':
    'Password set — you can now also sign in with email & password (e.g. in the browser extension).',
  'Du meldest dich mit Google oder Apple an. Lege zusätzlich ein Passwort fest, um dich auch mit E-Mail & Passwort anzumelden — nötig z. B. für die Browser-Extension.':
    'You sign in with Google or Apple. Set an additional password so you can also sign in with email & password — needed e.g. for the browser extension.',
  'Neues Passwort': 'New password',
  'Passwort wiederholen': 'Confirm password',
  'Wird gespeichert…': 'Saving…',
  'Passwort festlegen': 'Set password',

  // ChangeEmailForm
  'Erst wenn du ihn öffnest, wird die Adresse geändert. Anmelden kannst du dich weiter wie gewohnt mit {provider}.':
    'The address only changes once you open it. You can keep signing in with {provider} as usual.',
  'Zur Bestätigung meldest du dich gleich noch einmal mit {provider} an.':
    "To confirm, you'll sign in once more with {provider}.",
  'Aktuelle E-Mail-Adresse:': 'Current email address:',
  'E-Mail-Adresse ändern': 'Change email address',
  'Neue E-Mail-Adresse': 'New email address',
  'Bestätigungslink senden': 'Send confirmation link',
  'Bitte gib eine gültige E-Mail-Adresse ein.': 'Please enter a valid email address.',
  'Diese E-Mail-Adresse wird bereits von einem anderen Konto verwendet.':
    'This email address is already used by another account.',
  'Das ist bereits deine aktuelle E-Mail-Adresse.': 'That is already your current email address.',
  'E-Mail-Adresse konnte nicht geändert werden. Bitte erneut versuchen.':
    'Could not change the email address. Please try again.',
  'Wir haben dir einen Bestätigungslink an {email} geschickt.':
    'We sent a confirmation link to {email}.',
  'Erst wenn du ihn öffnest, wird die Adresse geändert. Danach meldest du dich mit der neuen Adresse und deinem bisherigen Passwort an.':
    'The address only changes once you open it. After that, sign in with the new address and your existing password.',

  // AppearanceSection
  'Farben und Aussehen anpassen': 'Customize colors and appearance',
  'Homepage Layout': 'Homepage layout',
  'Sektionen sortieren & ausblenden': 'Reorder & hide sections',
  Anzeigegröße: 'Display size',
  'Ganze App größer oder kleiner': 'Make the whole app bigger or smaller',
  Klein: 'Small',
  Standard: 'Default',
  Groß: 'Large',
  'Sehr groß': 'Extra large',

  // LegalSection
  'Rechtliches & Datenquellen': 'Legal & data sources',
  Datenschutzerklärung: 'Privacy policy',
  Impressum: 'Legal notice',
  'Analyse & Datenschutz': 'Analytics & privacy',
  Nutzungsstatistiken: 'Usage statistics',
  'Kontobezogene Nutzungsdaten zur Verbesserung der App — keine Drittanbieter':
    'Account-linked usage data to improve the app — no third parties',
  Datenquellen: 'Data sources',
  'Streaming-Anbieter': 'Streaming providers',
  'Episoden-Informationen': 'Episode information',
  'Film- & Seriendaten': 'Movie & TV data',
  Bewertungen: 'Ratings',
  'Manga- & Webtoon-Daten': 'Manga & webtoon data',
  'Manga-Kapitel': 'Manga chapters',

  // NotificationsSection
  Benachrichtigungen: 'Notifications',
  'Push-Benachrichtigungen': 'Push notifications',
  'Dein Pet': 'Your pet',
  'Pet-Begleiter': 'Pet companion',
  'Widget, Reaktionen und Pet-Karten sind an.': 'Widget, reactions and pet cards are on.',
  'Ausgeschaltet. Solange steht die Zeit für dein Pet still, es bekommt keinen Hunger.':
    'Off. Meanwhile time stands still for your pet, it will not get hungry.',
  'Neue Folgen deiner Serien und Freundschaftsanfragen direkt aufs Handy':
    'New episodes of your shows and friend requests straight to your phone',
  'Inaktive Serien': 'Inactive shows',
  'Erinnerung nach X Tagen ohne neue Episode': 'Reminder after X days without a new episode',
  Aus: 'Off',
  'Import & Export': 'Import & Export',
  'Export als JSON (Backup)': 'Export as JSON (backup)',
  'Export als CSV': 'Export as CSV',
  'JSON enthält deine komplette Watch-History (re-importierbar), CSV eine Zeile pro Folge/Film mit TMDB-Ids für andere Apps.':
    'JSON contains your complete watch history (re-importable), CSV has one row per episode/movie with TMDB ids for other apps.',
  'Import (TV-Rank- oder Trakt-JSON)': 'Import (TV-Rank or Trakt JSON)',
  'Datei nicht erkannt. Unterstützt: TV-Rank-Export-JSON und Trakt-JSON.':
    'File not recognized. Supported: TV-Rank export JSON and Trakt JSON.',
  '{n} Serien ({e} Folgen), {m} Filme erkannt': '{n} shows ({e} episodes), {m} movies found',
  '{n} Serien davon neu — sie werden deiner Liste hinzugefügt.':
    "{n} of these shows are new — they'll be added to your list.",
  'Bestehende Markierungen werden nie überschrieben.':
    'Existing watch progress is never overwritten.',
  'Import läuft… {done}/{total}': 'Importing… {done}/{total}',
  'Import starten': 'Start import',
  'Import abgeschlossen!': 'Import complete!',
  'Import fehlgeschlagen': 'Import failed',
  '{n} Einträge ohne auflösbare TMDB-Id übersprungen.':
    '{n} entries skipped (no resolvable TMDB id).',
  '{s} Serien neu, {e} Folgen importiert, {se} Folgen übersprungen (schon markiert), {m} Filme aktualisiert, {sm} Filme übersprungen.':
    '{s} new series, {e} episodes imported, {se} episodes skipped (already marked), {m} movies updated, {sm} movies skipped.',
  '{n} Einträge fehlgeschlagen:': '{n} entries failed:',
  '{days} T.': '{days} d.',
  'Provider-Änderungen': 'Provider changes',
  'Benachrichtigung wenn ein Streaming-Anbieter wechselt':
    'Get notified when a streaming provider changes',
  'Provider-Änderungs-Benachrichtigungen': 'Provider change notifications',
  Push: 'Push',
  'Push kommt über die Apps für iPhone, iPad und Android und wird dort je Gerät eingeschaltet. Was du bekommst, legst du hier fest.':
    'Push arrives through the apps for iPhone, iPad and Android and is turned on there per device. Here you choose what you get.',
  'In der App': 'In the app',
  'Neue Folgen heute': 'New episodes today',
  'Morgens eine Übersicht, was heute bei deinen Serien erscheint':
    "A morning overview of what's out today for your shows",
  'Neue Staffeln': 'New seasons',
  'Wenn eine deiner Serien eine neue Staffel bekommt': 'When one of your shows gets a new season',
  'Neue Anbieter': 'New providers',
  'Wenn eine deiner Serien bei einem weiteren Streaming-Dienst verfügbar wird':
    'When one of your shows becomes available on another streaming service',
  'Glücksrad und Mystery Box': 'Daily spin and mystery box',
  'Erinnerung, wenn du heute noch nicht gedreht hast oder eine Box wartet':
    "A reminder when you haven't spun today or a box is waiting",
  'Wenn dein Pet Hunger hat': 'When your pet is hungry',
  'Wenn dein Streak heute zu verfallen droht': 'When your streak is about to end today',
  'Die Auswahl gilt für alle deine Geräte. Nachrichten von Freunden, Anfragen und Erinnerungen aus deinem Plan kommen immer an, solange Push eingeschaltet ist.':
    'Your selection applies to all your devices. Messages from friends, requests and reminders from your plan always arrive as long as push is turned on.',
  'Erinnerungen kommen frühestens 30 Tage nach der letzten Anzeige wieder — selbst wenn die Serie weiter inaktiv ist. Schaust du eine Episode, wird die Erinnerung beim nächsten Inaktivwerden direkt wieder freigeschaltet.':
    'Reminders come back no sooner than 30 days after they were last shown — even if the show stays inactive. Once you watch an episode, the reminder is ready again the next time the show goes inactive.',

  // ThemePage
  'Farben anpassen': 'Customize colors',
  Primär: 'Primary',
  'Hauptfarbe für Buttons': 'Main color for buttons',
  Hintergrund: 'Background',
  Hintergrundfarbe: 'Background color',
  Textfarbe: 'Text color',
  Oberfläche: 'Surface',
  Kartenfarben: 'Card colors',
  Akzent: 'Accent',
  Akzentfarbe: 'Accent color',
  'Sehr geringer Kontrast zwischen Text und Hintergrund – Text ist kaum lesbar.':
    'Very low contrast between text and background – text is barely readable.',
  'Geringer Kontrast zwischen Text und Hintergrund (unter WCAG-AA 4.5:1).':
    'Low contrast between text and background (below WCAG AA 4.5:1).',
  '{name} – Farbe wählen': '{name} – pick a color',
  '{name} – Hex-Wert': '{name} – hex value',
  'Theme zurücksetzen': 'Reset theme',
  'Alle Farben auf Standard': 'All colors back to default',
  Zurücksetzen: 'Reset',
  Abbrechen: 'Cancel',

  // HomeLayoutPage
  'Layout anpassen': 'Customize layout',
  'Die Vorschau ist der Editor': 'The preview is the editor',
  'Dein Zuhause.': 'Your home.',
  'Deine Regeln.': 'Your rules.',
  'Was du hier anfasst, ist sofort deine App — keine Vorschau, das Original in klein.':
    'Whatever you touch here is instantly your app — not a preview, the real thing in miniature.',
  'Halten und ziehen ändert die Reihenfolge': 'Hold and drag to change the order',
  'Das Auge blendet eine Sektion aus': 'Tap the eye to hide a section',
  'Die untere Leiste belegst du selbst — bis zu {n} Ziele':
    'You fill the bottom bar yourself — up to {n} tabs',
  '{name} einblenden': 'Show {name}',
  '{name} ausblenden': 'Hide {name}',
  '{name} verschieben': 'Move {name}',
  Mehr: 'More',
  'Antippen legt ein Ziel in die untere Leiste — Tippen in der Leiste entfernt es wieder, Ziehen sortiert.':
    'Tap to add a tab to the bottom bar — tap it in the bar to remove it, drag to reorder.',
  '{name} aus der Navigation entfernen': 'Remove {name} from the navigation',
  '{name} zur Navigation hinzufügen': 'Add {name} to the navigation',
  'Alle {n} Plätze belegt — entferne erst ein Ziel in der Leiste.':
    'All {n} slots are full — remove a tab from the bar first.',

  // Sektions-Labels (Home-Layout)
  'Freunde-Aktivitäten': 'Friend activity',
  Schnellzugriff: 'Quick access',
  Weiterschauen: 'Continue watching',
  'Heute Neu': 'New today',
  'Saisonale Empfehlungen': 'Seasonal picks',
  Bestbewertet: 'Top rated',
  'Für dich': 'For you',
  Statistiken: 'Stats',
  'KI-Empfehlungen': 'AI recommendations',
  'Bewertungs-Queue': 'Rating queue',
  'Nicht weitergeschaut': 'Stopped watching',
  Entdecken: 'Discover',
  Verlauf: 'History',
  Freunde: 'Friends',
  Rangliste: 'Leaderboard',

  // Nav-Slot-Labels (Dock/Palette)
  Weiter: 'Next',
  Kalender: 'Calendar',
  Aktivität: 'Activity',
  Abos: 'Subscriptions',

  // Spoiler-Schutz ('Aus' ist oben schon übersetzt)
  'Spoiler-Schutz': 'Spoiler protection',
  Bilder: 'Images',
  Streng: 'Strict',
  'Alles sichtbar': 'Show everything',
  'Bilder ungesehener Folgen blurren': 'Blur images for unwatched episodes',
  'Auch Titel und Beschreibungen verstecken': 'Also hide titles and descriptions',
  // Auf Deutsch und Englisch gleich geschrieben — der Eintrag steht hier
  // trotzdem, damit weitere Sprachen ihn überhaupt erreichen können.
  Text: 'Text',
  // Auf Deutsch und Englisch gleich geschrieben — der Eintrag steht hier
  // trotzdem, damit weitere Sprachen ihn überhaupt erreichen können.
  'Diese Seite beschreibt, wie du dein TV-Rank-Konto (App und Web, Anbieter: Konrad Dinges) endgültig löschst und welche Daten dabei entfernt werden.':
    'This page explains how to permanently delete your TV-Rank account (app and web, provider: Konrad Dinges) and which data is removed in the process.',
  'So löschst du dein Konto': 'How to delete your account',
  'Melde dich in der TV-Rank-App oder auf tv-rank.de an.':
    'Sign in to the TV-Rank app or at tv-rank.de.',
  Öffne: 'Open',
  'Mehr → Einstellungen': 'More → Settings',
  'Wähle unten': 'At the bottom, select',
  'und bestätige mit deinem Passwort.': 'and confirm with your password.',
  'Die Löschung erfolgt sofort und kann nicht rückgängig gemacht werden.':
    "Deletion takes effect immediately and can't be undone.",
  'Welche Daten gelöscht werden': 'What data gets deleted',
  'Mit dem Konto werden alle zugehörigen Daten dauerhaft gelöscht: Anmeldedaten (E-Mail-Adresse), Profil und Profilbild, deine Serien-, Film- und Manga-Listen samt Watch-Verlauf, Bewertungen, Statistiken, Erfolge und virtuelle Haustiere, Freundschaften, Ranglisten-Einträge sowie ein eventuell aktiviertes öffentliches Profil. Es gibt keine zusätzliche Aufbewahrungsfrist.':
    'Deleting your account permanently removes all associated data: login details (email address), your profile and profile picture, your show, movie and manga lists including watch history, ratings, stats, achievements and virtual pets, friends, leaderboard entries, and a public profile if you enabled one. There is no additional retention period.',
  'Von dir verfasste Beiträge in öffentlichen Diskussionen können in anonymisierter Form erhalten bleiben.':
    "Posts you've written in public discussions may be kept in anonymized form.",
  'Alternativ: Löschung anfordern': 'Alternative: request deletion',
  'Ohne Zugriff auf dein Konto kannst du die Löschung auch per E-Mail über die Kontaktdaten im':
    "If you can't access your account, you can also request deletion by email using the contact details in the",
  'anfordern. Weitere Informationen zur Datenverarbeitung findest du in der':
    ". You'll find more information on how your data is processed in the",
  'Desktop App': 'Desktop App',
  // Gleich geschrieben wie auf Deutsch — Eintrag noetig, damit Spanisch und
  // Franzoesisch sie ueberhaupt erreichen.
  Design: 'Appearance',
  'Android App': 'Android App',
  Autostart: 'Launch at startup',
  'Design & Themes': 'Appearance & Themes',
  'Patch Notes': 'Patch Notes',
  'Neuer Link': 'New link',
  'In der globalen Rangliste erscheinen': 'Appear in the global leaderboard',
  'Deine Freunde sehen dich in ihrer Rangliste weiterhin':
    'Your friends still see you in their leaderboard',
  'Streaming-Erinnerung': 'Streaming reminder',
  'Spinnennetze, Skelette und Kürbisfarben in der ganzen App':
    'Cobwebs, skeletons and pumpkin colors across the whole app',
  'Das Saison-Design liegt gerade über deinen Farben. Wählst du ein Theme oder eine Farbe, endet es.':
    'The seasonal design is covering your colors right now. Picking a theme or a color turns it off.',
  Weihnachten: 'Christmas',
  'Schneefall, Lichterketten und ein Rentierschlitten in der ganzen App':
    'Snowfall, fairy lights and a reindeer sleigh across the whole app',
  Neujahr: 'New Year',
  'Feuerwerk, Konfetti und Champagnergold in der ganzen App':
    'Fireworks, confetti and champagne gold across the whole app',
  'Frohe Weihnachten': 'Merry Christmas',
  'Guten Rutsch ins neue Jahr': 'Have a great New Year’s Eve',
  'Frohes neues Jahr': 'Happy New Year',
  'Bis 31. Oktober': 'Until October 31',
  'Bis 26. Dezember': 'Until December 26',
  'Bis 6. Januar': 'Until January 6',
  'Schwebende Herzen, Rosenblätter und Amors Pfeil in der ganzen App':
    "Floating hearts, rose petals and Cupid's arrow across the whole app",
  'Bis 14. Februar': 'Until February 14',
  'Alles Liebe zum Valentinstag': "Happy Valentine's Day",
  Schwerpunkt: 'Focus',
  'Serien & Filme': 'Shows & movies',
  'Manga & Bücher': 'Manga & books',
  Beides: 'Both',
  'Startseite für Serien und Filme': 'Home built around shows and movies',
  'Startseite für Manga und Bücher': 'Home built around manga and books',
  'Serien-Startseite, Lesen über das Dock': 'Shows on home, reading in the dock',
  Lesebereiche: 'Reading areas',
  'Bücher und Manga auf einer Lesen-Seite': 'Books and manga on one reading page',
  'Lesen zeigt nur Bücher': 'Reading shows books only',
  'Lesen zeigt nur Manga': 'Reading shows manga only',
  'Bücher aufnehmen': 'Adding books',
  'Direkt auf die Leseliste': 'Straight to the reading list',
  'Erst fragen': 'Ask first',
  'Neue Bücher landen erst einmal auf der Leseliste, wie Serien auf der Watchlist':
    'New books go to your reading list first, like series go to the watchlist',
  'Beim Hinzufügen wählst du den Lesestand': 'You pick the reading status when adding',
  Darstellung: 'Appearance',
  'Design, Startseite und Anzeige': 'Design, home screen and display',
  'Apps & Hilfe': 'Apps & help',
  'Bereiche der Einstellungen': 'Settings sections',
  'Profil & Community': 'Profile & community',
  'Interessen, öffentliches Profil und Rangliste': 'Interests, public profile and leaderboard',
  'Push, Erinnerungen und dein Pet': 'Push, reminders and your pet',
  Allgemein: 'General',
  'Sprache, Apps und Rechtliches': 'Language, apps and legal',
  'Konto & Daten': 'Account & data',
  'Anmeldung, Import, Export und Konto löschen': 'Sign-in, import, export and account deletion',
  'Startseite & Lesen': 'Home & reading',
  'Einstellung suchen': 'Search settings',
  'Sprache & Region': 'Language & region',
  Rechtliches: 'Legal',
  Exportieren: 'Export',
  'Entfernt dein Konto und alle Daten endgültig': 'Removes your account and all data permanently',
  'E-Mail-Adresse': 'Email address',
  'TV-Rank ist ein privates Projekt ohne Werbung. Wer es unterstützen möchte, findet den Weg dazu auf tv-rank.de in den Einstellungen.':
    'TV-Rank is a private project without ads. If you would like to support it, you find the way at tv-rank.de in the settings.',
  'TV-Rank unterstützen': 'Support TV-Rank',
  'Ein privates Projekt ohne Werbung — freiwillig und ohne Gegenleistung':
    'A private project without ads — voluntary and with nothing in return',

  // --- Kontolöschung: Fortschritt ---
  'Deine Daten werden gelöscht': 'Deleting your data',
  'Freundschaften und Freigaben werden entfernt': 'Removing friendships and shares',
  'Chats werden gelöscht': 'Deleting chats',
  'Profilbild und Dateien werden entfernt': 'Removing profile picture and files',
  'Einträge bei anderen Nutzern werden bereinigt': 'Cleaning up entries on other accounts',
  'Konto wird geschlossen': 'Closing your account',
  'Dein Konto wurde gelöscht.': 'Your account has been deleted.',
  'Dein Konto wird gelöscht': 'Your account is being deleted',
  'Bitte lass die App geöffnet. Das kann bis zu einer Minute dauern.':
    'Please keep the app open. This can take up to a minute.',
};

export default settings;
