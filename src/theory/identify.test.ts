import { describe, expect, it } from 'vitest';
import { CHORD_TYPES, chordPitchClasses, chordSymbol } from './chords';
import { identifyChord, intervalBetween, keysForNotes, type KeyMatch } from './identify';
import { keyName } from './keys';
import { chromaOf, midiOf } from './pitch';

const m = (...notes: string[]) => notes.map(midiOf);

/** Akkordsymbol wie in der Anzeige (deutsche Tonnamen), mit „(ohne 5)“ als Prüfhilfe. */
function symbol(...notes: string[]): string | null {
  const guess = identifyChord(m(...notes));
  if (!guess) return null;
  const text = chordSymbol(guess.root, guess.type, 'de', { bass: guess.bass });
  return guess.noFifth ? `${text} (ohne 5)` : text;
}

function keys(...notes: string[]): string[] {
  const found = keysForNotes(m(...notes));
  return found ? found.matches.map(label) : [];
}

function label(match: KeyMatch): string {
  switch (match.kind) {
    case 'diatonic':
      return `${keyName(match.major)}/${keyName(match.minor)}`;
    case 'leadingTone':
      return `${keyName(match.minor)} mit ${match.raised.join(',')}`;
    case 'near':
      return `${keyName(match.major)}/${keyName(match.minor)} bis auf ${match.outside}`;
  }
}

