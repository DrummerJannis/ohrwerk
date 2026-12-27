import { beforeEach, describe, expect, it } from 'vitest';
import {
  clampA4Setting,
  clampFontScale,
  clampVolume,
  currentSettings,
  DEFAULT_SETTINGS,
  sanitizePracticeDays,
  sanitizePracticeTime,
  sanitizeSettings,
  sanitizeVoiceRange,
  SETTINGS_STORAGE_KEY,
  SETTINGS_VERSION,
  useSettings,
} from './settings-store';

describe('Einstellungen', () => {
  beforeEach(() => {
    useSettings.setState({ ...DEFAULT_SETTINGS });
  });

  it('startet mit dunklem Theme und deutschen Namen', () => {
    const s = useSettings.getState();
    expect(s.theme).toBe('dark');
    expect(s.noteNaming).toBe('de');
    expect(s.octaveNotation).toBe('helmholtz');
    expect(s.a4).toBe(440);
  });

  it('speichert Änderungen in localStorage', () => {
    useSettings.getState().setTheme('light');
    useSettings.getState().setFontScale(1.2);
    useSettings.getState().setNoteNaming('intl');
    useSettings.getState().setA4(443);
    useSettings.getState().setVolume('metronome', 0.333);
    const stored = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}') as {
      state: Record<string, unknown>;
      version: number;
    };
    expect(stored.version).toBe(SETTINGS_VERSION);
    expect(stored.state).toMatchObject({
      theme: 'light',
      fontScale: 1.2,
      reduceMotion: false,
      noteNaming: 'intl',
      a4: 443,
      volumes: { music: 0.85, metronome: 0.33, feedback: 0.6 },
    });
    expect(Object.keys(stored.state).sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
  });

  it('begrenzt Zahlenwerte', () => {
    expect(clampFontScale(1.234)).toBe(1.2);
    expect(clampFontScale(3)).toBe(1.5);
    expect(clampFontScale(0.2)).toBe(1);
    expect(clampFontScale(Number.NaN)).toBe(1);
    expect(clampA4Setting(400)).toBe(415);
    expect(clampA4Setting(500)).toBe(466);
    expect(clampA4Setting(441.6)).toBe(442);
    expect(clampA4Setting(Number.NaN)).toBe(440);
    expect(clampVolume(1.5)).toBe(1);
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume(Number.POSITIVE_INFINITY)).toBe(0.8);
  });

  it('verwirft ungültige gespeicherte Werte', () => {
    expect(
      sanitizeSettings({
        theme: 'pink',
        fontScale: '2',
        reduceMotion: 1,
        noteNaming: 'klingonisch',
        octaveNotation: 7,
        intervalNames: null,
        a4: 'hoch',
        volumes: { music: 'laut', metronome: 2 },
        defaultVoice: 'theremin',
        dailyMinutes: 7,
        degreeNames: 'hieroglyphen',
        minorSolfege: 'ti',
        harmonyNames: 'tarot',
      }),
    ).toEqual({ ...DEFAULT_SETTINGS, volumes: { ...DEFAULT_SETTINGS.volumes, metronome: 1 } });
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('übernimmt alte Einstellungen (Version 1) und ergänzt neue Felder', () => {
    expect(sanitizeSettings({ theme: 'system', fontScale: 1.4, reduceMotion: true })).toEqual({
      ...DEFAULT_SETTINGS,
      theme: 'system',
      fontScale: 1.4,
      reduceMotion: true,
    });
  });

  it('Tonstufen-Anzeige: Standard Zahlen und do-basiertes Moll, umschaltbar', () => {
    expect(useSettings.getState().degreeNames).toBe('numbers');
    expect(useSettings.getState().minorSolfege).toBe('do');
    useSettings.getState().setDegreeNames('solfege');
    useSettings.getState().setMinorSolfege('la');
    expect(useSettings.getState()).toMatchObject({ degreeNames: 'solfege', minorSolfege: 'la' });
    expect(sanitizeSettings({ degreeNames: 'notes', minorSolfege: 'la' })).toMatchObject({
      degreeNames: 'notes',
      minorSolfege: 'la',
    });
  });

  it('Harmonik-Anzeige: Standard Stufen, umschaltbar auf Funktionen', () => {
    expect(useSettings.getState().harmonyNames).toBe('roman');
    useSettings.getState().setHarmonyNames('functions');
    expect(useSettings.getState().harmonyNames).toBe('functions');
    expect(sanitizeSettings({ harmonyNames: 'functions' }).harmonyNames).toBe('functions');
  });

  it('setzt Darstellung und Klang getrennt zurück', () => {
    const s = useSettings.getState();
    s.setTheme('system');
    s.setReduceMotion(true);
    s.setNoteNaming('solfege');
    s.setA4(415);
    s.setDefaultVoice('organ');
    useSettings.getState().resetAppearance();
    expect(useSettings.getState().theme).toBe('dark');
    expect(useSettings.getState().noteNaming).toBe('solfege');
    expect(useSettings.getState().a4).toBe(415);
    useSettings.getState().resetSound();
    expect(useSettings.getState().a4).toBe(440);
    expect(useSettings.getState().defaultVoice).toBe('piano');
    expect(useSettings.getState().noteNaming).toBe('solfege');
  });

  it('speichert Tagesziel und „Automatisch weiter“ und übernimmt Backups', () => {
    const s = useSettings.getState();
    expect(s.dailyGoal).toBe(2);
    expect(s.autoAdvance).toBe(true);
    s.setDailyGoal(5);
    s.setAutoAdvance(false);
    expect(useSettings.getState()).toMatchObject({ dailyGoal: 5, autoAdvance: false });
    expect(sanitizeSettings({ dailyGoal: 4, autoAdvance: 'ja' })).toMatchObject({
      dailyGoal: 2,
      autoAdvance: true,
    });
    useSettings.getState().replaceAll({ theme: 'light', dailyGoal: 3, a4: 9999 });
    expect(useSettings.getState()).toMatchObject({ theme: 'light', dailyGoal: 3, a4: 466 });
    expect(currentSettings()).not.toHaveProperty('setTheme');
  });

  it('Tipp-Latenz je Eingabeart: speichern, begrenzen, löschen, aus alten Daten ergänzen', () => {
    const s = useSettings.getState();
    expect(s.tapLatency).toEqual({});
    s.setTapLatency('touch', 41.6);
    s.setTapLatency('keyboard', 9999);
    expect(useSettings.getState().tapLatency).toEqual({ touch: 42, keyboard: 250 });
    useSettings.getState().setTapLatency('touch', null);
    expect(useSettings.getState().tapLatency).toEqual({ keyboard: 250 });
    expect(currentSettings().tapLatency).toEqual({ keyboard: 250 });
    expect(
      sanitizeSettings({ tapLatency: { touch: 30, pedal: 5, mouse: 'x' } }).tapLatency,
    ).toEqual({
      touch: 30,
    });
    expect(sanitizeSettings({ theme: 'light' }).tapLatency).toEqual({});
  });

  it('Singen: Stimmumfang prüfen, Toleranz und Oktave speichern, alte Daten ergänzen', () => {
    expect(sanitizeVoiceRange({ low: 48, high: 67 })).toEqual({ low: 48, high: 67 });
    expect(sanitizeVoiceRange({ low: 48, high: 54 })).toBeNull();
    expect(sanitizeVoiceRange({ low: 48.5, high: 67 })).toBeNull();
    expect(sanitizeVoiceRange({ low: 10, high: 67 })).toBeNull();
    expect(sanitizeVoiceRange({ low: 60, high: 100 })).toBeNull();
    expect(sanitizeVoiceRange('48-67')).toBeNull();
    expect(sanitizeVoiceRange(null)).toBeNull();

    const s = useSettings.getState();
    expect(s.voiceRange).toBeNull();
    expect(s.singTolerance).toBe(50);
    expect(s.singOctave).toBe(true);
    expect(s.singInDaily).toBe(true);
    s.setVoiceRange({ low: 43, high: 64 });
    s.setSingTolerance(25);
    s.setSingOctave(false);
    s.setSingInDaily(false);
    expect(currentSettings()).toMatchObject({
      voiceRange: { low: 43, high: 64 },
      singTolerance: 25,
      singOctave: false,
      singInDaily: false,
    });
    useSettings.getState().setVoiceRange({ low: 60, high: 62 });
    expect(useSettings.getState().voiceRange).toBeNull();

    expect(sanitizeSettings({ singTolerance: 30, singOctave: 'ja', singInDaily: 1 })).toMatchObject(
      {
        voiceRange: null,
        singTolerance: 50,
        singOctave: true,
        singInDaily: true,
      },
    );
  });

  it('Tagestraining: Notenwerte und Pausen sind anfangs aus, Kurse und Themen umschaltbar', () => {
    // Auch wer schon Einstellungen hat (ältere Version), bekommt den Standard dazu.
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      dailyExcludedCourses: [],
      dailyExcludedTopics: ['theory.rhythm'],
    });
    expect(
      sanitizeSettings({
        dailyExcludedCourses: ['rhythm', 'rhythm', 3, ''],
        dailyExcludedTopics: 'theory.rhythm',
      }),
    ).toMatchObject({ dailyExcludedCourses: ['rhythm'], dailyExcludedTopics: ['theory.rhythm'] });
    // Wer Notenwerte wieder aufgenommen hat, behält das.
    expect(sanitizeSettings({ dailyExcludedTopics: [] }).dailyExcludedTopics).toEqual([]);

    const s = useSettings.getState();
    s.setDailyCourse('singing', false);
    s.setDailyCourse('singing', false);
    s.setDailyCourse('rhythm', false);
    s.setDailyTopic('theory.rhythm', true);
    s.setDailyTopic('theory.keys', false);
    expect(currentSettings()).toMatchObject({
      dailyExcludedCourses: ['singing', 'rhythm'],
      dailyExcludedTopics: ['theory.keys'],
    });
    useSettings.getState().setDailyCourse('singing', true);
    expect(useSettings.getState().dailyExcludedCourses).toEqual(['rhythm']);
  });

  it('Lernhilfen: Lösung vorspielen, Ansage und „Heute fürs Ohr“ sind an, alte Daten ergänzt', () => {
    const old = sanitizeSettings({ theme: 'light', haptics: false });
    expect(old.replaySolution).toBe(true);
    expect(old.listenSpeak).toBe(true);
    expect(old.dailyHelpers).toBe(true);
    expect(old.practiceTime).toBeNull();
    expect(old.practiceDays).toEqual([0, 1, 2, 3, 4, 5, 6]);
    useSettings.getState().setReplaySolution(false);
    useSettings.getState().setDailyHelpers(false);
    expect(currentSettings().replaySolution).toBe(false);
    expect(currentSettings().dailyHelpers).toBe(false);
  });

  it('Übungszeit: nur gültige Uhrzeiten und Wochentage', () => {
    expect(sanitizePracticeTime('19:30')).toBe('19:30');
    expect(sanitizePracticeTime('07:05')).toBe('07:05');
    expect(sanitizePracticeTime('24:00')).toBeNull();
    expect(sanitizePracticeTime('7:30')).toBeNull();
    expect(sanitizePracticeTime(1930)).toBeNull();
    expect(sanitizePracticeDays([4, 0, 4, 9, -1, 2.5, 'x'])).toEqual([0, 4]);
    expect(sanitizePracticeDays([])).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(sanitizePracticeDays('Montag')).toEqual([0, 1, 2, 3, 4, 5, 6]);
    useSettings.getState().setPracticeTime('20:15');
    useSettings.getState().setPracticeDays([6, 1]);
    expect(currentSettings().practiceTime).toBe('20:15');
    expect(currentSettings().practiceDays).toEqual([1, 6]);
    useSettings.getState().setPracticeTime('99:99');
    expect(currentSettings().practiceTime).toBeNull();
  });

  it('Falscher Ton im Lied: anfangs deutlich und mit Begleitung, umschaltbar, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({ wrongNoteLevel: 'clear', wrongNoteChords: true });
    useSettings.getState().setWrongNoteLevel('subtle');
    useSettings.getState().setWrongNoteChords(false);
    expect(currentSettings()).toMatchObject({ wrongNoteLevel: 'subtle', wrongNoteChords: false });
    expect(sanitizeSettings({ wrongNoteLevel: 'leicht', wrongNoteChords: 'ja' })).toMatchObject({
      wrongNoteLevel: 'clear',
      wrongNoteChords: true,
    });
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      wrongNoteLevel: 'clear',
      wrongNoteChords: true,
    });
  });

  it('Stufen im Lied: anfangs Grundton, Terz und Quinte mit Begleitung, umschaltbar, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({ songDegreesLevel: 'triad', songDegreesChords: true });
    useSettings.getState().setSongDegreesLevel('all');
    useSettings.getState().setSongDegreesChords(false);
    expect(currentSettings()).toMatchObject({ songDegreesLevel: 'all', songDegreesChords: false });
    expect(sanitizeSettings({ songDegreesLevel: 'alle', songDegreesChords: 1 })).toMatchObject({
      songDegreesLevel: 'triad',
      songDegreesChords: true,
    });
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      songDegreesLevel: 'triad',
      songDegreesChords: true,
    });
  });

  it('Grundton im Lied: anfangs drei Töne ohne Begleitung, umschaltbar, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({ songTonicLevel: 'three', songTonicChords: false });
    useSettings.getState().setSongTonicLevel('five');
    useSettings.getState().setSongTonicChords(true);
    expect(currentSettings()).toMatchObject({ songTonicLevel: 'five', songTonicChords: true });
    expect(sanitizeSettings({ songTonicLevel: 'fuenf', songTonicChords: 'ja' })).toMatchObject({
      songTonicLevel: 'three',
      songTonicChords: false,
    });
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      songTonicLevel: 'three',
      songTonicChords: false,
    });
  });

  it('Noten zum Mitlesen: anfangs aus und mit Akkordnamen, umschaltbar, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({ songSheet: false, songSheetDegrees: false });
    useSettings.getState().setSongSheet(true);
    useSettings.getState().setSongSheetDegrees(true);
    expect(currentSettings()).toMatchObject({ songSheet: true, songSheetDegrees: true });
    expect(sanitizeSettings({ songSheet: 'ja', songSheetDegrees: 1 })).toMatchObject({
      songSheet: false,
      songSheetDegrees: false,
    });
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      songSheet: false,
      songSheetDegrees: false,
    });
  });

  it('Rhythmus im Lied: anfangs nur der Puls im Liedtempo, umschaltbar, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({ songRhythmSound: 'pulse', songRhythmTempo: 'song' });
    useSettings.getState().setSongRhythmSound('melody');
    useSettings.getState().setSongRhythmTempo('slower');
    expect(currentSettings()).toMatchObject({
      songRhythmSound: 'melody',
      songRhythmTempo: 'slower',
    });
    expect(sanitizeSettings({ songRhythmSound: 'laut', songRhythmTempo: 3 })).toMatchObject({
      songRhythmSound: 'pulse',
      songRhythmTempo: 'song',
    });
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      songRhythmSound: 'pulse',
      songRhythmTempo: 'song',
    });
  });

  it('Intervall im Lied: anfangs bis zur Terz ohne Begleitung, umschaltbar, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({
      songIntervalLevel: 'third',
      songIntervalChords: false,
    });
    useSettings.getState().setSongIntervalLevel('octave');
    useSettings.getState().setSongIntervalChords(true);
    expect(currentSettings()).toMatchObject({
      songIntervalLevel: 'octave',
      songIntervalChords: true,
    });
    expect(sanitizeSettings({ songIntervalLevel: 'none', songIntervalChords: 'ja' })).toMatchObject(
      { songIntervalLevel: 'third', songIntervalChords: false },
    );
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      songIntervalLevel: 'third',
      songIntervalChords: false,
    });
  });

  it('Welches Lied?: anfangs die Melodie vom Anfang, umschaltbar, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({ songWhichSound: 'melody', songWhichPlace: 'start' });
    useSettings.getState().setSongWhichSound('rhythm');
    useSettings.getState().setSongWhichPlace('middle');
    expect(currentSettings()).toMatchObject({ songWhichSound: 'rhythm', songWhichPlace: 'middle' });
    expect(sanitizeSettings({ songWhichSound: 'laut', songWhichPlace: 3 })).toMatchObject({
      songWhichSound: 'melody',
      songWhichPlace: 'start',
    });
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      songWhichSound: 'melody',
      songWhichPlace: 'start',
    });
  });

  it('Improvisieren: anfangs Pop in C, mittel, mit Akkordtönen und Schlagzeug, alte Daten ergänzt', () => {
    const start = {
      jamStyle: 'pop',
      jamKey: 'C',
      jamTempo: 'medium',
      jamHelp: 'chord',
      jamDrums: true,
    };
    expect(currentSettings()).toMatchObject(start);
    const s = useSettings.getState();
    s.setJamStyle('blues');
    s.setJamKey('Bb');
    s.setJamTempo('calm');
    s.setJamHelp('none');
    s.setJamDrums(false);
    expect(currentSettings()).toMatchObject({
      jamStyle: 'blues',
      jamKey: 'Bb',
      jamTempo: 'calm',
      jamHelp: 'none',
      jamDrums: false,
    });
    expect(
      sanitizeSettings({
        jamStyle: 'jazz',
        jamKey: 'H',
        jamTempo: 200,
        jamHelp: 1,
        jamDrums: 'ja',
      }),
    ).toMatchObject(start);
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject(start);
  });

  it('Echo: anfangs leicht mit gezeigten Tasten, alte Daten ergänzt', () => {
    expect(currentSettings()).toMatchObject({ echoLevel: 'easy', echoHelp: 'keys' });
    const s = useSettings.getState();
    s.setEchoLevel('hard');
    s.setEchoHelp('none');
    expect(currentSettings()).toMatchObject({ echoLevel: 'hard', echoHelp: 'none' });
    expect(sanitizeSettings({ echoLevel: 'extrem', echoHelp: true })).toMatchObject({
      echoLevel: 'easy',
      echoHelp: 'keys',
    });
    expect(sanitizeSettings({ theme: 'light' })).toMatchObject({
      echoLevel: 'easy',
      echoHelp: 'keys',
    });
  });
});
