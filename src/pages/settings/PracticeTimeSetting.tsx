import { CalendarClock, CalendarPlus, X } from 'lucide-react';
import { useId } from 'react';
import { t } from '@/content/i18n';
import { practiceCalendar } from '@/learning/calendar';
import { useSettings } from '@/state/settings-store';
import { Button, toast, ToggleChips } from '@/ui/components';

const DEFAULT_TIME = '19:00';

/** Adresse der App (für den Kalendertermin). */
function appUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

/** Lädt die Kalenderdatei herunter; iPhone und Mac öffnen sie direkt im Kalender. */
function download(name: string, text: string): void {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Feste Übungszeit (D-135): Uhrzeit und Wochentage, als wiederkehrender Termin mit Erinnerung
 * für den eigenen Kalender. Eine feste Zeit hilft, aus Üben eine Gewohnheit zu machen.
 */
export function PracticeTimeSetting() {
  const time = useSettings((s) => s.practiceTime);
  const days = useSettings((s) => s.practiceDays);
  const minutes = useSettings((s) => s.dailyMinutes);
  const { setPracticeTime, setPracticeDays } = useSettings.getState();
  const timeId = useId();
  const hintId = useId();
  // Kurznamen kommen ab Sonntag; die Übungstage zählen ab Montag.
  const names = t('start.weekdays').split(',');
  const options = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    value: day,
    label: names[(day + 1) % 7] ?? '',
  }));

  const addToCalendar = () => {
    if (!time) return;
    const ics = practiceCalendar({
      time,
      days,
      minutes,
      title: t('settings.practiceTime.calendarTitle'),
      description: t('settings.practiceTime.calendarText', { minutes }),
      alarm: t('settings.practiceTime.calendarAlarm'),
      url: appUrl(),
      now: new Date(),
    });
    download('ohrwerk-uebungszeit.ics', ics);
    toast({ message: t('settings.practiceTime.created'), tone: 'success' });
  };

  return (
    <div role="group" aria-labelledby={`${timeId}-title`} aria-describedby={hintId}>
      <p id={`${timeId}-title`} className="font-medium">
        {t('settings.practiceTime.label')}
      </p>
      <p id={hintId} className="mt-1 text-sm text-muted">
        {t('settings.practiceTime.hint')}
      </p>
      {time === null ? (
        <Button
          size="sm"
          variant="secondary"
          className="mt-3"
          icon={<CalendarClock />}
          onClick={() => setPracticeTime(DEFAULT_TIME)}
        >
          {t('settings.practiceTime.set')}
        </Button>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div>
            <label htmlFor={timeId} className="mb-2 block text-sm font-medium">
              {t('settings.practiceTime.time')}
            </label>
            <input
              id={timeId}
              type="time"
              value={time}
              onChange={(e) => {
                // Leeres Feld beim Tippen: die alte Zeit behalten.
                if (e.currentTarget.value) setPracticeTime(e.currentTarget.value);
              }}
              className="min-h-11 rounded-control border border-border-strong bg-surface px-3 py-2 text-fg tabular-nums"
            />
          </div>
          <ToggleChips
            label={t('settings.practiceTime.days')}
            options={options}
            selected={days}
            onChange={(next) => {
              // Mindestens ein Tag bleibt gewählt.
              if (next.length > 0) setPracticeDays(next);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<CalendarPlus />} onClick={addToCalendar}>
              {t('settings.practiceTime.add')}
            </Button>
            <Button size="sm" variant="ghost" icon={<X />} onClick={() => setPracticeTime(null)}>
              {t('settings.practiceTime.remove')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
