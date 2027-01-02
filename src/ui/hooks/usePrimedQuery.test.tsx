import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/data/db';
import { forgetPrimed, prime, primedQuery } from '@/data/primed';
import { usePrimedQuery } from './usePrimedQuery';

const lessons = primedQuery('test:lesson-days', async () =>
  (await db.daily.toArray()).map((d) => d.lessons),
);

function Lessons({ seen }: { seen: string[] }) {
  const value = usePrimedQuery(lessons);
  const text = value === undefined ? 'lädt' : value.join(',');
  seen.push(text);
  return <p>{text}</p>;
}

beforeEach(async () => {
  await db.daily.clear();
  await db.daily.put({ day: '2027-01-02', seconds: 60, questions: 3, correct: 2, lessons: 2 });
  forgetPrimed();
});

describe('usePrimedQuery (D-189)', () => {
  it('zeichnet vorgeladene Daten schon im ersten Bild', async () => {
    await prime([lessons]);
    const seen: string[] = [];
    render(<Lessons seen={seen} />);
    expect(seen[0]).toBe('2');
    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(seen).not.toContain('lädt');
  });

  it('lädt ohne Vorladen wie bisher selbst', async () => {
    const seen: string[] = [];
    render(<Lessons seen={seen} />);
    expect(seen[0]).toBe('lädt');
    expect(await screen.findByText('2')).toBeInTheDocument();
  });

  it('bleibt live: Änderungen erscheinen wie bisher', async () => {
    await prime([lessons]);
    render(<Lessons seen={[]} />);
    expect(await screen.findByText('2')).toBeInTheDocument();
    await db.daily.put({ day: '2027-01-03', seconds: 30, questions: 1, correct: 1, lessons: 1 });
    expect(await screen.findByText('2,1')).toBeInTheDocument();
  });
});
