import { afterEach, describe, expect, it, vi } from 'vitest';
import { holdActivity, markVoice, VOICE_GRACE_MS } from '@/audio/activity';
import { applyWhenAway, loadResumeCheck, quietMoment, reloadIntoUpdate } from './quiet-update';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(() => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  document.body.replaceChildren();
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
});

describe('quietMoment (D-187)', () => {
  it('ist nur auf Seiten ruhig, die es erlauben', () => {
    expect(quietMoment(false)).toBe(false);
    expect(quietMoment(true)).toBe(true);
  });

  it('wartet, solange ein Blatt offen ist', () => {
    const sheet = document.createElement('dialog');
    document.body.append(sheet);
    expect(quietMoment(true)).toBe(true);
    sheet.setAttribute('open', '');
    expect(quietMoment(true)).toBe(false);
  });

  it('wartet, solange in einem Feld Getipptes steht', () => {
    const field = document.createElement('input');
    const note = document.createElement('textarea');
    const box = document.createElement('input');
    box.type = 'checkbox';
    document.body.append(field, note, box);

    field.focus();
    expect(quietMoment(true)).toBe(true);
    field.value = 'Quinte';
    expect(quietMoment(true)).toBe(false);
    note.focus();
    expect(quietMoment(true)).toBe(true);
    note.value = 'Alle meine Entchen';
    expect(quietMoment(true)).toBe(false);
    // Ein Schalter hat keinen Text, der verloren ginge.
    box.focus();
    expect(quietMoment(true)).toBe(true);
  });

  it('wartet, solange etwas läuft oder gerade gesungen wurde', () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const release = holdActivity();
    expect(quietMoment(true)).toBe(false);
    release();
    expect(quietMoment(true)).toBe(true);

    markVoice(Date.now());
    expect(quietMoment(true)).toBe(false);
    vi.advanceTimersByTime(VOICE_GRACE_MS);
    expect(quietMoment(true)).toBe(true);
  });
});

describe('loadResumeCheck (D-187)', () => {
  it('lädt die echte Prüfung: ohne unterbrochene Lektion nichts, auch nicht mit dem Stand einer alten Version', async () => {
    const resuming = await loadResumeCheck();
    expect(resuming()).toBe(false);
    localStorage.setItem(
      'ohrwerk.unfinished.lesson',
      JSON.stringify({ v: 1, build: 'alt', kind: 'lesson', savedAt: Date.now() }),
    );
    expect(resuming()).toBe(false);
  });
});

describe('applyWhenAway (D-187)', () => {
  let stop: (() => void) | undefined;
  afterEach(() => {
    stop?.();
    stop = undefined;
  });

  it('übernimmt erst, wenn die App in den Hintergrund geht', () => {
    const apply = vi.fn();
    stop = applyWhenAway(apply, () => true);
    expect(apply).not.toHaveBeenCalled();
    setVisibility('hidden');
    expect(apply).toHaveBeenCalledTimes(1);
    setVisibility('visible');
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('wartet aufs nächste Verlassen, wenn gerade etwas unterbrochen würde', () => {
    const apply = vi.fn();
    let quiet = false;
    stop = applyWhenAway(apply, () => quiet);
    setVisibility('hidden');
    setVisibility('visible');
    expect(apply).not.toHaveBeenCalled();
    quiet = true;
    setVisibility('hidden');
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('übernimmt gleich, wenn die App schon im Hintergrund liegt', () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    const apply = vi.fn();
    stop = applyWhenAway(apply, () => true);
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('hört nach dem Abmelden auf', () => {
    const apply = vi.fn();
    applyWhenAway(apply, () => true)();
    setVisibility('hidden');
    expect(apply).not.toHaveBeenCalled();
  });
});

describe('reloadIntoUpdate (D-187)', () => {
  it('lädt die installierte App über ihre Startadresse neu, damit der Neustart die Stelle öffnet', () => {
    window.history.replaceState(null, '', '/ohrwerk/#/lernen/intervals');
    const reload = vi.fn(() => {
      expect(window.location.hash).toBe('');
      expect(window.location.pathname).toBe('/ohrwerk/');
    });
    reloadIntoUpdate(true, reload);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('lässt die Adresse im Browser-Tab, wie sie ist', () => {
    window.history.replaceState(null, '', '/ohrwerk/#/lernen/intervals');
    const reload = vi.fn();
    reloadIntoUpdate(false, reload);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe('#/lernen/intervals');
  });
});
