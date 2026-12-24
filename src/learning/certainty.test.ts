import { describe, expect, it } from 'vitest';
import type { Evaluation, ItemKey } from '@/exercises/types';
import {
  certaintyOf,
  certaintyShare,
  hesitationAllowance,
  judgeDecision,
  WAVER_WEIGHT,
} from './certainty';
import { confusionMatrix, confusionPairs, contrastPairs, type ConfusionEvent } from './confusion';
import { ratingFor } from './srs/srs';

describe('Sicherheit aus Umentscheidungen (D-137)', () => {
  it('lange Antworten vertragen mehr Korrekturen', () => {
    expect(hesitationAllowance(1)).toBe(1);
    expect(hesitationAllowance(4)).toBe(1);
    expect(hesitationAllowance(6)).toBe(2);
    expect(hesitationAllowance(8)).toBe(2);
    expect(hesitationAllowance(16)).toBe(4);
  });

  it('ordnet Umentscheidungen ein: sicher, kurz umentschieden, unsicher', () => {
    expect(certaintyOf(0, 1)).toBe('sure');
    expect(certaintyOf(1, 1)).toBe('hesitant');
    expect(certaintyOf(2, 1)).toBe('unsure');
    expect(certaintyOf(2, 8)).toBe('hesitant');
    expect(certaintyOf(3, 8)).toBe('unsure');
    expect(certaintyOf(0, 16)).toBe('sure');
  });

  it('verworfene Antworten: Schwanken und „hattest du schon“', () => {
    // Eine Frage mit richtiger Antwort 7; jede andere Zahl n wäre die Karte „k:n“.
    const expected: ItemKey = 'k:7';
    const evaluate = (answer: unknown): Evaluation =>
      answer === 7
        ? { correct: true, score: 1 }
        : { correct: false, score: 0, confusion: { expected, given: `k:${String(answer)}` } };

    // Erst 4, dann 5, dann richtig: zweimal geschwankt, am Ende richtig.
    const right = judgeDecision({ changes: 2, parts: 1, abandoned: [4, 5] }, evaluate(7), evaluate);
    expect(right.certainty).toBe('unsure');
    expect(right.hadRight).toBe(false);
    expect(right.wavered).toEqual([
      { expected, given: 'k:4' },
      { expected, given: 'k:5' },
    ]);

    // Erst richtig, dann zur 5 gewechselt: falsch, aber die richtige Antwort war schon da.
    // Die endgültige 5 ist eine echte Verwechslung und zählt nicht noch einmal als Schwanken.
    const wrong = judgeDecision({ changes: 2, parts: 1, abandoned: [7, 5] }, evaluate(5), evaluate);
    expect(wrong.hadRight).toBe(true);
    expect(wrong.wavered).toEqual([]);

    // Dieselbe falsche Antwort zweimal verworfen: nur ein Schwanken.
    const twice = judgeDecision(
      { changes: 3, parts: 1, abandoned: [4, 4, 5] },
      evaluate(7),
      evaluate,
    );
    expect(twice.wavered.map((w) => w.given)).toEqual(['k:4', 'k:5']);
  });

  it('Anteil sicherer Treffer zählt nur gemessene erste Versuche', () => {
    expect(
      certaintyShare([
        { correct: true, retry: false, certainty: 'sure' },
        { correct: true, retry: false, certainty: 'hesitant' },
        { correct: true, retry: false, certainty: 'unsure' },
        { correct: true, retry: true, certainty: 'sure' },
        { correct: false, retry: false, certainty: 'sure' },
        { correct: true, retry: false },
      ]),
    ).toEqual({ correct: 3, sure: 1 });
  });
});

describe('Bewertung für die Wiederholung', () => {
  const base = { correct: true, rtMs: 500, thresholdMs: 4000, helps: 0, replays: 0 };

  it('viel Hin und Her macht einen schnellen Treffer zu „schwer“', () => {
    expect(ratingFor(base)).toBe('easy');
    expect(ratingFor({ ...base, certainty: 'sure' })).toBe('easy');
    expect(ratingFor({ ...base, certainty: 'hesitant' })).toBe('good');
    expect(ratingFor({ ...base, certainty: 'unsure' })).toBe('hard');
    expect(ratingFor({ ...base, correct: false, certainty: 'unsure' })).toBe('again');
  });
});

describe('Schwanken als leichte Verwechslung', () => {
  const NOW = Date.UTC(2026, 11, 24);
  const waver = (given: string): ConfusionEvent => ({
    at: NOW,
    exercise: 'interval.play',
    expected: 'intplay:r5:up',
    given,
    light: true,
  });

  it('zählt halb, getrennt gezählt und nicht in der Heatmap', () => {
    const events = [waver('intplay:r4:up'), waver('intplay:r4:up')];
    const [pair] = confusionPairs(events, NOW);
    expect(pair?.score).toBeCloseTo(2 * WAVER_WEIGHT);
    expect(pair?.count).toBe(0);
    expect(pair?.wavers).toBe(2);
    expect(confusionMatrix(events, NOW).size).toBe(0);
  });

  it('dreimal geschwankt reicht für einen Kontrast-Drill', () => {
    expect(contrastPairs([waver('intplay:r4:up'), waver('intplay:r4:up')], NOW)).toHaveLength(0);
    expect(
      contrastPairs([waver('intplay:r4:up'), waver('intplay:r4:up'), waver('intplay:r4:up')], NOW),
    ).toHaveLength(1);
  });
});
