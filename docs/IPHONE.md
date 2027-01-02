# iPhone-Checkliste

Diese Liste prüft Ohrwerk auf einem echten iPhone (Safari, iOS 17 oder neuer). Was sich ohne
iPhone automatisch prüfen lässt, steht unten unter „Schon automatisch geprüft“. Den Rest kann
nur ein Mensch mit iPhone in der Hand abhaken. Für alles zusammen brauchst du etwa 15 Minuten.

Adresse: https://drummerjannis.github.io/ohrwerk/

## 1. Safari (ohne Installation)

- [ ] Die Startseite lädt in unter 2 Sekunden. Oben ist nichts von der Uhrzeit oder der Dynamic
      Island verdeckt.
- [ ] **Sound-Check** (Startseite unten oder Einstellungen → Sound-Check): „Tippe zum
      Starten“, dann unter „Klangfarben“ einen Ton spielen. Der Ton ist zu hören, der Status
      zeigt „Audio: läuft“.
- [ ] Die Piano-Samples laden („alle 30 geladen“), und die Klaviertasten klingen nach Klavier.
- [ ] Eine Lektion „Intervalle → Oktave und Quinte“ durchspielen: Hörphase, Fragen, Ergebnis.
- [ ] Eine Lektion „Nach Gehör spielen → Einen Ton nachspielen“: alle Klaviertasten sind
      sichtbar und erreichbar, mehrere Finger gleichzeitig spielen einen Akkord.
- [ ] **Liederbuch** (Üben → Liederbuch → „Alle meine Entchen“ → Heraushören): Die Klaviatur
      passt ohne Scrollen auf den Bildschirm, jede Taste klingt sofort. Nach dem ersten Abschnitt
      erklingt er mit Begleitung, „Weiter“ führt zum nächsten. Am Ende „Jetzt am Stück spielen“.
- [ ] **Begleiten** (Liederbuch → „Mary Had a Little Lamb“ → Akkorde heraushören): „Zeile anhören“
      spielt Melodie und Akkorde. Ein getippter Akkord klingt kurz an, das Griffbild darunter zeigt
      seine Töne. Nach der Zeile erklingt sie im Ganzen, am Ende stehen die Akkordzeilen da.
- [ ] **Im Takt begleiten** (Liederbuch → „Mary Had a Little Lamb“ → Im Takt begleiten): Der
      Einzähler ist zu hören und groß zu sehen, die Akkordknöpfe liegen unten im Daumenbereich.
      Ein Tipp auf den Wechsel zählt „im Takt“ (vorher einmal die Tipp-Latenz messen). Wechselt
      man während des Spielens in eine andere App, bricht der Durchgang ab.

## 2. Stummschalter und Lautstärke

Ohrwerk setzt auf iOS 17 und neuer die Audio-Sitzung auf „Wiedergabe“
(`navigator.audioSession.type = 'playback'`). Damit klingt Ohrwerk wie eine Musik-App und
ignoriert den Stummschalter.

- [ ] Stummschalter **an** (orange sichtbar), Lektion starten: Der Ton ist trotzdem zu hören.
- [ ] Auf älteren iOS-Versionen ohne diese Schnittstelle zeigt der Sound-Check den Hinweis
      „Kein Ton? Prüfe den Stummschalter …“.
- [ ] Die Lautstärketasten regeln den Ton während einer Lektion.
- [ ] **Vibration** (ab iOS 18): Eine richtige Antwort gibt ein kurzes Antippen, eine falsche
      zwei. Unter Einstellungen → Klang → „Vibration“ lässt es sich abschalten, dann bleibt das
      iPhone still.

## 3. Zum Home-Bildschirm (installierte App)

- [ ] In Safari „Teilen“ → „Zum Home-Bildschirm“. Das Symbol heißt „Ohrwerk“ und zeigt das
      Ohrwerk-Logo, nicht eine verkleinerte Webseite.
- [ ] Vom Home-Bildschirm starten: Die App öffnet sich ohne Safari-Leisten, die Statusleiste ist
      dunkel und lesbar.
- [ ] Auf der Startseite steht statt der Anleitung „Als App installieren“ jetzt „Ohrwerk läuft
      als installierte App.“
- [ ] **Offline**: Flugmodus an, App vom Home-Bildschirm öffnen. Start, Kurse, eine Lektion mit
      Klavierklang, Notenbilder und Statistik funktionieren.
- [ ] Nach einem Update (neue Version auf GitHub) erscheint beim nächsten Öffnen „Eine neue
      Version ist verfügbar.“ „Neu laden“ holt sie, der Lernstand bleibt erhalten.

## 4. Ränder (Safe Area)

- [ ] **Hochformat**: Kopfzeile und Lektionskopf liegen unter der Dynamic Island, die untere
      Navigationsleiste über dem Home-Balken.
- [ ] **Querformat** (beide Richtungen): Nichts liegt hinter der Dynamic Island. Inhalt und
      Navigationsleiste halten seitlich Abstand zum Rand. In Lektionen rücken Kopf, Frage und
      Abspielknopf enger zusammen. Bei Klavier-Aufgaben einmal kurz nach unten wischen, dann ist
      die ganze Klaviatur zu sehen.
- [ ] Dialoge (z. B. „Lektion beenden?“) und Meldungen unten am Rand werden nicht abgeschnitten.

## 5. Unterbrechungen

- [ ] Während einer Lektion einen Anruf annehmen (oder Siri starten) und danach zurückkehren:
      Ohrwerk zeigt „Wiedergabe unterbrochen“. „Tippe zum Fortsetzen“ macht den Ton wieder
      an, die Lektion läuft an derselben Frage weiter.
- [ ] Während einer Lektion in eine andere App wechseln und nach einer Minute zurückkommen: Die
      Lektion ist noch da, der Ton funktioniert nach einem Tipp.
- [ ] Während einer Lektion geht der Bildschirm nicht aus (Bildschirmsperre bleibt aus, solange
      die Lektion offen ist).

## 6. Mikrofon (Singen)

- [ ] „Singen → Stimmumfang“: Safari fragt nach dem Mikrofon. Nach „Erlauben“ bewegt sich die
      Tonhöhenanzeige mit der Stimme.
- [ ] Nach „Nicht erlauben“ erklärt Ohrwerk, wo man den Zugriff wieder freigibt
      (Einstellungen → Safari → Mikrofon). Die übrigen Kurse funktionieren weiter.

## 7. Daten

