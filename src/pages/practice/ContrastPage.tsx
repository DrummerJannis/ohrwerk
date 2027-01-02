import { ArrowLeft, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { t } from '@/content/i18n';
import { loadPrimed, peekPrimed } from '@/data/primed';
import type { SessionSummary } from '@/exercises/runner/session';
import { newSeed } from '@/learning/courses/session-spec';
import { useSettings } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, LinkList, Notice } from '@/ui/components';
import { PageFallback } from '@/ui/layout/PageFallback';
import { PageHeader } from '@/ui/layout/PageHeader';
import {
  CONTRAST_DRILL_QUESTIONS,
  loadContrastDrill,
  type ContrastDrill,
} from '@/ui/learn/daily-data';
import { useLabeler } from '@/ui/session/labels';
import { SessionScreen } from '@/ui/session/SessionScreen';
import { SessionSummaryView } from '@/ui/session/SessionSummary';
import { useSummaryExtras } from '@/ui/learn/use-summary-extras';
import { useLeaveFocus } from '@/ui/motion/use-navigation';
import { ContrastRows } from './ContrastRows';
import { contrastDrillQuery } from './practice-data';

interface Loaded {
  round: number;
  drill: ContrastDrill | null;
}

/** Kontrast-Drill: zwei oft verwechselte Karten gegeneinander (`?ex=…&a=…&b=…`). */
export function ContrastPage() {
  const leave = useLeaveFocus('/ueben');
  const [params] = useSearchParams();
  const labeler = useLabeler();
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const exercise = params.get('ex') ?? '';
  const a = params.get('a') ?? '';
  const b = params.get('b') ?? '';
  const [round, setRound] = useState(0);
  // Vom Loader schon ausgewürfelt (D-189): Das Blatt gleitet mit der ersten Runde herein.
  const query = contrastDrillQuery({ exercise, a, b, defaultVoice });
  const [primed] = useState(() => ({ key: query.key, drill: peekPrimed(query) }));
  const [loaded, setLoaded] = useState<Loaded | null>(() =>
    primed.drill === undefined ? null : { round: 0, drill: primed.drill },
  );
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [extras, captureExtras] = useSummaryExtras();

  useEffect(() => {
    if (round === 0 && primed.drill !== undefined && primed.key === query.key) return;
    let cancelled = false;
    const drill =
      round === 0
        ? loadPrimed(query)
        : loadContrastDrill({ exercise, a, b, defaultVoice, seed: newSeed(Math.random) });
    void drill
      .catch(() => null)
      .then((drill) => {
        if (!cancelled) setLoaded({ round, drill });
      });
    return () => {
      cancelled = true;
    };
    // Pro Runde einmal; der Klang gilt für die ganze Runde.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise, a, b, round]);

  const backLink = (
    <Link to="/ueben" className={`${buttonClasses('secondary')} mt-6 self-start`}>
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t('session.summary.toPracticeHub')}
    </Link>
  );

  // Ohne Paar (z. B. aus einem Lesezeichen): die aktuellen Verwechslungen zur Auswahl.
  if (!exercise && !a && !b) {
    return (
      <div className="flex flex-col">
        <PageHeader title={t('contrast.title')} intro={t('contrast.text')} />
        <LinkList>
          <ContrastRows />
        </LinkList>
        {backLink}
      </div>
    );
  }

  if (loaded?.round !== round) return <PageFallback />;
  const { drill } = loaded;
  if (!drill) {
    return (
      <div className="flex flex-col">
        <PageHeader title={t('contrast.title')} />
        <Notice tone="warning">{t('contrast.invalid')}</Notice>
        {backLink}
      </div>
    );
  }

  const pair = t('contrast.pair', { a: labeler.item(a), b: labeler.item(b) });
  const title = t('contrast.sessionTitle', { pair });

  if (summary) {
    return (
      <SessionSummaryView
        title={title}
        summary={summary}
        passAt={0}
        graded={false}
        extras={extras}
        actions={
          <>
            <Link to="/ueben" className={buttonClasses('secondary')}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t('session.summary.toPracticeHub')}
            </Link>
            <Button
              variant="primary"
              icon={<RotateCcw />}
              onClick={() => {
                setSummary(null);
                setRound((r) => r + 1);
              }}
            >
              {t('contrast.again')}
            </Button>
          </>
        }
      />
    );
  }

  return (
    <AudioGate>
      <SessionScreen
        key={round}
        title={title}
        spec={drill.spec}
        hearing={{ exercise, items: drill.hearing }}
        rules={t('contrast.rules', { count: CONTRAST_DRILL_QUESTIONS })}
        meta={{ type: 'contrast' }}
        quitText={t('contrast.quitText')}
        onQuit={leave}
        onFinish={(finished) => {
          captureExtras(finished, null);
          setSummary(finished.summary);
        }}
      />
    </AudioGate>
  );
}
