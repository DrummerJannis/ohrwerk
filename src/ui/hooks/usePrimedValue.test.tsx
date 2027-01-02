import 'fake-indexeddb/auto';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/data/db';
import { forgetPrimed, prime, primedQuery, type PrimedQuery } from '@/data/primed';
import { usePrimedValue } from './usePrimedValue';

function lessonsQuery(run = vi.fn(async () => (await db.daily.toArray()).map((d) => d.lessons))) {
  return { run, query: primedQuery('test:lessons', run, { heavy: true }) };
}

function Lessons({ query, seen = [] }: { query: PrimedQuery<number[]>; seen?: string[] }) {
  const value = usePrimedValue(query);
  const text = value === undefined ? 'lädt' : value.join(',');
  seen.push(text);
  return <p>{text}</p>;
}

beforeEach(async () => {
  await db.daily.clear();
  await db.daily.put({ day: '2027-01-02', seconds: 60, questions: 3, correct: 2, lessons: 2 });
  forgetPrimed();
});

describe('usePrimedValue (D-189)', () => {
  it('zeichnet Vorgeladenes im ersten Bild und liest es nicht noch einmal', async () => {
    const { run, query } = lessonsQuery();
    await prime([query]);
    const seen: string[] = [];
    render(<Lessons query={query} seen={seen} />);
    expect(seen[0]).toBe('2');
    await act(async () => {
      await Promise.resolve();
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(seen).not.toContain('lädt');
  });

  it('lädt ohne Vorladen selbst', async () => {
    const { query } = lessonsQuery();
    const seen: string[] = [];
    render(<Lessons query={query} seen={seen} />);
    expect(seen[0]).toBe('lädt');
    expect(await screen.findByText('2')).toBeInTheDocument();
  });

  it('nimmt eine noch laufende Abfrage des Routers mit, statt sie doppelt zu starten', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { run, query } = lessonsQuery(
      vi.fn(async () => {
        const rows = await db.daily.toArray();
        await gate;
        return rows.map((d) => d.lessons);
      }),
    );
    // Der Wechsel wartet nicht (0 ms), die Abfrage läuft weiter.
    await prime([query], 0);
    render(<Lessons query={query} />);
    expect(screen.getByText('lädt')).toBeInTheDocument();
    release();
    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('lädt nach jeder Änderung in der Datenbank neu', async () => {
    const { query } = lessonsQuery();
    await prime([query]);
    render(<Lessons query={query} />);
    expect(screen.getByText('2')).toBeInTheDocument();
    await db.daily.put({ day: '2027-01-03', seconds: 30, questions: 1, correct: 1, lessons: 1 });
    expect(await screen.findByText('2,1')).toBeInTheDocument();
  });

  it('zeigt bei neuen Parametern den alten Stand, bis der neue da ist', async () => {
    const first = primedQuery('test:eins', () => Promise.resolve([1]), { heavy: true });
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const second = primedQuery(
      'test:zwei',
      async () => {
        await gate;
        return [2];
      },
      { heavy: true },
    );
    await prime([first]);
    const seen: string[] = [];
    const { rerender } = render(<Lessons query={first} seen={seen} />);
    rerender(<Lessons query={second} seen={seen} />);
    expect(screen.getByText('1')).toBeInTheDocument();
    release();
    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(seen).not.toContain('lädt');
  });
});