- [ ] Einstellungen → Daten → „Backup speichern“ legt eine Datei in „Dateien“ ab.
- [ ] „Backup laden“ mit dieser Datei stellt den Lernstand wieder her.

## 8. Heraushören (eigene Aufnahmen)

- [ ] Üben → Heraushören → „Aufnahme hinzufügen“: Eine Datei aus „Dateien“ (zum Beispiel MP3
      oder M4A) und ein Video aus „Fotos“ lassen sich laden. Danach öffnet sich der Spieler mit
      Wellenbild.
- [ ] Bei 50 % klingt die Musik langsamer, aber nicht tiefer.
- [ ] „Anfang setzen“ und „Ende setzen“ während der Musik: Die Stelle läuft in Schleife. Mit
      „Zum Nachspielen“ folgt nach jedem Durchgang Stille, unten steht „Jetzt du“, danach geht
      es von selbst weiter.
- [ ] Solange die Musik läuft, geht der Bildschirm nicht aus.
- [ ] Bildschirm von Hand sperren: Die Musik läuft weiter, und auf dem Sperrbildschirm steht der
      Name der Aufnahme mit Abspielen, Pause und Springen. Prüfen, ob die Schleife und die Pause
      zum Nachspielen auch gesperrt weiterlaufen.
- [ ] App schließen und wieder öffnen: Die Aufnahme beginnt an derselben Stelle, Schleife,
      Tempo, Abschnitte und Notizen sind noch da.
- [ ] Töne suchen: Nach drei verschiedenen Tönen steht unter „Gespielt“ eine passende Tonart.
      Drei Tasten gleichzeitig mit drei Fingern ergeben „Gegriffen: …“ mit dem Akkordnamen.
- [ ] „Akkord bauen“: Jeder Tipp markiert eine Taste und klingt, ein zweiter Tipp nimmt sie
      wieder heraus. Der Akkordname steht darunter, „Zusammen“ und „Nacheinander“ spielen ihn,
      die Knöpfe lassen sich mit dem Daumen treffen.
- [ ] „Tonart der Aufnahme“ ganz unten in der Karte: Die iPhone-Auswahl öffnet sich, oben stehen
      die Tonarten, die zu den gespielten Tönen passen. Nach der Wahl sind die Tasten der Tonart
      getönt, der Grundton kräftiger. Unter „Gespielt“ stehen die Stufen, ein gebauter Akkord
      zeigt „Stufe … in …“. App schließen und öffnen: Die Tonart ist noch gewählt und steht in
      der Liste der Aufnahmen.
- [ ] Mit Tonart „Grundton halten“, dann die Aufnahme abspielen: Der Grundton klingt leise
      darunter, beide sind über den iPhone-Lautsprecher gleichzeitig zu hören. „Grundton aus“
      beendet ihn, ebenso „Noch offen“ in der Auswahl und das Verlassen der Seite. „Kadenz“
      spielt vier Akkorde in der Tonart.
- [ ] „Im Takt tippen“ zur laufenden Aufnahme: Schnelles Tippen zoomt nicht, nach vier Tipps
      steht „Tempo der Aufnahme: etwa … BPM“. Bei 75 % steht zusätzlich das hörbare Tempo. Das
      Tempo steht danach auch in der Liste der Aufnahmen.

## 9. Falscher Ton im Lied (unterwegs)

- [ ] Liederbuch → „Falscher Ton im Lied“ mit Kopfhörern und eingeschaltetem Stummschalter: Die
      Stelle ist zu hören, mit Begleitung und ohne (dann klingt vorher ein Akkord).
- [ ] Der leuchtende Punkt läuft mit dem Ton mit, auch mit Bluetooth-Kopfhörern (AirPods). Er
      sollte nicht deutlich vor dem Ton springen.
- [ ] Jeder Punkt lässt sich mit dem Daumen treffen (die ganze Spalte über und unter dem Punkt
      zählt), auch der letzte in der Zeile und „Kein falscher Ton“.
- [ ] Nach „Prüfen“ gleitet die Rückmeldung hoch, „Unterschied hören“ spielt erst mit Fehler und
      dann richtig. Über der Melodie steht dabei, welche Fassung gerade klingt.
- [ ] Am Ende zählt die Runde fürs Tagesziel (Startseite).

## 10. Stufen im Lied (unterwegs)

- [ ] Liederbuch → „Stufen im Lied“ mit Kopfhörern und eingeschaltetem Stummschalter: Erst
      klingt die Kadenz, dann die Stelle. Der letzte Ton bleibt hörbar liegen.
- [ ] Der Punkt des klingenden Tons läuft mit, auch mit Bluetooth-Kopfhörern (AirPods).
- [ ] Die Stufenknöpfe lassen sich mit dem Daumen treffen, bei „1–7“ in zwei Reihen.
- [ ] Nach „Prüfen“ klingt die Auflösung von selbst, und die Punkte gleiten in ihre Höhen, mit
      der Stufe unter jedem Ton. Über dem Rückmeldeblatt bleibt die Melodie zu sehen.
- [ ] Im Querformat sind Melodie und Stufenknöpfe zu sehen, ohne dass etwas abgeschnitten ist.
- [ ] Am Ende zählt die Runde fürs Tagesziel (Startseite).

## 11. Grundton im Lied (unterwegs)

- [ ] Liederbuch → „Grundton im Lied“ mit Kopfhörern und eingeschaltetem Stummschalter: Die
      Stelle klingt ohne Kadenz, nur die Melodie. Mit „Mit Begleitung“ klingen die Akkorde mit.
- [ ] Ein Tipp auf einen Ton spielt das Ende der Stelle und danach diesen Ton, lange gehalten.
      Der Punkt des klingenden Tons läuft mit, auch mit Bluetooth-Kopfhörern (AirPods).
- [ ] Die Tonknöpfe lassen sich mit dem Daumen treffen, auch bei „5 Töne“. Mit großer Schrift
      steht darin nur noch die Zahl, nichts bricht um.
- [ ] Unter dem Titel steht vor dem Prüfen keine Tonart. Nach „Prüfen“ klingt von selbst eine
      Kadenz mit dem Grundton, und die Tonart erscheint.
- [ ] Am Ende zählt die Runde fürs Tagesziel (Startseite).

## 12. Rhythmus im Lied (unterwegs)

- [ ] Vorher einmal unter Einstellungen › Rhythmus die Latenz messen, mit denselben Kopfhörern
      wie beim Üben (AirPods verzögern deutlich mehr als Kabel).
