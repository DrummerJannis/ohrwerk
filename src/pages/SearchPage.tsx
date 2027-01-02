import { Search } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { COURSES } from '@/content/courses';
import { t, type StringKey } from '@/content/i18n';
import { chipClasses, LinkList, LinkRow, ListSection } from '@/ui/components';
import { takeKeyboard } from '@/ui/hooks/keyboard-handoff';
import { PageHeader } from '@/ui/layout/PageHeader';
import { allSearchEntries, pageEntries, SEARCH_OVERVIEW } from '@/ui/search/entries';
import {
  MIN_QUERY,
  normalize,
  prepareIndex,
  search,
  type SearchEntry,
  type SearchKind,
} from '@/ui/search/search';

/** Höchstens so viele Einheiten zeigen; bei mehr hilft ein genaueres Wort. */
const MAX_UNITS = 30;

/** So weit wandert der Finger über die Treffer, bevor die Tastatur zugeht (D-186). */
const DRAG_PX = 10;

const GROUPS: { kind: SearchKind; title: StringKey }[] = [
  { kind: 'page', title: 'search.groups.pages' },
  { kind: 'course', title: 'search.groups.courses' },
  { kind: 'setting', title: 'search.groups.settings' },
  { kind: 'unit', title: 'search.groups.units' },
];

/** Vorschläge für die leere Suche, jeweils mit Treffern. */
const SUGGESTIONS = [
  'Septakkorde',
  'Rhythmus',
  'Prüfung',
  'Singen',
  'Backup',
  'Kammerton',
  'Metronom',
];

function description(entry: SearchEntry): string | undefined {
  return entry.kind === 'unit' || entry.kind === 'setting' ? entry.context : entry.text;
}

function Rows({ entries }: { entries: SearchEntry[] }) {
  return (
    <LinkList>
      {entries.map((entry) => (
        <LinkRow
          key={`${entry.kind}|${entry.to}|${entry.title}`}
          to={entry.to}
          icon={entry.icon}
          title={entry.title}
          description={description(entry)}
          clamp
        />
      ))}
    </LinkList>
  );
}

function Overview({ onSuggest }: { onSuggest: (query: string, byTouch: boolean) => void }) {
  const pages = useMemo(() => pageEntries(), []);
  // Womit der Vorschlag gewählt wird: Finger, Maus oder Stift. Die Tastatur meldet nichts.
  const pointer = useRef('');
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="search-suggestions">
        <h2 id="search-suggestions" className="mb-3 px-1 text-sm font-medium text-muted">
          {t('search.suggestions')}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((word) => (
            <li key={word}>
              <button
                type="button"
                onPointerDown={(event) => {
                  pointer.current = event.pointerType;
                }}
                onClick={(event) => {
                  onSuggest(word, event.detail > 0 && pointer.current === 'touch');
                  pointer.current = '';
                }}
                className={chipClasses()}
              >
                {word}
              </button>
            </li>
          ))}
        </ul>
      </section>
      {SEARCH_OVERVIEW.map((group) => (
        <ListSection key={group.title} title={t(group.title)}>
          <Rows
            entries={group.paths.flatMap((path) => pages.filter((p) => p.to === path).slice(0, 1))}
          />
        </ListSection>
      ))}
    </div>
  );
}

/** Suche über Kurse, Einheiten, Werkzeuge und Einstellungen (D-127). */
export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  // Was dieses Feld selbst in die Adresse geschrieben hat. Alles andere kommt von außen
  // (z. B. ein Link auf die Suche, während sie offen ist) und wird übernommen.
  const written = useRef(new Set([urlQuery]));
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const index = useMemo(() => prepareIndex(allSearchEntries(COURSES)), []);
  const hits = useMemo(() => search(index, query), [index, query]);
  const typed = normalize(query).replace(/\s+/g, '').length;

  // Nach dem Seitenwechsel (der den Fokus auf die Überschrift legt) gleich ins Suchfeld. Kam die
  // Tastatur am iPhone schon beim Antippen der Lupe, übernimmt das Feld sie (D-186).
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (inputRef.current) takeKeyboard(inputRef.current);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Wischt der Finger über die Treffer, geht die Tastatur zu, wie in der Suche am iPhone (D-186).
  // Nicht, wenn er im Feld selbst beginnt, etwa um den Cursor zu setzen.
  useEffect(() => {
    let start: { x: number; y: number } | undefined;
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      start =
        touch && event.target !== inputRef.current
          ? { x: touch.clientX, y: touch.clientY }
          : undefined;
    };
    const onMove = (event: TouchEvent) => {
      const input = inputRef.current;
      const touch = event.touches[0];
      if (!start || !touch || !input || document.activeElement !== input) return;
      if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) < DRAG_PX) return;
      start = undefined;
      input.blur();
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
    };
  }, []);

  useEffect(() => {
    if (written.current.has(urlQuery)) return;
    written.current = new Set([urlQuery]);
    setQuery(urlQuery);
  }, [urlQuery]);

  const update = (next: string) => {
    written.current.add(next);
    setQuery(next);
    setParams(next ? { q: next } : {}, { replace: true });
  };

  const byKind = (kind: SearchKind) => hits.filter((hit) => hit.entry.kind === kind);
  const units = byKind('unit');
  // Die Gruppe mit dem besten Treffer zuerst: Bei „Akkorde“ steht der Kurs oben, nicht ein
  // Werkzeug, das Akkorde nur in der Beschreibung erwähnt.
  const best = (kind: SearchKind) => byKind(kind)[0]?.score ?? -1;
  const groups = [...GROUPS].sort((a, b) => best(b.kind) - best(a.kind));

  return (
    <>
      <PageHeader title={t('search.title')} intro={t('search.intro')} />
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          inputRef.current?.blur();
        }}
        className="mb-8"
      >
        <label htmlFor={inputId} className="sr-only">
          {t('search.label')}
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
          />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => update(event.currentTarget.value)}
            placeholder={t('search.placeholder')}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            className="min-h-13 w-full rounded-card border border-border-strong bg-surface py-3 pr-4 pl-12 text-lg text-fg shadow-card placeholder:text-base placeholder:text-muted"
          />
        </div>
        <p aria-live="polite" className="mt-3 min-h-5 px-1 text-sm text-muted">
          {typed === 0
            ? ''
            : typed < MIN_QUERY
              ? t('search.short')
              : hits.length === 0
                ? t('search.none', { query: query.trim() })
                : t('search.count', { count: hits.length })}
        </p>
      </form>

      {typed === 0 ? (
        <Overview
          onSuggest={(word, byTouch) => {
            update(word);
            // Mit dem Finger geht die Tastatur zu, und die Treffer liegen frei wie am iPhone. Mit
            // Maus oder Tastatur geht es im Feld weiter (D-186).
            if (byTouch) inputRef.current?.blur();
            else inputRef.current?.focus();
          }}
        />
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map(({ kind, title }) => {
            const list = byKind(kind);
            if (list.length === 0) return null;
            const shown = kind === 'unit' ? list.slice(0, MAX_UNITS) : list;
            return (
              <ListSection key={kind} title={t(title)}>
                <Rows entries={shown.map((hit) => hit.entry)} />
                {kind === 'unit' && units.length > MAX_UNITS ? (
                  <p className="px-1 text-sm text-muted">
                    {t('search.moreUnits', { count: units.length - MAX_UNITS })}
                  </p>
                ) : null}
              </ListSection>
            );
          })}
        </div>
      )}
    </>
  );
}
