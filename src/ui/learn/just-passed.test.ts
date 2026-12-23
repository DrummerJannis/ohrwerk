import { beforeEach, describe, expect, it } from 'vitest';
import { clearJustPassed, markJustPassed, readJustPassed } from './just-passed';

describe('gerade bestandene Lektion', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('gilt nur für denselben Kurs und nur kurze Zeit', () => {
    markJustPassed({ courseId: 'intervals', unitSlug: 'r8-r5-up', lessonId: '2' }, 1000);
    expect(readJustPassed('intervals', 2000)).toEqual({
      courseId: 'intervals',
      unitSlug: 'r8-r5-up',
      lessonId: '2',
    });
    expect(readJustPassed('chords', 2000)).toBeNull();
    expect(readJustPassed('intervals', 1000 + 11 * 60 * 1000)).toBeNull();
  });

  it('lässt sich löschen und verträgt kaputte Einträge', () => {
    markJustPassed({ courseId: 'intervals', unitSlug: 'a', lessonId: '1' });
    clearJustPassed();
    expect(readJustPassed('intervals')).toBeNull();
    sessionStorage.setItem('ohrwerk.justPassed', '{kaputt');
    expect(readJustPassed('intervals')).toBeNull();
  });
});