- [ ] Liederbuch → „Rhythmus im Lied“ mit eingeschaltetem Stummschalter: Die Zeile klingt über
      einem leisen Puls. „Jetzt klopfen“ zählt einen Takt ein (Zahlen über der Fläche), dann
      zählt die Fläche jeden Tipp mit.
- [ ] Schnelle Tipps auf die Fläche kommen alle an, ohne dass die Seite zoomt, scrollt oder
      Text markiert. Wer gleichmäßig auf den Schlag tippt, sieht danach „auf dem Schlag“ und
      nicht durchweg „zu spät“.
- [ ] Im Rhythmusbild sind lange Töne als lange Balken zu sehen, deine Tipps als Striche
      darüber. „Unterschied hören“ spielt erst deine Fassung, dann das Original, und darüber
      steht, was gerade klingt.
- [ ] Im Querformat rückt die Fläche beim Klopfen ganz ins Bild. Danach steht das
      Rhythmusbild über dem Rückmeldeblatt.
- [ ] Am Ende zählt die Runde fürs Tagesziel (Startseite).

## 13. Daneben kommt wieder

- [ ] In „Falscher Ton im Lied“ eine Stelle absichtlich falsch beantworten und die Runde zu Ende
      spielen. Am Ende steht: „Was danebenlag, kommt in den nächsten Runden wieder, bis es sitzt.“
- [ ] „Neue Runde“: Unter dem Titel einer Stelle steht „Lag beim letzten Mal daneben“, mit einem
      kleinen Uhrzeichen. Es ist dasselbe Lied in einer anderen Tonart.
- [ ] Diesmal richtig beantworten. Am Ende steht „Eine Stelle, die beim letzten Mal danebenlag,
      sitzt jetzt.“, in der Liste darunter „sitzt jetzt“.
- [ ] Zurück ins Liederbuch und wieder hinein: Der Satz am Start erscheint nur, wenn etwas
      wiederkommt. Auch nach dem Schließen der App bleibt gemerkt, was danebenlag.
- [ ] Am Ende einer Runde (in allen sechs Werkzeugen ohne Klavier) auf einen Liedtitel in der
      Liste tippen: Die Liedseite öffnet sich, und das Lied lässt sich dort gleich heraushören.

## 14. Fortschritt sichern

- [ ] Wer in diesem Browser seit fünf Übungstagen kein Backup gespeichert hat, sieht am Ende der
      Startseite „Fortschritt sichern“, mit „Backup speichern“ und „Später“.
- [ ] „Backup speichern“ legt die Datei in „Dateien“ ab, auch in der installierten App vom
      Home-Bildschirm. Danach steht dort „Gespeichert …“, beim nächsten Öffnen ist der Abschnitt
      weg, und unter Einstellungen → Daten steht „Letztes Backup: heute.“
- [ ] Wer stattdessen „Später“ tippt, liest „In zwei Wochen erinnert Ohrwerk wieder …“. Der
      Abschnitt bleibt weg, auch nach dem Schließen der App.
- [ ] Ein Backup vom Mac unter Einstellungen → Daten mit „Ersetzen“ laden: Danach erinnert die
      Startseite nicht, obwohl auf dem iPhone selbst nie gesichert wurde.

## 15. Intervall im Lied (unterwegs)

- [ ] Liederbuch → „Intervall im Lied“ mit Kopfhörern und eingeschaltetem Stummschalter: Die
      Stelle klingt ohne Kadenz und ohne Begleitung, der letzte Ton bleibt hörbar liegen.
- [ ] Vor dem Prüfen liegen die Punkte auf einer Linie, der Ton davor ist hell, unter dem
      letzten steht „?“. Der Punkt des klingenden Tons läuft mit, auch mit AirPods.
- [ ] Die Intervallknöpfe lassen sich mit dem Daumen treffen: bei „bis Terz“ vier in einer
      Reihe, bei „bis Oktave“ zehn in zwei Reihen. Mit großer Schrift steht darin nur das
      Kürzel, Haken und Kreuz rücken darunter, nichts ragt heraus.
- [ ] Nach „Prüfen“ klingen die zwei Töne von selbst für sich, ruhig und etwas langsamer. Die
      Punkte gleiten in ihre Höhen, unter jedem Ton der Schritt in ihn hinein.
- [ ] Nach einem Fehler: „Unterschied hören“ spielt erst mit deinem Intervall, dann wie im
      Lied, und darüber steht, was gerade klingt. Die Eselsbrücke passt zur Richtung.
- [ ] Am Ende zählt die Runde fürs Tagesziel (Startseite).

## 16. Große Textgröße

Einstellungen → Darstellung → Textgröße ganz nach rechts (150 %).

- [ ] Üben → „Intervalle frei üben“ mit allen Intervallen bis zur Oktave: Die Antwortknöpfe
      stehen zu zweit, kein Name bricht mitten im Wort („Quin-te“ ohne Strich wäre ein Fehler).
      Oben steht der Titel über die ganze Breite, Frage und Uhr darunter in einer Zeile.
- [ ] „Ton einschalten“ vor der ersten Lektion: „Tippe zum Starten“ steht in einer Zeile.
- [ ] Üben → Klänge → Rhythmus: „Zusammengesetzte Taktarten“ bricht höchstens mit Trennstrich
      um, „Alle anhören“ steht darunter rechts.
- [ ] Sobald im Melodiediktat „Nur Rhythmus“ offen ist: Die fünf Notenwerte stehen zu dritt und
      zu zweit, „Ganze“ und „Sechzehntel“ sind ganz zu lesen.
- [ ] Die untere Leiste bleibt flach, „Einstellungen“ passt in eine Zeile.
- [ ] Einstellungen: Passt neben einen Schalter kein ganzes Wort mehr, steht er unter seiner
      Beschriftung; „Bewegung reduzieren“ bricht nicht als „Bewegun-g“.
- [ ] Ein Kurs mit „Kennenlernen 2“ im Pfad (etwa Harmonik): Die Nummer bleibt am Wort, das
      Wort trennt höchstens mit Strich („Kennen-“ über „lernen 2“).
- [ ] Statistik → Details → Verwechslungen: Die Zeilennamen stehen auf mehreren Zeilen und
      bleiben links stehen, wenn du das Raster zur Seite wischst.

## 17. Singen im Lied

