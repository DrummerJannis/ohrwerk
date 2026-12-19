import { describe, expect, it } from 'vitest';
import { examPrepCourse } from '@/content/courses/exam-prep';
import { windowTitle } from './window-title';

describe('windowTitle', () => {
  it('hängt den App-Namen an', () => {
    expect(windowTitle('Lernen')).toBe('Lernen · Ohrwerk');
  });

  it('lässt weiche Trennzeichen weg (nur für den Umbruch auf der Seite gedacht)', () => {
    expect(examPrepCourse.title).toContain('\u00AD');
    expect(windowTitle(examPrepCourse.title)).toBe('Prüfungsvorbereitung · Ohrwerk');
  });
});
