/**
 * Alle sichtbaren Texte der App. Einfach formuliert, Du-Form.
 * Platzhalter in geschweiften Klammern, z. B. „{version}“.
 * Für spätere Übersetzungen: gleiche Struktur in einer weiteren Datei anlegen.
 */
export const de = {
  app: {
    name: 'Ohrwerk',
    tagline: 'Gehörbildung vom ersten Ton bis zur Aufnahmeprüfung',
    skipToContent: 'Zum Inhalt springen',
  },
  nav: {
    label: 'Hauptnavigation',
    start: 'Start',
    settings: 'Einstellungen',
    about: 'Über',
  },
  start: {
    title: 'Willkommen bei Ohrwerk',
    intro:
      'Ohrwerk trainiert dein Gehör Schritt für Schritt: vom Unterschied zwischen zwei Tönen bis zum Melodie- und Akkorddiktat auf Prüfungsniveau. Täglich 10 bis 20 Minuten reichen.',
    principlesTitle: 'So lernst du hier',
    principles: {
      context: {
        title: 'Hören im Zusammenhang',
        text: 'Töne und Akkorde hörst du fast immer in einer Tonart. Genau das brauchst du, um Songs nach Gehör zu spielen.',
      },
      contrast: {
        title: 'Neues im Vergleich',
        text: 'Neues lernst du immer zusammen mit dem Ähnlichsten, das du schon kennst – zum Beispiel Quarte und Quinte.',
      },
      spacing: {
        title: 'Wiederholen, wenn es zählt',
        text: 'Die App merkt sich, was dir schwerfällt, und fragt es genau dann wieder ab, bevor du es vergisst.',
      },
      speed: {
        title: 'Sicher heißt auch schnell',
        text: 'Als gemeistert gilt etwas erst, wenn du es richtig und ohne langes Überlegen erkennst.',
      },
    },
    installTitle: 'Als App installieren',
    installIntro: 'Installiert läuft Ohrwerk wie eine normale App, auch offline.',
    installIphone: 'iPhone: In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“ wählen.',
    installMac:
      'Mac: In Chrome auf das Installieren-Symbol in der Adressleiste klicken, in Safari „Ablage“ → „Zum Dock hinzufügen“.',
    installNote:
      'Wichtig für Safari: Installiert bleiben deine Daten dauerhaft gespeichert. Im normalen Browser-Tab kann Safari sie nach einigen Tagen ohne Nutzung löschen.',
    settingsCta: 'Darstellung anpassen',
    installedHint: 'Ohrwerk läuft als installierte App.',
  },
  settings: {
    title: 'Einstellungen',
    intro: 'Deine Einstellungen werden nur auf diesem Gerät gespeichert.',
    appearance: 'Darstellung',
    theme: {
      label: 'Farbschema',
      dark: 'Dunkel',
      light: 'Hell',
      system: 'System',
    },
    fontScale: {
      label: 'Textgröße',
      hint: 'Vergrößert alle Texte und Bedienelemente.',
    },
    reduceMotion: {
      label: 'Bewegung reduzieren',
      hint: 'Schaltet Animationen ab. Wenn aus, gilt die Einstellung deines Geräts.',
      systemActive:
        'Dein Gerät hat „Bewegung reduzieren“ aktiviert, deshalb sind Animationen bereits aus.',
    },
    reset: 'Darstellung zurücksetzen',
    resetDone: 'Darstellung zurückgesetzt.',
  },
  about: {
    title: 'Über Ohrwerk',
    intro:
      'Ohrwerk ist eine Gehörbildungs-App, die komplett in deinem Browser läuft. Es gibt keinen Server, kein Konto und kein Tracking.',
    privacyTitle: 'Deine Daten',
    privacy:
      'Alles, was du übst, bleibt auf diesem Gerät. Nichts wird übertragen. Später kannst du deine Daten als Datei sichern und auf ein anderes Gerät übertragen.',
    versionTitle: 'Version',
    version: 'Version {version} vom {date}',
    licensesTitle: 'Verwendete Software und Lizenzen',
    licensesIntro: 'Ohrwerk baut auf freier Software auf. Vielen Dank an alle, die sie entwickeln.',
    assetsTitle: 'Klänge und Grafiken',
    assetsIcon: 'App-Symbol: eigene Gestaltung für Ohrwerk.',
    assetsIcons: 'Symbole in der Oberfläche: Lucide (ISC-Lizenz).',
    assetsFonts: 'Schrift: die Systemschrift deines Geräts, es werden keine Schriften geladen.',
    designLink: 'Gestaltung und Bedienelemente ansehen',
  },
  design: {
    title: 'Gestaltung',
    intro:
      'Übersicht der Bedienelemente und Farben. Hier siehst du, wie Ohrwerk aussieht und sich bedienen lässt.',
    colors: 'Farben',
    buttons: 'Schaltflächen',
    controls: 'Bedienelemente',
    feedback: 'Rückmeldungen',
    progress: 'Fortschritt',
    keyboard: 'Tastatur',
    sampleSelect: 'Beispielauswahl',
    sampleOptions: { a: 'Erste Möglichkeit', b: 'Zweite Möglichkeit', c: 'Dritte Möglichkeit' },
    sampleSwitch: 'Beispielschalter',
    sampleSlider: 'Beispielregler',
    sampleSegmented: 'Beispielauswahl mit Segmenten',
    openDialog: 'Dialog öffnen',
    dialogTitle: 'Beispieldialog',
    dialogText: 'Dialoge schließt du mit Esc, mit dem Schließen-Knopf oder per Klick daneben.',
    showToast: 'Hinweis anzeigen',
    toastText: 'Das ist ein dezenter Hinweis.',
    correct: 'Richtig',
    wrong: 'Leider falsch',
    hint: 'Hinweis',
    progressLabel: 'Beispielfortschritt',
    primary: 'Primär',
    secondary: 'Sekundär',
    ghost: 'Dezent',
    danger: 'Achtung',
    disabled: 'Deaktiviert',
    iconLabel: 'Abspielen',
  },
  notFound: {
    title: 'Seite nicht gefunden',
    text: 'Diese Seite gibt es nicht. Vielleicht hat sich die Adresse geändert.',
    back: 'Zur Startseite',
  },
  shortcuts: {
    title: 'Tastenkürzel',
    open: 'Tastenkürzel anzeigen',
    help: 'Diese Übersicht öffnen',
    close: 'Dialog oder Menü schließen',
    focusNext: 'Zum nächsten Bedienelement',
    focusPrev: 'Zum vorherigen Bedienelement',
    activate: 'Schaltfläche auslösen',
    arrows: 'Auswahl in Segmenten und Reglern ändern',
    note: 'Mit den Übungen kommen weitere Kürzel dazu, zum Beispiel Leertaste zum Abspielen.',
  },
  pwa: {
    offlineReady: 'Ohrwerk ist jetzt auch offline verfügbar.',
    updateAvailable: 'Eine neue Version ist verfügbar.',
    reload: 'Neu laden',
  },
  common: {
    close: 'Schließen',
    dismiss: 'Hinweis schließen',
    notifications: 'Hinweise',
    percent: '{value} %',
  },
} as const;

type Widen<T> = { -readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

/** Struktur, die jede Übersetzung erfüllen muss. */
export type Messages = Widen<typeof de>;