- [ ] Liederbuch → „Alle meine Entchen“ → „Nachsingen“: Nach „Mikrofon einschalten“ klingt
      einmal der Grundakkord, dann die erste Zeile, so laut und klar wie in den
      Gesangslektionen.
- [ ] „Singen“ tippen und die Zeile auf „la“ singen. Ohne Kopfhörer spielt Ohrwerk nichts,
      solange du singst. Nach einer kurzen Pause hinter dem letzten Ton ist die Aufnahme
      fertig, auch wenn du „Ent-chen“ auf einem Ton abgesetzt singst.
- [ ] Zwischen den Zeilen und nach „Nochmal singen“ fragt niemand wieder nach dem Mikrofon.
      Auf dem Ergebnis verschwindet nach etwa zwei Sekunden der orange Punkt oben am Rand:
      Das Mikrofon ist aus.
- [ ] Die Rückmeldung gleitet von unten hoch. Nach einem Treffer steht „Weiter“ unten am
      Daumen, nach einem Fehler „Nochmal singen“.
- [ ] „Stille Nacht“ in C-Dur → „Aus dem Kopf singen“: Ohne gemessenen Stimmumfang schlägt
      Ohrwerk F-Dur vor. Nur der erste Ton jeder Zeile klingt; „Zeile vorspielen“ hilft, die
      Zeile zählt dann aber nicht als auf Anhieb.
- [ ] Am Ende lässt sich jede Zeile nachhören. Auf der Liedseite steht unter „Nachsingen“ das
      beste Ergebnis, und das Lied zählt fürs Tagesziel (Startseite).

## 18. Welches Lied?

- [ ] Üben → „Mit Liedern“ → „Welches Lied?“ mit eingeschaltetem Stummschalter: Die Stelle
      klingt sofort, ohne Begleitung. Vor dem Prüfen stehen weder Titel noch Tonart da, und
      die Punkte liegen auf einer Linie.
- [ ] Die vier Titel lassen sich mit dem Daumen treffen, auch lange wie „Kuckuck, Kuckuck,
      ruft’s aus dem Wald“. Mit großer Schrift brechen sie in ihren Knöpfen um, nichts ragt heraus.
- [ ] Nach „Prüfen“ klingt die Stelle wie im Lied, mit Begleitung, und die Punkte gleiten in
      ihre Höhen. „Ganzes Lied“ spielt das Lied von vorn; die Punkte leuchten erst, wenn die
      Stelle kommt.
- [ ] Nach einem Fehler: „Unterschied hören“ spielt erst den Anfang deiner Wahl, dann die
      Stelle, und darüber steht, was gerade klingt.
- [ ] „Nur Rhythmus“ und „Mittendrin“ bleiben nach dem Schließen der App eingestellt. Nach dem
      Prüfen spielt „Wie gefragt“ die Stelle noch einmal so, wie sie gefragt war.
- [ ] Am Ende zählt die Runde fürs Tagesziel (Startseite). Ein Lied, das danebenlag, kommt in
      der nächsten Runde wieder, in einer anderen Tonart.

## 19. Improvisieren

- [ ] Üben → „Frei üben“ → „Improvisieren“ mit eingeschaltetem Stummschalter: Nach „Band
      starten“ spielen Schlagzeug, Bass und E-Piano sofort, und die Runde geht ohne Lücke in
      die nächste über („Runde 2“ oben).
- [ ] Die Punkte auf den Tasten springen kurz vor jedem Taktstrich zum nächsten Akkord, und im
      Akkordblatt leuchten die Schläge des klingenden Takts mit.
- [ ] Beim Spielen auf der Klaviatur klingt jeder Ton sofort, auch zwei Töne zugleich. Die Band
      gerät dabei nicht ins Stocken.
- [ ] Hilfe und Schlagzeug lassen sich im Spiel umschalten, das Schlagzeug ab dem nächsten Takt.
      Begleitung, Tonart und Tempo erscheinen erst nach „Anhalten“.
- [ ] Handy sperren oder in eine andere App wechseln: Die Band hört auf, und beim Zurückkommen
      steht die Auswertung da.
- [ ] Mit großer Schrift passen die Akkordnamen in ihre Takte, und die Werte der Auswertung
      bleiben auf einer Zeile.

## 20. Echo

- [ ] Üben → „Frei üben“ → „Echo“ mit eingeschaltetem Stummschalter: Nach „Echo starten“
      spielt die Band, und im ersten Takt spielt das Klavier deutlich hörbar eine kurze Melodie
      vor. Oben steht „Melodie 1“, groß darunter „Hör zu“.
- [ ] Hochkant steht die Klaviatur in einer Reihe von e¹ bis f², und die erste Taste heißt
      „e¹“. Quer sind es zwei Oktaven.
- [ ] Mit Hilfe „Tasten“ leuchtet beim Vorspielen jede Taste in Messing, solange sie klingt.
      Einen Viertelschlag vor dem nächsten Takt steht „Jetzt du“ da, und nichts leuchtet mehr.
- [ ] Die Melodie gleich nachspielen: Am Ende des Taktes steht „Genau.“ mit Haken da, und wer
      auch den Rhythmus trifft, liest dazu „Auch im Rhythmus.“ Ein falscher erster Ton ergibt
      „Daneben.“ mit dem Hinweis, dass schon der erste Ton anders war.
- [ ] Jede Melodie kommt zweimal („Noch einmal hören“, „Noch einmal du“), dann folgt
      „Melodie 2“. Im Akkordblatt steht unter jedem Takt „Hören“ oder „Du“.
- [ ] Nach „Anhalten“: Auswertung mit „Nachgespielt“, „Davon genau“ und einem Vorschlag. Unter
      „Zum Nachhören“ spielt „Anhören“ eine verpasste Melodie mit ihrem Akkord vor.
- [ ] Handy sperren oder in eine andere App wechseln: Die Band hört auf, und beim Zurückkommen
      steht die Auswertung da.
- [ ] Mit großer Schrift passen „Hören“ und „Du“ in ihre Takte, und „Melodie 2“ bricht unter
      „Zum Nachhören“ nicht mitten im Wort um.

## 21. Melodien nachspielen in einer Reihe

- [ ] Nach Gehör spielen → „Volkslied-Anfänge“, hochkant: Die Klaviatur steht in einer Reihe,
      meist genau eine Oktave ab dem Grundton, und die Taste ganz links trägt ihren Namen. Jeder
      Ton der Melodie liegt darauf, und ein höherer Ton liegt immer weiter rechts.
