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
