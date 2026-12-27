import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DecisionResult } from '@/learning/certainty';
import { FeedbackPanel } from './FeedbackPanel';

function panel(correct: boolean, decision: DecisionResult | null) {
  return render(
    <FeedbackPanel
      correct={correct}
      partly={null}
      solution="reine Quinte"
      answer="reine Quarte"
      item="intplay:r5:up"
      willRetry={false}
      tempo={null}
      decision={decision}
      onHearYours={null}
      onHearCorrect={vi.fn()}
      onNext={vi.fn()}
    />,
  );
}

const decided = (over: Partial<DecisionResult>): DecisionResult => ({
  changes: 0,
  certainty: 'sure',
  wavered: [],
  hadRight: false,
  ...over,
});

const note = () => document.querySelector('[data-decision]');

describe('Rückmeldung: Umentscheidungen vor „Prüfen“ (D-137)', () => {
  it('ohne Umweg oder per Antippen: keine Zeile', () => {
    panel(true, decided({}));
    expect(note()).toBeNull();
  });

  it('Antippen ohne Prüfen: keine Zeile', () => {
    panel(true, null);
    expect(note()).toBeNull();
  });

  it('kurz umentschieden: leise Zeile, einmal und mehrmals', () => {
    const { unmount } = panel(true, decided({ changes: 1, certainty: 'hesitant' }));
    expect(note()).toHaveTextContent('Einmal umentschieden.');
    unmount();
    panel(true, decided({ changes: 2, certainty: 'hesitant' }));
    expect(note()).toHaveTextContent('2-mal umentschieden.');
  });

  it('viel Hin und Her: unsicher, kommt früher wieder', () => {
    panel(true, decided({ changes: 3, certainty: 'unsure' }));
    expect(note()).toHaveAttribute('data-decision', 'unsure');
    expect(
      screen.getByText(
        '3-mal umentschieden: noch nicht ganz sicher. Das kommt früher wieder dran.',
      ),
    ).toBeInTheDocument();
  });

  it('nach einem Fehler nur, wenn die richtige Antwort schon dastand', () => {
    const { unmount } = panel(false, decided({ changes: 2, certainty: 'unsure', hadRight: true }));
    expect(note()).toHaveTextContent('Zwischendurch hattest du schon die richtige Antwort.');
    unmount();
    panel(false, decided({ changes: 2, certainty: 'unsure' }));
    expect(note()).toBeNull();
  });
});

describe('Rückmeldung: seltene Tonnamen mit ihrer Taste (D-174)', () => {
  const show = (correct: boolean, solution: string, answer: string) =>
    render(
      <FeedbackPanel
        correct={correct}
        partly={null}
        solution={solution}
        answer={answer}
        item="chordplay:uebm"
        willRetry={false}
        tempo={null}
        decision={null}
        onHearYours={null}
        onHearCorrect={vi.fn()}
        onNext={vi.fn()}
      />,
    );
  const line = () => document.querySelector('[data-feedback-same-key]');

  it('ohne seltene Namen: keine Zeile', () => {
    show(false, 'Ais°: ais cis¹ e¹', 'ais cis¹ f¹');
    expect(line()).toBeNull();
  });

  it('nach einem Treffer zur Lösung, nach einem Fehler auch zur eigenen Antwort', () => {
    const { unmount } = show(true, 'H+: h¹ dis² fisis²', 'h¹ dis² fisis²');
    expect(line()).toHaveTextContent('Fisis ist die Taste G.');
    unmount();
    show(false, 'cis² e² gis² his²', 'cis² e² gis² eis²');
    expect(line()).toHaveTextContent('His ist die Taste C, Eis die Taste F.');
  });
});