- [ ] Dasselbe quer gedreht: Die Klaviatur zeigt wieder den ganzen Ausschnitt mit ein paar
      Tasten Luft links und rechts.
- [ ] „Melodie und Akkorde“: Die rechte Hand spielt oben in einer Reihe, die linke Hand darunter
      ebenso.
- [ ] **Liederbuch** → „Alle meine Entchen“ → Heraushören, hochkant: eine Reihe von c¹ bis c², die
      erste Taste heißt „c¹“. „Bruder Jakob“ in G-Dur passt mit schmaleren Tasten ebenfalls in eine
      Reihe. Nur Greensleeves, Für Elise und Stille Nacht in B- und Es-Dur bleiben zweireihig.

## 22. Klaviatur-Fragen in einer Reihe

- [ ] Intervalle → „Intervalle spielen: aufwärts“, hochkant: Die Klaviatur beginnt links beim
      markierten Startton und reicht gut eine Oktave nach rechts, in einer Reihe. „Abwärts“
      ebenso, nur steht der Startton rechts.
- [ ] Akkorde → „Dreiklänge nachspielen“: Grundton bis Oktave in einer Reihe, jeder Griff liegt
      beisammen.
- [ ] Musiklehre → „Weiße Tasten“: eine Oktave von c¹ bis c². „Ganz- und Halbtonschritte“: Die
      beiden markierten Tasten stehen nebeneinander in einer Reihe, auch h und c.
- [ ] Tonhöhe → „Ton finden: ganze Oktave“: c¹ bis d² in einer Reihe. Nur „Ton finden von jedem
      Ton aus“ bleibt zweireihig.
- [ ] Nach Gehör spielen → „Grundtöne im Bass“ und „Begleiten mit I, IV, V“: je eine Reihe.
- [ ] Quer gedreht: überall wieder die ganze Klaviatur.

## 23. Klaviatur ohne Scrollen

- [ ] Intervalle → „Intervalle spielen: aufwärts“, hochkant in Safari mit eingeblendeten Leisten:
      Beim Start jeder Frage steht die ganze Klaviatur samt Tastennamen über „Prüfen“, ohne zu
      scrollen. Die Klangplatte ist kleiner als bei Auswahlfragen.
- [ ] Links neben „Prüfen“ liegt ein runder Abspielknopf. Er spielt die Frage noch einmal, wie
      die Platte oben.
- [ ] Nach Gehör spielen → „Begleiten mit I, IV, V“: Klaviatur und „Akkord übernehmen“ stehen
      beim Start über „Prüfen“. Kein Satz über das MIDI-Keyboard.
- [ ] Nach dem Prüfen schiebt das Rückmeldeblatt die Antwort sichtbar darüber; nichts
      verschwindet unter dem Kopf.
- [ ] Einstellungen → Schrift auf 150 %: Die Klaviatur ist so hoch wie vorher, nur ihre Namen
      sind größer.
- [ ] Quer gedreht: kein zweiter Abspielknopf, nichts rollt beim Start einer Frage.

## 24. Melodiediktat in einer Reihe

- [ ] Melodiediktat → „Drei Töne“, hochkant in Safari mit eingeblendeten Leisten: Die Klaviatur
      steht in einer Reihe (eine Oktave) ganz über „Prüfen“, das Notenblatt darüber ganz im Bild,
      ohne zu scrollen.
- [ ] Beim Laden der Frage springt nichts nach unten, auch nicht, wenn die Notenbilder einen
      Moment später erscheinen.
- [ ] Alle Töne eintippen: Die Tasten bleiben, wo sie sind, und „Prüfen“ zeigt „Richtig“.
- [ ] In den ersten vier Lektionen (C-Dur) gibt es keinen Knopf „Umdeuten“, in „Moll“ und
      „Chromatische Wechselnoten“ schon.
- [ ] „Dreiklangssprünge“: Die Klaviatur zeigt eine oder zwei Reihen, und jeder Ton der Melodie
      liegt darauf.
- [ ] Musiklehre → „Violinschlüssel“ und Rhythmus → „Viertel und Halbe“: Auch hier rutscht nach
      dem Laden einer Frage nichts nach.
- [ ] „Basslinien“ über den iPhone-Lautsprecher: Die Kadenz vor der Basslinie klingt voll, mit
      deutlich hörbarem Bass. Danach kommt die Basslinie tiefer als die Kadenz (D-164).
- [ ] Eigene Übung mit „Basslinien“ aus der Harmonik und nur der Klangfarbe Sinus, über den
      iPhone-Lautsprecher: Die Basstöne sind deutlich zu hören, sie klingen weich und etwas
      orgelartig. Mit Kopfhörern klingt der Sinus in der Mitte so rein wie bisher (D-165).
- [ ] Üben → „Hörschwelle messen“: Die Töne klingen rein, ohne Beiklang (D-165).

## 25. Weitermachen, wo du warst

- [ ] Eine Lektion beginnen, zwei oder drei Fragen beantworten, dann die App ganz schließen (in
      der App-Übersicht nach oben wischen) und neu öffnen: Die Startseite zeigt „Weitermachen, wo
      du warst“ mit der Lektion und „3 von 8 Fragen beantwortet“.
- [ ] „Weitermachen“: Ton einschalten, und es geht ohne Hörphase bei der nächsten Frage weiter.
      Am Ende stimmt die Zusammenfassung (alle Fragen gezählt).
- [ ] Dasselbe beim Tagestraining: Auf der Startseite steht „Unterbrochen bei Frage 3 von …“.
- [ ] Lektion über den Kurs öffnen, während ein Stand gespeichert ist: Nachfrage mit „Bei Frage …
      weitermachen“ und „Von vorn beginnen“.
- [ ] „Verwerfen“ auf der Startseite: Danach steht wieder der Vorschlag da.
- [ ] Die App unterwegs eine Weile im Hintergrund lassen (Kamera, andere Apps), dann zurück: Läuft
      sie noch, geht es einfach weiter, sonst über die Startseite.
- [ ] Statistik → Übungszeit: Auch eine nie fortgesetzte Lektion zählt mit ihrer Zeit bis zur
      letzten Antwort (spätestens beim nächsten Öffnen nach einer halben Stunde).

## 26. Akkorde so laut wie Töne

- [ ] Mit Kopfhörern Akkorde → „Dur oder Moll?“, danach Intervalle → erste Lektion: Die Akkorde
      klingen so laut wie die Intervalle, nicht gedämpft (D-166).
