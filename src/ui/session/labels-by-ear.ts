import { t } from '@/content/i18n';
import { parseBassItem, type BassQuestion, type BassSetId } from '@/exercises/by-ear/bass';
import { parseChordsItem, type ChordsQuestion, type PlayTemplate } from '@/exercises/by-ear/chords';
import { isHandsAnswer, parseMelodyItem, type MelodyQuestion } from '@/exercises/by-ear/melody';
import { chordChanges, requireSong } from '@/exercises/by-ear/songs';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import { tokenChord } from '@/generators/progression';
import type { Mode } from '@/theory/keys';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

export interface ByEarHelpers {
  /** Stufen nach Einstellung, z. B. „I – IV – V“. */
  chordList: (mode: Mode, tokens: readonly string[]) => string;
  /** Name einer Akkordfolge, z. B. „I – V – vi – IV“ oder „ii–V–I“. */
  templateLabel: (id: PlayTemplate) => string;
}

const songTitle = (id: string) => requireSong(id).def.title;

/** Beschriftungen von „Nach Gehör spielen“ (Phase 10). `null` = nicht zuständig. */
export function createByEarLabels(names: NoteNames, helpers: ByEarHelpers) {
  const notes = (pitches: readonly number[]) => pitches.map((p) => names.midi(p)).join(' – ');

  const item = (key: ItemKey): string | null => {
    const melody = parseMelodyItem(key);
    if (melody) {
      switch (melody.kind) {
        case 'penta':
          return t('session.items.melody', { count: melody.length });
        case 'major':
        case 'minor':
        case 'transpose':
          return t(`byEarQ.items.${melody.kind}`, { bars: melody.bars });
        case 'song':
        case 'songfull':
        case 'hands':
        case 'handslong':
          return t(`byEarQ.items.${melody.kind}`, { title: songTitle(melody.song) });
        case 'lead':
          return t('byEarQ.items.lead', { bars: melody.bars });
      }
    }
    const bass = parseBassItem(key);
    if (bass) {
      return t('byEarQ.items.bass', {
        chords: t(`byEarQ.sets.${bass.set satisfies BassSetId}`),
        count: bass.length,
      });
    }
    const chords = parseChordsItem(key);
    if (chords) {
      return chords.kind === 'song'
        ? t('byEarQ.items.chordsSong', { title: songTitle(chords.song) })
        : t('byEarQ.items.chordsProg', { name: helpers.templateLabel(chords.template) });
    }
    return null;
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    if (exercise === 'byEar.melody') {
      const mq = q as MelodyQuestion;
      const title = mq.song ? songTitle(mq.song) : '';
      const kind = parseMelodyItem(mq.item)?.kind;
      if (kind === 'hands' || kind === 'handslong') return t('byEarQ.prompts.hands', { title });
      if (kind === 'lead') return t('byEarQ.prompts.lead');
      if (kind === 'song' || kind === 'songfull') return t(`byEarQ.prompts.${kind}`, { title });
      if (mq.heard) return t('byEarQ.prompts.transpose', { key: names.key(mq.key) });
      return mq.notes.length === 2 ? t('session.prompts.melodyOne') : t('session.prompts.melody');
    }
    if (exercise === 'byEar.bass') return t('byEarQ.prompts.bass');
    if (exercise === 'byEar.chords') {
      const cq = q as ChordsQuestion;
      return cq.song
        ? t('byEarQ.prompts.chordsSong', { count: cq.tokens.length, title: songTitle(cq.song) })
        : t('byEarQ.prompts.chordsProg', { count: cq.tokens.length });
    }
    return null;
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    if (exercise === 'byEar.melody') {
      const mq = q as MelodyQuestion;
      if (mq.bass && mq.chords) {
        const tokens = chordChanges({ chords: mq.chords }).map((c) => c.token ?? 'I');
        return t('byEarQ.solutions.hands', {
          notes: notes(mq.notes),
          bass: notes(mq.bass),
          chords: helpers.chordList(mq.key.mode, tokens),
          key: names.key(mq.key),
        });
      }
      if (mq.heard) {
        return t('byEarQ.solutions.transpose', {
          from: names.key(mq.heard.key),
          key: names.key(mq.key),
          notes: notes(mq.notes),
        });
      }
      if (mq.degrees.length > 0) {
        return t('session.melodySolution', {
          degrees: mq.degrees.join(' – '),
          key: names.key(mq.key),
          notes: notes(mq.notes),
        });
      }
      return t('byEarQ.solutions.melody', { key: names.key(mq.key), notes: notes(mq.notes) });
    }
    if (exercise === 'byEar.bass') {
      const bq = q as BassQuestion;
      return t('byEarQ.solutions.bass', {
        chords: helpers.chordList('major', bq.tokens),
        key: names.key(bq.key),
        notes: notes(bq.bass),
      });
    }
    if (exercise === 'byEar.chords') {
      const cq = q as ChordsQuestion;
      const symbols = cq.tokens
        .map((token) => {
          const chord = tokenChord(cq.key, token);
          return names.chord(chord.root, chord.type);
        })
        .join(' – ');
      return t('byEarQ.solutions.chords', {
        symbols,
        chords: helpers.chordList(cq.key.mode, cq.tokens),
        key: names.key(cq.key),
      });
    }
    return null;
  };

  const answer = (exercise: ExerciseId, _q: BaseQuestion, a: unknown): string | null => {
    if (exercise === 'byEar.melody') {
      if (isHandsAnswer(a)) {
        return t('byEarQ.answers.hands', { melody: notes(a.melody), bass: notes(a.bass) });
      }
      return Array.isArray(a) ? notes(a as number[]) : '';
    }
    if (exercise === 'byEar.bass') return Array.isArray(a) ? notes(a as number[]) : '';
    if (exercise === 'byEar.chords') {
      if (!Array.isArray(a)) return '';
      return (a as unknown[])
        .map((c) => (Array.isArray(c) ? (c as number[]).map((m) => names.midi(m)).join(' ') : ''))
        .join(' | ');
    }
    return null;
  };

  return { item, prompt, solution, answer };
}
