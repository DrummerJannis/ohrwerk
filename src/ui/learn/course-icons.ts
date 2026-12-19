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

export function courseIcon(courseId: string): LucideIcon {
  return ICONS[courseId] ?? GraduationCap;
}