- [ ] Mehrstimmiges Hören → „Wie viele Töne? (4–6)“: Vier-, Fünf- und Sechsklänge klingen gleich
      laut. Am Klang allein lässt sich die Zahl nicht erraten (D-166).
- [ ] Klangprüfung → Drone: Mit „Quinte dazu“ klingt der liegende Klang so laut wie ohne (D-166).

## 27. Begleiten in Moll

- [ ] Liederbuch → Greensleeves → „Akkorde heraushören“: Sieben Akkordknöpfe (Am, C, Dm, Em, E, F,
      G) passen ohne seitliches Scrollen, die Begleitung klingt mit (D-167).
- [ ] Liederbuch → Drunken Sailor → „Im Takt begleiten“: Am und G wechseln an den richtigen
      Stellen, das Akkordblatt passt auf den Bildschirm (D-167).
- [ ] Lernen → Nach Gehör spielen → Einheit 18 „Lieder in Moll begleiten“: Lernheft mit
      Hörbeispielen, erste Lektion mit Drunken Sailor. Die Klaviatur steht beim Start über
      „Prüfen“ (D-167).

## 28. Begleitung im Takt

- [ ] Liederbuch → Hänschen klein → „Anhören“ mit „Mit Begleitung“: Der Grundton kommt auf 1 und
      3, der Akkord auf 2 und 4, wie zwei Hände am Klavier. Die Melodie bleibt auf jedem Ton
      gleich laut, auch auf der Eins (D-168).
- [ ] Liederbuch → Kuckuck, Kuckuck (3/4) und Row, Row, Row Your Boat (6/8) anhören: Kuckuck
      klingt als Walzer (Grundton, Akkord, Akkord), Row in zwei Schritten je Takt (D-168).
- [ ] Mit Kopfhörern und über den Lautsprecher: Die Begleitung trägt, ohne die Melodie zu
      verdecken, und klingt nicht lauter als vorher (D-168).

## 29. Noten zum Mitlesen

- [ ] Liederbuch → Zum Geburtstag viel Glück → „Noten mitlesen“ einschalten: Die Melodie steht in
      gleichmäßigen Zeilen, der Auftakt vorn in der ersten, die Akkorde gut lesbar darüber. Nichts
      ragt seitlich heraus (D-169).
- [ ] „Anhören“: Der klingende Takt leuchtet leise auf und wandert im Takt der Musik mit, auch mit
      Bluetooth-Kopfhörern. Die Seite scrollt mit, sodass die nächste Zeile im Bild bleibt. Wischt
      man selbst, bleibt die Seite stehen; „Anhalten“ löscht die Markierung (D-169).
- [ ] „Stufen statt Akkordnamen“ einschalten und die Tonart wechseln: Die Stufen bleiben gleich,
      die Vorzeichnung wechselt. Mit großer Schrift wachsen die Akkorde mit, hell und dunkel gut
      lesbar (D-169).

## 30. Lead Sheet nach dem Prüfen

- [ ] Lernen → Nach Gehör spielen → Lead Sheet nach Gehör → Lektion 1, eine Frage richtig
      beantworten: Unter der Antwort steht das Stück als Lead Sheet, die Akkorde gut lesbar über den
      Noten, direkt über der Rückmeldung im Bild. Der letzte Akkord ist derselbe wie der erste, und
      „Richtige Antwort“ endet hörbar auf der Tonika (D-170).
- [ ] Eine Frage falsch beantworten: Die markierten Töne bleiben im Bild. Mit einem Wisch steht
      das Lead Sheet ganz über der Rückmeldung, nichts ragt seitlich heraus (D-170).
- [ ] Mit großer Schrift und im hellen Design: Akkorde und Noten bleiben lesbar, auch bei langen
      Liedern in „Beide Hände: lange Lieder“ (D-170).
- [ ] Lektion 1 von „Lead Sheet nach Gehör“ ganz spielen: Die Akkordfolgen wechseln, auch mit vi
      (etwa Am in C-Dur). Jedes neue Stück endet mit V und dann I, und vor dem Schlusston klingt im
      letzten Takt noch die Dominante (D-171).
- [ ] Lektion 5 „Neue Stücke in Moll“: Die Stücke klingen nach Moll und enden mit V – i, etwa
      Am – Dm – E – Am. Im Lead Sheet steht der Leitton mit Vorzeichen (gis in a-Moll), und der
      Lösungstext nennt ihn genauso, nicht „as“ (D-172).

## 31. Tonnamen passend zur Musik

- [ ] Akkorde → „Dreiklänge nachspielen“, ein paar Fragen erst falsch beantworten: E-Dur heißt
      „e gis h“, Des-Dur „des f as“, nie gemischt wie „cis f as“. Die gewählten Tasten unter der
      Klaviatur heißen genauso wie in der Lösung (D-173).
- [ ] Absolutes Gehör mit gis: Die Lösung heißt „Gis (gis¹)“ und bei Akkorden „As-Dur-Akkord“
      oder „gis-Moll-Akkord“ (D-173).
- [ ] Die Tasten selbst sind beschriftet wie immer, auch wenn die Lösung gis statt as sagt
      (D-173).
- [ ] Ein übermäßiger Akkord auf A oder H, etwa „A+: a cis¹ eis¹“: Darunter steht leise „Eis ist
      die Taste F.“, gut lesbar hell und dunkel, und „Weiter“ bleibt ohne Wischen erreichbar
      (D-174).

## 32. Apple-Stil mit Sand

- [ ] Die Schrift ist SF Pro, die Schrift des iPhones selbst (D-180). Titel stehen groß und fett
      wie in den Apple-Apps, lange Titel wie „Melodiediktat“ passen in eine Zeile.
- [ ] Die Tab-Leiste schwebt als Kapsel über dem Home-Balken, seitlich mit Abstand zum Rand.
      Was darunter durchscrollt, scheint verschwommen durch; Beschriftungen bleiben lesbar.
      Der gewählte Tab ist Messing, beim Wechsel gleitet die helle Linse mit.
- [ ] Ganz unten auf langen Seiten (etwa Einstellungen) lässt sich die letzte Zeile über die
      Leiste scrollen, nichts bleibt dahinter verborgen.
- [ ] Karten tragen dasselbe feine Sandkorn wie der Hintergrund, hell wie dunkel; beim Scrollen
      ruckelt nichts.
