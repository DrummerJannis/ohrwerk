import type { UIMatch } from 'react-router';
import { describe, expect, it } from 'vitest';
import { wantsFocusLayout, wantsQuietUpdate, wantsWideLayout } from './route-handle';

const match = (handle: unknown): UIMatch => ({
  id: 'r',
  pathname: '/',
  params: {},
  loaderData: undefined,
  handle,
});

describe('wantsWideLayout', () => {
  it('ist nur breit, wenn eine Route es ausdrücklich wünscht', () => {
    expect(wantsWideLayout([])).toBe(false);
    expect(wantsWideLayout([match(undefined), match(null), match('x')])).toBe(false);
    expect(wantsWideLayout([match({ wide: false })])).toBe(false);
    expect(wantsWideLayout([match(undefined), match({ wide: true })])).toBe(true);
  });
});

describe('wantsFocusLayout', () => {
  it('blendet die Navigation nur auf Wunsch einer Route aus', () => {
    expect(wantsFocusLayout([])).toBe(false);
    expect(wantsFocusLayout([match({ wide: true })])).toBe(false);
    expect(wantsFocusLayout([match(undefined), match({ focus: true })])).toBe(true);
  });
});

describe('wantsQuietUpdate', () => {
  it('erlaubt das leise Update nur auf Seiten, die es ausdrücklich erlauben (D-187)', () => {
    expect(wantsQuietUpdate([])).toBe(false);
    expect(wantsQuietUpdate([match(undefined), match({ wide: true })])).toBe(false);
    expect(wantsQuietUpdate([match(undefined), match({ quiet: false })])).toBe(false);
    expect(wantsQuietUpdate([match(undefined), match({ wide: true, quiet: true })])).toBe(true);
  });

  it('zählt nur die Seite selbst und nie eine Übung', () => {
    expect(wantsQuietUpdate([match({ quiet: true }), match(undefined)])).toBe(false);
    expect(wantsQuietUpdate([match(undefined), match({ quiet: true, focus: true })])).toBe(false);
    expect(wantsQuietUpdate([match({ focus: true }), match({ quiet: true })])).toBe(false);
  });
});