describe('identifyChord', () => {
  it('erkennt Dreiklänge in jeder Lage und Umkehrung', () => {
    expect(symbol('C4', 'E4', 'G4')).toBe('C');
    expect(symbol('E3', 'G3', 'C4')).toBe('C/E');
    expect(symbol('G3', 'C4', 'E4', 'C5')).toBe('C/G');
    expect(symbol('A3', 'C4', 'E4')).toBe('Am');
    expect(symbol('B3', 'D4', 'F4')).toBe('H°');
    expect(symbol('C4', 'E4', 'G#4')).toBe('C+');
  });

  it('schreibt Grundton und Bass so, wie der Akkord es braucht', () => {
    // Des-Dur statt Cis-Dur, cis-Moll statt des-Moll, B statt Ais (D-173).
    expect(symbol('C#4', 'F4', 'G#4')).toBe('Des');
    expect(symbol('C#4', 'E4', 'G#4')).toBe('Cism');
    expect(symbol('D4', 'F4', 'A#4')).toBe('B/D');
  });

  it('erkennt Septakkorde und Erweiterungen', () => {
    expect(symbol('G3', 'B3', 'D4', 'F4')).toBe('G7');
    expect(symbol('C4', 'E4', 'G4', 'B4')).toBe('Cmaj7');
    expect(symbol('D4', 'F4', 'A4', 'C5')).toBe('Dm7');
    expect(symbol('B3', 'D4', 'F4', 'A4')).toBe('Hm7♭5');
    expect(symbol('C4', 'E4', 'G4', 'A#4', 'D5')).toBe('C9');
    expect(symbol('C4', 'D4', 'E4', 'G4')).toBe('Cadd9');
  });

  it('deutet mehrdeutige Klänge nach dem Bass', () => {
    // Dieselben Töne: C6 mit c im Bass, Am7 mit a im Bass.
    expect(symbol('C4', 'E4', 'G4', 'A4')).toBe('C6');
    expect(symbol('A3', 'C4', 'E4', 'G4')).toBe('Am7');
    // Ohne Grundton im Bass gewinnt der einfachere Akkord, dann die Reihenfolge der Akkordarten.
    expect(symbol('E3', 'G3', 'A3', 'C4')).toBe('Am7/E');
    expect(symbol('C4', 'D4', 'G4')).toBe('Csus2');
    expect(symbol('G3', 'C4', 'D4')).toBe('Gsus4');
    // Symmetrische Akkorde: der Bass ist der Grundton.
    expect(symbol('E4', 'G#4', 'C5')).toBe('E+');
  });

  it('erkennt Septakkorde ohne Quinte, aber nur, wenn nichts anderes passt', () => {
    expect(symbol('C4', 'E4', 'A#4')).toBe('C7 (ohne 5)');
    expect(symbol('D3', 'C4', 'F4')).toBe('Dm7 (ohne 5)');
    expect(symbol('F3', 'A3', 'E4')).toBe('Fmaj7 (ohne 5)');
    // c – e – a ist vollständig a-Moll (Sextakkord), kein C6 ohne Quinte.
    expect(symbol('C4', 'E4', 'A4')).toBe('Am/C');
  });

  it('erkennt jeden Akkordtyp in Grundstellung, auf jedem Grundton', () => {
    for (const { id } of CHORD_TYPES) {
      for (const root of ['C', 'F#', 'Bb'] as const) {
        const chromas = chordPitchClasses(root, id).map(chromaOf);
        const base = chromas[0] ?? 0;
        // Grundton unten, alle anderen Töne darüber innerhalb von zwei Oktaven.
        const midis = chromas.map(
          (c) => 48 + base + ((c - base + 12) % 12) + (c === base ? 0 : 12),
        );
        const guess = identifyChord(midis);
        expect(guess, `${root} ${id}`).not.toBeNull();
        expect(chromaOf(guess?.root ?? 'C'), `${root} ${id}`).toBe(chromaOf(root));
        expect(guess?.type, `${root} ${id}`).toBe(id);
        expect(guess?.noFifth, `${root} ${id}`).toBe(false);
      }
    }
  });

  it('benennt jede Umkehrung mit genau den gespielten Tönen und dem richtigen Bass', () => {
    for (const { id } of CHORD_TYPES) {
      const chromas = chordPitchClasses('D', id).map(chromaOf);
      for (const bass of chromas) {
        const midis = chromas.map(
          (c) => 48 + bass + ((c - bass + 12) % 12) + (c === bass ? 0 : 12),
        );
        const guess = identifyChord(midis);
        expect(guess, `${id} über ${String(bass)}`).not.toBeNull();
        if (!guess) continue;
        expect(chromaOf(guess.bass)).toBe(bass);
        const heard = new Set(chordPitchClasses(guess.root, guess.type).map(chromaOf));
        if (guess.noFifth) heard.delete((chromaOf(guess.root) + 7) % 12);
        expect(
          [...heard].sort((a, b) => a - b),
          `${id} über ${String(bass)}`,
        ).toEqual([...new Set(chromas)].sort((a, b) => a - b));
      }
    }
  });

  it('gibt null für zu wenige Töne und für unbekannte Klänge', () => {
    expect(identifyChord([])).toBeNull();
    expect(symbol('C4', 'E4')).toBeNull();
    expect(symbol('C4', 'C5', 'E4', 'E5')).toBeNull();
    expect(symbol('C4', 'C#4', 'D4')).toBeNull();
    expect(symbol('C4', 'D4', 'E4')).toBeNull();
  });
});

describe('intervalBetween', () => {
  it('benennt zwei verschiedene Töne innerhalb einer Oktave', () => {
    expect(intervalBetween(m('C4', 'E4'))).toBe('g3');
    expect(intervalBetween(m('E4', 'C4'))).toBe('g3');
    expect(intervalBetween(m('C4', 'C5'))).toBe('r8');
    expect(intervalBetween(m('C4', 'F#4'))).toBe('tt');
  });

  it('gibt null für einen Ton, mehr als zwei Töne oder mehr als eine Oktave', () => {
    expect(intervalBetween(m('C4'))).toBeNull();
    expect(intervalBetween(m('C4', 'C4'))).toBeNull();
    expect(intervalBetween(m('C4', 'E4', 'G4'))).toBeNull();
    expect(intervalBetween(m('C4', 'D5'))).toBeNull();
  });
});