- [ ] Auf Unterseiten steht oben links ein Zurück-Link in Messing mit dem Namen der Seite
      darüber (etwa „‹ Üben“). Er führt dorthin zurück.
- [ ] Die Schalter in den Einstellungen sind so groß wie die in der Einstellungen-App des
      iPhones und lassen sich gut treffen.
- [ ] Eine Lektion nach ein paar Fragen verlassen und die App neu öffnen: Auf der Startseite
      liegt „Weitermachen, wo du warst“ auf einer Karte wie die anderen Blöcke.
- [ ] Einstellungen → Textgröße auf 150 %: Der Seitenrand bleibt so schmal wie vorher, und kein
      Wort bricht mitten im Wort ohne Trennstrich, auch nicht „Einstellungen“ neben der Lupe,
      „Meilenstein“ im Kurspfad oder lange Namen in der Klangbibliothek.

## 33. Bedienung wie eine iPhone-App

- [ ] Lernen → einen Kurs öffnen: Die Kursseite schiebt sich von rechts herein, „Lernen“ weicht
      ein Stück nach links und wird dunkler. „‹ Alle Kurse“ schiebt sie wieder nach rechts weg.
- [ ] In Safari vom linken Rand nach rechts wischen: Die Seite geht zurück, und danach schiebt
      oder flackert nichts ein zweites Mal. In der installierten App ebenso: iOS bietet die Geste
      dort seit Version 12.2 an, Apple dokumentiert es aber nicht. Zurück geht es in jedem Fall
      mit „‹“ oben links.
- [ ] Auf „Lernen“ weit nach unten scrollen, einen Kurs öffnen und zurück: Die Liste steht wieder
      an derselben Stelle.
- [ ] Eine Lektion starten: Sie kommt als Blatt von unten und deckt die Tab-Leiste zu.
      „Beenden“ schiebt sie nach unten weg, darunter liegt der Kurs an seiner Stelle.
- [ ] Zwischen den Tabs wechseln: Die Seite wechselt sofort, ohne Schieben. Lernen → Intervalle,
      dann Statistik, dann wieder Lernen: Intervalle ist noch offen. Noch einmal auf „Lernen“
      tippen führt zur Kursliste, dort noch einmal nach oben.
- [ ] Auf einer langen Seite nach unten scrollen: Sobald der große Titel oben verschwindet,
      blendet unter der Uhrzeit eine matte Leiste mit dem Titel klein in der Mitte ein, auf
      Unterseiten mit „‹“ und dem Namen der Seite davor. Die Leiste antippen scrollt nach oben, der
      Winkel geht zurück.
- [ ] In einer Lektion „Beenden“ tippen: Das Blatt „Lektion beenden?“ hat oben einen kleinen
      Griff. Nach unten ziehen: Es folgt dem Finger, der Hintergrund hellt auf. Kurz gezogen
      federt es zurück, weit gezogen oder kräftig geschnippt geht es zu. Nach oben gibt es nur mit
      Widerstand nach, und beim Zurückfedern lässt es sich wieder greifen.
- [ ] Zweimal schnell auf „Nochmal hören“ tippen: Die Seite zoomt nicht. Lange auf einen Knopf
      drücken: Kein Menü zum Kopieren, nichts wird markiert.
- [ ] Ein Schalter in den Einstellungen: Beim Drücken wird sein Knopf breiter, beim Umschalten
      tickt es leicht (ab iOS 18).
- [ ] Tagesziel in den Einstellungen wechseln: Der Knopf gleitet zur neuen Wahl.
- [ ] In Safari ohne Installation hat die Leiste oben genau die Farbe des Hintergrunds, hell wie
      dunkel.
- [ ] Oben oder unten über das Ende einer Seite hinausziehen: Die Seite federt nach, lädt aber
      nicht neu.

## 34. Bedienung wie eine iPhone-App, Teil 2

- [ ] Die installierte App öffnen, einen Kurs öffnen und weit nach unten scrollen. Die App in der
      App-Übersicht nach oben wegwischen und wieder öffnen: Sie steht im selben Kurs an derselben
      Stelle, und die anderen Tabs wissen noch, wo sie waren. Nach mehr als 30 Minuten beginnt sie
      wieder auf der Startseite.
- [ ] Mitten in einer Lektion die App wegwischen und wieder öffnen: Die Startseite bietet
      „Weitermachen, wo du warst“ an.
- [ ] In den Einstellungen einen Schalter umlegen: Es tickt, auch ab iOS 26.5. „Vibration“
      ausschalten: Danach ticken die anderen Schalter nicht mehr.
- [ ] In einer Lektion eine richtige Antwort antippen: Es tickt einmal. Eine falsche Antwort:
      kein Tick. Bei Fragen mit „Prüfen“ (zum Beispiel Grundton im Lied) ebenso.
- [ ] Einstellungen → Bedienungshilfen → Anzeige & Textgröße → „Kontrast erhöhen“ einschalten:
      Nebentexte, Linien und Flächen werden kräftiger, die Tab-Leiste deckend, das Korn leiser.
      Wieder aus: alles wie vorher.
- [ ] Auf einer Hauptseite ganz oben weiter nach unten ziehen: Die große Überschrift wächst ein
      wenig mit und geht beim Loslassen zurück. Mit „Bewegung reduzieren“ bleibt sie ruhig.

## 35. Textgröße wie am iPhone

- [ ] Einstellungen → Anzeige & Helligkeit → Textgröße zwei Stufen größer stellen, dann Ohrwerk
      öffnen (oder zurück in die App): Alle Texte und Knöpfe sind größer, ohne Sprung beim Start.
      In den Einstellungen von Ohrwerk steht unter „Textgröße“: „… zusätzlich zur Textgröße deines
      iPhones. Zusammen gerade …“.
- [ ] Die Textgröße im iPhone zurück auf die Mitte: Ohrwerk sieht aus wie vorher, der Zusatz ist
      weg. Eine kleinere Textgröße im iPhone macht Ohrwerk nicht kleiner.
- [ ] Bedienungshilfen → Anzeige & Textgröße → Größerer Text mit ganz großer Schrift: Ohrwerk wird
      höchstens 150 % groß, nichts ragt aus Seite oder Kasten.

## 36. Bildschirm bleibt an, solange geübt wird

- [ ] Automatische Sperre auf 30 Sekunden stellen (Einstellungen → Anzeige & Helligkeit →
      Automatische Sperre). Im Liederbuch „Singen“ starten und eine Minute singen, ohne den
      Bildschirm zu berühren: Er bleibt an, das Singen läuft weiter.
