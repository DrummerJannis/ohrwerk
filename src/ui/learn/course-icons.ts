import {
  ArrowUpDown,
  AudioWaveform,
  Award,
  Blend,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Crosshair,
  Drum,
  GraduationCap,
  Headphones,
  Layers,
  ListMusic,
  ListOrdered,
  Mic,
  Music2,
  Piano,
  type LucideIcon,
} from 'lucide-react';
import { glyphMode, keyMode, type PlateMode } from '@/ui/figures/chladni';

/** Ein Symbol je Kurs: macht die Kursliste und den Lernpfad auf einen Blick unterscheidbar. */
const ICONS: Record<string, LucideIcon> = {
  intervals: ArrowUpDown,
  pitch: AudioWaveform,
  absolute: Crosshair,
  theory: BookOpen,
  chords: Layers,
  scales: ChartNoAxesColumnIncreasing,
  degrees: ListOrdered,
  harmony: Blend,
  'by-ear': Piano,
  rhythm: Drum,
  melody: Music2,
  singing: Mic,
  pruefung: Award,
  polyphony: ListMusic,
  engineering: Headphones,
};

/** Reihenfolge der Kurse für ihre Klangfiguren: jeder Kurs eine eigene, gut unterscheidbare. */
const ORDER = Object.keys(ICONS);

/** Die Klangfigur eines Kurses (D-180), dieselbe in der Kursliste, am Start und im Kurskopf. */
export function courseMode(courseId: string): PlateMode {
  const index = ORDER.indexOf(courseId);
  return index >= 0 ? glyphMode(index) : keyMode(courseId);
}

export function courseIcon(courseId: string): LucideIcon {
  return ICONS[courseId] ?? GraduationCap;
}
