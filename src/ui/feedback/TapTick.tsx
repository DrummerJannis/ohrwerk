import { useEffect, useState } from 'react';
import { listenForTapTicks, ticksBySwitch } from './haptics';

/**
 * Unsichtbare Tick-Fläche über einem Knopf, nur auf iPhone und iPad (D-182). Safari lässt es ab
 * iOS 26.5 nur noch ticken, wenn ein Finger den Schalter umschaltet, nicht mehr per Skript. Die
 * Fläche liegt deshalb über dem ganzen Knopf, und wer tippt, tippt auf sie: Kommt beim Antippen
 * eine Rückmeldung, die einrasten soll (eine richtige Antwort), tickt es wie ein Schalter in iOS.
 * Sonst tut der Knopf darunter einfach, was er immer tut. Weicht der Knopf noch im selben Klick
 * der Rückmeldung, bleibt die Fläche bis zum Ende des Klicks in der Seite (`keepInPage`). Der Knopf
 * braucht `relative`.
 */
export function TapTick() {
  const [on] = useState(ticksBySwitch);
  useEffect(() => {
    if (on) listenForTapTicks();
  }, [on]);
  if (!on) return null;
  return (
    // Leer und für Screenreader stumm: Sie reicht nur das Antippen an den Schalter weiter.
    // eslint-disable-next-line jsx-a11y/label-has-associated-control
    <label
      data-tap-tick=""
      aria-hidden="true"
      className="absolute inset-0 cursor-[inherit] rounded-[inherit]"
    />
  );
}