- [ ] Improvisieren mit Begleitung oder das Metronom im Sound-Check laufen lassen und das iPhone
      hinlegen: Der Bildschirm bleibt an, solange es klingt.
- [ ] In einer Lektion das iPhone drei Minuten liegen lassen, ohne dass etwas klingt: Danach dunkelt
      es ab und sperrt wie gewohnt. Eine Berührung vorher, und die drei Minuten beginnen neu. Das
      gilt auch bei einer Gesangsfrage, solange niemand singt.
- [ ] Auf der Startseite oder im Lernheft, ohne dass etwas klingt: Das iPhone sperrt nach seiner
      eigenen Zeit, wie bei jeder App.

## 37. Startbild wie eine App

- [ ] Zuerst sichern: Einstellungen → Daten → „Backup speichern“, etwa in iCloud Drive. Das
      Entfernen vom Home-Bildschirm kann den Lernstand der installierten App und die Aufnahmen aus
      „Heraushören“ löschen (die sind nicht im Backup).
- [ ] Ohrwerk vom Home-Bildschirm entfernen, in Safari öffnen und wieder „Zum Home-Bildschirm“
      hinzufügen. iOS übernimmt die Startbilder nur beim Hinzufügen. Danach in der App „Backup
      laden“.
- [ ] Die App in der App-Übersicht nach oben wegwischen und neu öffnen: Sie startet im dunklen
      Grund statt weiß. Das Sandkorn legt sich danach weich darauf, nichts springt.
- [ ] Das iPhone quer halten und die App öffnen, am iPad hochkant und quer: jedes Mal dunkel.

## 38. Tastatur wie am iPhone

- [ ] Auf „Lernen“ oben rechts die Lupe antippen: Die Suche öffnet mit offener Tastatur, ohne
      zweites Antippen. Gleich lostippen: Die Buchstaben landen im Suchfeld.
- [ ] Einen Vorschlag wie „Metronom“ antippen: Die Tastatur geht zu, die Treffer liegen frei.
- [ ] Wieder ins Suchfeld tippen und über die Treffer wischen: Die Tastatur geht zu.
- [ ] Üben → Eselsbrücken, bei einem Intervall ein Lied hinzufügen: Im Liedtitel heißt die
      Return-Taste „Weiter“ und springt zur Notiz, dort heißt sie „Fertig“ und speichert.
- [ ] Üben → Eigene Übungen → Neue Übung: Im Namen heißt die Return-Taste „Fertig“ und schließt die
      Tastatur.

## 39. Updates kommen leise

Diese Version kommt noch einmal mit dem Hinweis „Eine neue Version ist verfügbar“. Leise kommen
erst die Versionen danach.

- [ ] Nach der nächsten neuen Version: die App öffnen, auf „Lernen“ etwas herunterscrollen und zum
      Home-Bildschirm wechseln. Nach ein paar Sekunden wieder öffnen: dieselbe Seite an derselben
      Stelle, und kein Hinweis „Neu laden“ erscheint.
- [ ] Mitten in einer Lektion zum Home-Bildschirm wechseln und zurückkommen: Die Lektion läuft
      weiter, nichts lädt neu.
- [ ] Eine Lektion abbrechen, sodass auf „Start“ die Karte „Weitermachen, wo du warst“ steht: Solange
      sie da ist, wartet eine neue Version, und die Lektion lässt sich immer fortsetzen.

## 40. Statistik mit dem Finger ablesen

- [ ] Statistik öffnen und unter „Letzte 7 Tage“ auf eine Säule tippen: Über dem Diagramm stehen
      ihr Tag und ihre Übungszeit, die anderen Säulen werden blasser. Noch einmal tippen: weg.
- [ ] Den Finger auf eine Säule legen und seitlich am Diagramm entlangfahren: Die Anzeige wandert
      mit, die Seite bleibt stehen.
- [ ] Über dem Diagramm senkrecht wischen: Die Seite scrollt wie immer, und nichts erscheint.

## 41. Seiten kommen fertig

- [ ] Die installierte App schließen (aus der App-Übersicht wegwischen) und neu öffnen: Die
      Startseite erscheint mit Tagesziel, Streak und „Weiter lernen“ auf einmal, nicht Stück für
      Stück.
- [ ] Zwischen Start, Üben und Statistik hin und her tippen: Die Linse gleitet sofort zum neuen
      Tab, und jede Seite kommt fertig herein. Nach dem Antippen vergeht kaum merklich Zeit.
- [ ] Eine Lektion beenden und zurück auf die Startseite: Tagesziel und Wochenplatten zeigen
      gleich den neuen Stand.

## Schon automatisch geprüft

Diese Punkte prüft die Testreihe bei jedem Push in Chromium. Auf dem iPhone sind sie trotzdem
einen Blick wert.

- **Größen**: Handy hochkant (390 × 844), iPhone 14 Pro Max hoch und quer (430 × 932 und
  932 × 430). Auf keiner Seite läuft etwas seitlich über den Rand.
- **Offline**: Nach dem ersten Besuch kommen alle Dateien der App aus dem Speicher (über 40
  Dateien, auch die Klavier-Samples und die Ersatzschrift für Geräte ohne SF Pro). Eine ganze Lektion mit Klavier, Notenbild und
  Statistik läuft ohne Netz (`e2e/offline.spec.ts`).
- **Start**: Die Startseite steht in unter 2 Sekunden (`e2e/performance.spec.ts`). Gemessen:
  etwa 0,6 s bei iPhone-ähnlichem WLAN, 0,4 s als installierte App.
- **Barrierefreiheit**: axe ohne Befund auf allen Hauptseiten in hellem und dunklem Design. Eine
  ganze Lektion lässt sich nur mit der Tastatur spielen (`e2e/a11y.spec.ts`).
- **Große Textgröße**: Bei 150 % auf 320 und 390 px bricht in Klangbibliothek, Kursseiten,
  Prüfungsliste, Liederbuch, Einstellungen, Statistik, Lizenzen, Hörphase, Antwortknöpfen,
  Notenwerten, beim Singen im Lied, bei „Welches Lied?“, beim Improvisieren und bei Echo kein Wort mitten im Wort; wo getrennt wird, steht ein Trennstrich. Nichts ragt aus
  einem Knopf, und Antwortnamen werden höchstens auf 85 % verkleinert (`e2e/large-text.spec.ts`).
