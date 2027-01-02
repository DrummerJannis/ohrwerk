import { createHashRouter } from 'react-router';
import { AppLayout } from './ui/layout/AppLayout';
import { installNavigation } from './ui/motion/navigation';
import { PageFallback } from './ui/layout/PageFallback';
import type { RouteHandle } from './ui/layout/route-handle';

/**
 * Hash-Routing (D-003): funktioniert auf GitHub Pages, offline und als installierte App.
 * Alle Seiten werden erst bei Bedarf geladen (auch die Startseite: sie braucht Kursdaten
 * und Datenbank). Die pfadlose Zwischenroute zeigt beim allerersten Aufruf einer Seite das
 * Layout samt Platzhalter statt einer leeren Seite. Seiten mit Daten oben holen diese vor dem
 * Wechsel (D-189); der Loader lädt dafür sein eigenes kleines Modul, parallel zur Seite.
 */
/** Verlauf, Übergänge und Scrollstellen wie in iOS hängen sich vor dem Router ein (D-181). */
export const { router } = installNavigation(() =>
  createHashRouter([
    {
      path: '/',
      Component: AppLayout,
      children: [
        {
          HydrateFallback: PageFallback,
          children: [
            {
              index: true,
              handle: { quiet: true } satisfies RouteHandle,
              loader: async (args) => (await import('./pages/start-data')).startLoader(args),
              lazy: async () => ({ Component: (await import('./pages/StartPage')).StartPage }),
            },
            {
              path: 'training',
              handle: { focus: true } satisfies RouteHandle,
              loader: async (args) => (await import('./pages/training-data')).trainingLoader(args),
              lazy: async () => ({
                Component: (await import('./pages/TrainingPage')).TrainingPage,
              }),
            },
            {
              path: 'lernen',
              handle: { wide: true, quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/learn/LearnPage')).LearnPage,
              }),
            },
            {
              path: 'lernen/einstufung',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/learn/PlacementPage')).PlacementPage,
              }),
            },
            {
              path: 'lernen/:courseId',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/learn/CoursePage')).CoursePage,
              }),
            },
            {
              path: 'lernen/:courseId/:unitSlug',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/learn/BookletPage')).BookletPage,
              }),
            },
            {
              path: 'lernen/:courseId/:unitSlug/:lessonId',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/learn/LessonPage')).LessonPage,
              }),
            },
            {
              path: 'ueben',
              handle: { quiet: true } satisfies RouteHandle,
              loader: async (args) =>
                (await import('./pages/practice/practice-data')).practiceLoader(args),
              lazy: async () => ({
                Component: (await import('./pages/practice/PracticePage')).PracticePage,
              }),
            },
            {
              path: 'ueben/intervalle',
              lazy: async () => ({
                Component: (await import('./pages/practice/IntervalPracticePage'))
                  .IntervalPracticePage,
              }),
            },
            {
              path: 'ueben/sitzung',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/practice/PracticeSessionPage'))
                  .PracticeSessionPage,
              }),
            },
            {
              path: 'ueben/pruefung',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/practice/ExamPage')).ExamPage,
              }),
            },
            {
              path: 'ueben/eigene/:id',
              loader: async (args) =>
                (await import('./pages/practice/practice-data')).customExerciseLoader(args),
              lazy: async () => ({
                Component: (await import('./pages/practice/CustomEditorPage')).CustomEditorPage,
              }),
            },
            {
              path: 'ueben/eigene/:id/start',
              handle: { focus: true } satisfies RouteHandle,
              loader: async (args) =>
                (await import('./pages/practice/practice-data')).customExerciseLoader(args),
              lazy: async () => ({
                Component: (await import('./pages/practice/CustomSessionPage')).CustomSessionPage,
              }),
            },
            {
              path: 'ueben/kontrast',
              handle: { focus: true } satisfies RouteHandle,
              loader: async (args) =>
                (await import('./pages/practice/practice-data')).contrastLoader(args),
              lazy: async () => ({
                Component: (await import('./pages/practice/ContrastPage')).ContrastPage,
              }),
            },
            {
              path: 'ueben/nebenbei',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/practice/ListenPage')).ListenPage,
              }),
            },
            {
              path: 'ueben/lieder',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongbookPage')).SongbookPage,
              }),
            },
            {
              path: 'ueben/lieder/falscher-ton',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/WrongNotePage')).WrongNotePage,
              }),
            },
            {
              path: 'ueben/lieder/stufen',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongDegreesPage')).SongDegreesPage,
              }),
            },
            {
              path: 'ueben/lieder/grundton',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongTonicPage')).SongTonicPage,
              }),
            },
            {
              path: 'ueben/lieder/intervall',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongIntervalPage')).SongIntervalPage,
              }),
            },
            {
              path: 'ueben/lieder/welches-lied',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongWhichPage')).SongWhichPage,
              }),
            },
            {
              path: 'ueben/lieder/rhythmus',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongRhythmPage')).SongRhythmPage,
              }),
            },
            {
              path: 'ueben/lieder/:id',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongPage')).SongPage,
              }),
            },
            {
              path: 'ueben/lieder/:id/akkorde/im-takt',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/TimedChordPage')).TimedChordPage,
              }),
            },
            {
              path: 'ueben/lieder/:id/akkorde/:mode',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/ChordTrainerPage')).ChordTrainerPage,
              }),
            },
            {
              path: 'ueben/lieder/:id/singen/:mode',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongSingPage')).SongSingPage,
              }),
            },
            {
              path: 'ueben/lieder/:id/:mode',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/songbook/SongTrainerPage')).SongTrainerPage,
              }),
            },
            {
              path: 'ueben/heraushoeren',
              lazy: async () => ({
                Component: (await import('./pages/transcribe/TranscribePage')).TranscribePage,
              }),
            },
            {
              path: 'ueben/heraushoeren/:id',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/transcribe/RecordingPage')).RecordingPage,
              }),
            },
            {
              path: 'ueben/improvisieren',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/improvise/ImprovisePage')).ImprovisePage,
              }),
            },
            {
              path: 'ueben/echo',
              handle: { focus: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/echo/EchoPage')).EchoPage,
              }),
            },
            {
              path: 'ueben/klaenge',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/library/LibraryPage')).LibraryPage,
              }),
            },
            {
              path: 'ueben/klaenge/:bereich',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/library/LibraryAreaPage')).LibraryAreaPage,
              }),
            },
            {
              path: 'ueben/hoerschwelle',
              loader: async (args) =>
                (await import('./pages/practice/threshold-data')).thresholdLoader(args),
              lazy: async () => ({
                Component: (await import('./pages/practice/ThresholdPage')).ThresholdPage,
              }),
            },
            {
              path: 'ueben/stimmumfang',
              lazy: async () => ({
                Component: (await import('./pages/practice/VoiceRangePage')).VoiceRangePage,
              }),
            },
            {
              path: 'ueben/eselsbruecken',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/practice/MnemonicsPage')).MnemonicsPage,
              }),
            },
            {
              path: 'suche',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({ Component: (await import('./pages/SearchPage')).SearchPage }),
            },
            {
              path: 'statistik',
              handle: { quiet: true } satisfies RouteHandle,
              loader: async (args) => (await import('./pages/stats/stats-data')).statsLoader(args),
              lazy: async () => ({ Component: (await import('./pages/StatsPage')).StatsPage }),
            },
            {
              path: 'einstellungen',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/SettingsPage')).SettingsPage,
              }),
            },
            {
              path: 'sound-check',
              handle: { wide: true } satisfies RouteHandle,
              lazy: async () => ({
                Component: (await import('./pages/sound-check/SoundCheckPage')).SoundCheckPage,
              }),
            },
            {
              path: 'ueber',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({ Component: (await import('./pages/AboutPage')).AboutPage }),
            },
            {
              path: 'gestaltung',
              handle: { quiet: true } satisfies RouteHandle,
              lazy: async () => ({ Component: (await import('./pages/DesignPage')).DesignPage }),
            },
            {
              path: '*',
              lazy: async () => ({
                Component: (await import('./pages/NotFoundPage')).NotFoundPage,
              }),
            },
          ],
        },
      ],
    },
  ]),
);