describe('keysForNotes', () => {
  it('wartet auf drei verschiedene Töne', () => {
    expect(keysForNotes([])).toBeNull();
    expect(keysForNotes(m('C4', 'D4', 'C5', 'D5'))).toBeNull();
    expect(keysForNotes(m('C4', 'D4', 'E4'))?.classes).toBe(3);
  });

  it('nennt Dur mit paralleler Moll, einfache Vorzeichen zuerst', () => {
    expect(keys('C4', 'D4', 'E4')).toEqual(['C-Dur/a-Moll', 'G-Dur/e-Moll', 'F-Dur/d-Moll']);
    expect(keys('C4', 'D4', 'E4', 'F4')).toEqual(['C-Dur/a-Moll', 'F-Dur/d-Moll']);
    expect(keys('C4', 'D4', 'E4', 'F4', 'B4')).toEqual(['C-Dur/a-Moll']);
    expect(keys('D4', 'E4', 'F#4', 'C#5')).toEqual(['D-Dur/h-Moll', 'A-Dur/fis-Moll']);
    // Enharmonisch passt auch H-Dur (cis, dis, gis, ais).
    expect(keys('Eb4', 'Bb4', 'Ab4', 'Db5')).toEqual([
      'As-Dur/f-Moll',
      'H-Dur/gis-Moll',
      'Des-Dur/b-Moll',
      'Fis-Dur/dis-Moll',
    ]);
  });

  it('stellt Tonarten nach vorn, deren Tonika-Dreiklang die Töne umspielen', () => {
    // a – c – e ist der Dreiklang von a-Moll (und C-Dur enthält c und e): C-Dur/a-Moll vor G-Dur/e-Moll.
    expect(keys('A4', 'C5', 'E5', 'D5')[0]).toBe('C-Dur/a-Moll');
    // g – h – d: G-Dur zuerst, obwohl C-Dur weniger Vorzeichen hat.
    expect(keys('G4', 'B4', 'D5', 'C5')).toEqual(['G-Dur/e-Moll', 'C-Dur/a-Moll']);
  });

  it('findet Moll mit Leitton, wenn keine Dur-Tonleiter passt', () => {
    // Enharmonisch auch cis-Moll mit his (= c) als Leitton, aber a-Moll umspielt den Dreiklang.
    expect(keys('A4', 'C5', 'E5', 'G#4')).toEqual(['a-Moll mit G#', 'cis-Moll mit B#']);
    expect(keys('A4', 'B4', 'C5', 'F#4', 'G#4')).toEqual(['a-Moll mit F#,G#', 'cis-Moll mit B#']);
    // f-Moll passt auch (e als Leitton, es als natürliche 7. Stufe), umspielt aber nur c.
    expect(keys('E4', 'G4', 'D#4', 'C5')).toEqual(['e-Moll mit D#', 'f-Moll mit E']);
  });

  it('verlangt für Moll den Leitton: die erhöhte 6. allein reicht nicht', () => {
    // a – h – c – d – fis: dorisch gefärbt, ohne gis. Das ist G-Dur/e-Moll, nicht a-Moll mit fis.
    expect(keys('A4', 'B4', 'C5', 'D5', 'F#4')).toEqual(['G-Dur/e-Moll']);
  });

  it('nennt ab vier Tönen die Tonarten, in die alle bis auf einen passen', () => {
    // b und h zusammen passen in keine Dur-Tonleiter und in kein Moll mit Leitton.
    expect(keys('C4', 'E4', 'G4', 'A#4', 'B4')).toEqual([
      'C-Dur/a-Moll bis auf Bb',
      'G-Dur/e-Moll bis auf Bb',
      'F-Dur/d-Moll bis auf B',
    ]);
  });

  it('findet für drei verschiedene Töne immer eine Tonart', () => {
    // Auch Halbtonhaufen: c – cis – d passt zu d-Moll mit Leitton cis.
    expect(keys('C4', 'C#4', 'D4')[0]).toBe('d-Moll mit C#');
    for (let a = 0; a < 12; a++) {
      for (let b = a + 1; b < 12; b++) {
        for (let c = b + 1; c < 12; c++) {
          expect(keysForNotes([60 + a, 60 + b, 60 + c])?.matches.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('zählt jede Tonklasse einmal, egal in welcher Oktave', () => {
    expect(keys('C3', 'D5', 'E4', 'C6')).toEqual(keys('C4', 'D4', 'E4'));
  });
});
