# Konzept: die Anwendung geht online

Stand 26. September 2026, Entscheide bis 12. Oktober (§14). Die Abschnitte 1–9
beschreiben die damals volle Fassung; was am 5. Oktober weggefallen ist
(Planer, Satzpaare, Logbuch, Reiter Giesswasser und Nährstoffe, «Wesentlich»),
steht in §11.

Auslöser: Messungen sollen hinten am Tank per Handy
eingetragen werden, Laboranalysen sollen für alle sofort sichtbar sein, und
das Beprobungsschema ändert sich auf zwei Einsendungen pro Monat mit
Satzpaaren. Das Dokument sagt, was gebaut wird, was sich dadurch an den
bisherigen Leitplanken ändert, und was noch zu entscheiden ist.

---

## 1 · Was sich grundsätzlich ändert

Bisher: **eine Datei, ein Mensch, ein bewusster Speicherschritt.** Die Datei
wandert per Mail oder Ordner. Zwei Leute, die gleichzeitig arbeiten, haben
zwei Stände.

Neu: **ein gemeinsamer Bestand auf einem Server, mehrere Menschen, zwei
Rollen.** Was eingetragen ist, sehen alle. Die Datei bleibt als Kopie zum
Mitnehmen – aber sie ist nicht mehr der Ort, wo die Wahrheit liegt.

Das berührt zwei Leitplanken aus `BRIEFING.md` §9, und zwar bewusst:

| Leitplanke | bisher | neu |
|---|---|---|
| 1 · eine HTML-Datei | das ganze Werkzeug | **bleibt für die Admin-Ansicht**; dazu kommen eine zweite kleine Seite fürs Handy und ein kleiner Server. Ohne Server – doppelt geklickt vom Ordner – funktioniert die Admin-Datei weiterhin genau wie heute. |
| 2 · kein Automatismus beim Speichern | Speichern nur auf Knopfdruck | **online wird laufend gespeichert.** Wenn zwei Leute denselben Bestand haben, ist der ungesicherte Stand in einem Browserfenster genau das, was verloren geht. Der Knopf «Sichern» bleibt als *Kopie herunterladen*. |

Alles andere bleibt: kein localStorage als Datenablage, Firefox, Deutsch,
kein `onclick`, keine erfundene Sicherheit, keine Dosierempfehlung.

---

## 2 · Die Teile

```
                     ┌──────────────────────────────┐
   Admin (Büro)  ──▶ │  basilikum.html   (wie heute) │──┐
                     └──────────────────────────────┘  │   PUT /api/bestand
                                                       │   POST /api/messung
                     ┌──────────────────────────────┐  │   POST /api/ereignis
   Arbeiter (Tank) ─▶│  erfassen.html    (Handy)     │──┤
                     └──────────────────────────────┘  │
                                                       ▼
                                   ┌──────────────────────────────┐
                                   │  server.js  (eine Datei,     │
                                   │  ohne Abhängigkeiten)        │
                                   │  · Zugang: zwei Passwörter   │
                                   │  · daten/bestand.json        │
                                   │  · Sicherungen, rotierend    │
                                   └──────────────────────────────┘
```

> **Nachtrag 30. September:** Der Betrieb will **kein Passwort und kein
> Login.** `/` öffnet direkt das Dashboard, `/maske` die Eingabemaske (per
> QR-Code am Tank), die nur nach dem Namen fragt und keinen Link ins
> Dashboard hat. Die Rollen unten gibt es weiter – aber nur, wenn jemand
> die Passwörter als Umgebungsvariable setzt (siehe §9, Punkt 11).

**`server.js`** — eine Datei, reines Node ohne `npm install`. Liefert die zwei
Seiten aus, hält den Bestand als JSON-Datei, schreibt bei jeder Änderung eine
datierte Sicherungskopie, und kennt – freiwillig – zwei Rollen:

| Rolle | Passwort | darf |
|---|---|---|
| `admin` | `ADMIN_PASSWORT` | alles: Bestand lesen und schreiben, beide Seiten |
| `hinten` | `MASKE_PASSWORT` (auch `HINTEN_PASSWORT`) | Messungen und Beigaben eintragen, den Kontext dafür lesen (Stellen, Produkte, letzte Werte) – **nicht** den ganzen Bestand |

Der Browser fragt das Passwort einmal ab und merkt es sich. Kein
Benutzerkonto je Person – aber jeder Eintrag trägt ein Kürzel, damit man
sieht, wer gemessen hat.

**`erfassen.html`** — die Handy-Seite. Ein Bildschirm, keine Reiter:
Datum, Stelle (vorne/hinten, aus den zugeordneten Stellen), pH, EC, **O₂**,
Temperatur, Kürzel. Darunter «Beigabe»: Produkt antippen (Biovin, Epsotop,
Zitronensäure …), Menge, je Reservoir, Notiz. Abschicken, Bestätigung mit
dem Eintrag und den letzten Werten daneben («gestern pH 6,1»). Bricht das
Netz weg, wartet der Eintrag in einer Warteschlange und geht beim nächsten
Öffnen raus – hinten im Gewächshaus ist der Empfang nicht Sache der App.

**`basilikum.html`** — merkt beim Start selbst, ob ein Server da ist:

- **vom Ordner geöffnet** → alles wie bisher, Datei-Modus.
- **vom Server geladen** → Bestand vom Server, Änderungen gehen nach kurzem
  Warten (1,5 s Ruhe) automatisch hoch, oben rechts steht der Stand:
  *gesichert 14:32* · *wird gesichert…* · *nicht erreichbar – 3 Änderungen
  warten*. Alle 30 s wird nachgesehen, ob jemand anders etwas eingetragen
  hat; wenn ja und hier nichts offen ist, wird stillschweigend aufgefrischt.

---

## 3 · Gleichzeitigkeit – wer gewinnt?

Die Frage, die bei «online» alles entscheidet, und die Antwort ist klein:

- **Messungen und Beigaben werden angehängt, nie ersetzt.** Zwei Leute können
  gleichzeitig eintragen, es kollidiert nichts.
- **Alles andere** (Analysen, Optima, Einstellungen, Sätze, Zuordnungen)
  speichert der Admin als Ganzes, mit der Versionsnummer, die er geladen hat.
  Stimmt sie noch, wird geschrieben. Stimmt sie nicht – jemand anders war
  schneller –, holt die App den neuen Stand, vereinigt die Listen nach
  Kennung und schreibt noch einmal. Das ist in der Praxis unsichtbar.
- **Was dabei verloren gehen kann:** hat A etwas gelöscht, während B
  gleichzeitig denselben Bestand speicherte, kommt das Gelöschte zurück. Die
  App sagt das dann («1 Eintrag wieder da, weil gleichzeitig gespeichert
  wurde»). Selten, und ehrlicher als stilles Überschreiben.

---

## 4 · Neu im Datenmodell (Schema 9)

```js
messungen[]: { …, o2: 7.4, o2sat: 82, wer: 'MK', quelle: 'erfassen' }
ereignisse[]: { …, wer: 'MK', quelle: 'erfassen' }
```

- **`o2`** Sauerstoff in mg/l, **`o2sat`** Sättigung in % (falls das Gerät sie
  liefert; sonst rechnet die App sie aus Temperatur und Tabelle – gekennzeichnet
  als Annahme mit Quelle: Löslichkeitstabelle für Süsswasser auf Meereshöhe).
  Schwerzenbach liegt auf 440 m; das drückt die Sättigungsgrenze um rund 5 %,
  auch das steht dabei.
- **`wer`** Kürzel, **`quelle: 'erfassen'`** für alles von der Handy-Seite.

Migration wie immer: alte Einträge bekommen `null`, nichts wird geraten.

---

## 5 · Das neue Beprobungsschema: Satzpaare

Alle zwei Wochen zwei Proben: **ein Satz in Kulturwoche 2, einer in
Kulturwoche 4.** Zwei Wochen später ist der Woche-2-Satz in Woche 4 und der
nächste kommt in Woche 2 dazu:

```
Einsendung   KW 40        KW 42        KW 44        KW 46
Woche 2      Satz 31      Satz 33      Satz 35      Satz 37
Woche 4      Satz 29      Satz 31      Satz 33      Satz 35
```

Was das hergibt – und was bisher nicht zu haben war:

1. **Je Satz ein Paar Woche 2 → Woche 4.** Die Veränderung *innerhalb*
   eines Bestands, bei gleichem Substrat, gleichem Wasser.
2. **Alle Woche-2-Proben untereinander, alle Woche-4-Proben untereinander.**
   Vergleich über die Saison bei *gleichem Alter* – das nimmt das Alter als
   Störgrösse heraus, genau das, was `BEFUNDE-STATISTIK.md` als grösste
   Schwäche benennt.

**In der Oberfläche:**

- **Reiter Planer → Karte «Satzpaare».** Eine Matrix: Zeilen = Sätze,
  Spalten = Woche 2 und Woche 4. Jede Zelle: Probe da (mit Kennzahl und
  Farbe), geplant, überfällig, oder leer. Ein Klick öffnet die Erhebung.
  Darunter die **nächste Einsendung**: Datum und die beiden Sätze, die dann
  in Woche 2 und 4 stehen – ausgerechnet aus den Aussaatdaten. Ein Knopf
  legt beide als geplante Proben an.
- **Reiter Nährstoffe → Achse «Kulturwoche»** gibt es schon; neu kommt eine
  Ansicht **«Woche 2 gegen Woche 4»**: je Nährstoff ein Paar Punkte pro Satz,
  verbunden – fällt Kalium zwischen Woche 2 und 4 bei *jedem* Satz? Das ist
  eine Linie, die etwas behaupten darf, weil beide Enden derselbe Bestand sind.

Die Zielwochen stehen in den Einstellungen (heute 2, 4, 6). Die Satzpaare
nehmen die ersten beiden. Wer bei 2, 4, 6 bleibt, bekommt trotzdem die
Paar-Ansicht für 2 und 4.

---

## 6 · pH, EC und Sauerstoff: wie das angenehm aussieht

Drei Grössen, drei Skalen, ein Tank. Heute stehen pH und EC auf *einer*
Achse – das ist die Ausnahme, die `BRIEFING.md` selbst als schwach nennt.

Neu, im Reiter Giesswasser, Karte **«Am Tank»**:

- **Drei Spuren übereinander**, gemeinsame Zeitachse – dieselbe
  `chartStapel`, die der Reiter Verlauf schon hat. pH · EC · O₂, jede mit
  eigener Achse, Form = Stelle (vorne/hinten), gemeinsamer Zeiger, Ziehen
  und Zoomen wie gewohnt.
- **Drei Kacheln darüber**: letzter Wert je Grösse, daneben in klein der
  Wert von vor 7 Tagen und ein Pfeil. Kein Ampelurteil – es gibt keinen
  vereinbarten Sollbereich für den Rücklauf-pH, und die App erfindet keinen.
  Was es gibt, steht als Band mit Etikett «Annahme» und Quelle: für O₂ die
  Sättigungsgrenze bei der gemessenen Temperatur.
- **Beigaben als Marken** auf der Zeitachse, wie heute die Logbucheinträge
  im Verlauf – so sieht man, ob der pH nach der Säuregabe fällt und wie
  lange er unten bleibt.
- **Filter**: Stelle (beide/vorne/hinten), Zeitraum, Linien je Reihe.

Für die **Beigaben** im Admin: der Zeitstrahl des Logbuchs bekommt einen
Filter «von der Erfassung» und zeigt das Kürzel. Nichts Neues zu lernen.

---

## 7 · Was ein professionelles UI hier heisst – und was nicht

Was die Oberfläche können soll:

- **Fortschreitende Enthüllung.** Zuerst die drei Kacheln und das Diagramm.
  Tabellen, Rohwerte, Vorbehalte darunter, aufklappbar. Nichts blinkt.
- **Jede Zahl ist anfassbar.** Zeiger drauf → Infokästchen sofort, mit
  Datum, Stelle, Kürzel, Notiz. Klick → der ganze Eintrag. Das gibt es
  schon; es gilt auch für alles Neue.
- **Filter ohne Seitensprung**, wie überall: die Zeichnung erneuert sich,
  die Seite steht.
- **Der Stand ist immer sichtbar.** Oben rechts: gesichert wann, von wem
  zuletzt etwas kam, ob etwas wartet.
- **Fehler sagen, was zu tun ist**, nicht nur, dass etwas schief ging.
- **Auf dem Handy: eine Aufgabe, ein Bildschirm, grosse Ziele.** Zahlenfeld
  mit Dezimaltastatur, das letzte Ergebnis zum Vergleich, Abschicken mit
  Bestätigung, fertig in zwanzig Sekunden.

Was bewusst nicht:

- keine Echtzeit-Push, kein WebSocket – alle 30 s nachsehen genügt bei
  einem Tank.
- keine Benutzerkonten je Person – zwei Rollen und ein Kürzel.
- keine Diagramme auf der Handy-Seite – wer auswerten will, nimmt den
  grossen Bildschirm.

---

## 8 · Hosting – wo das laufen soll

Gebraucht wird wenig: Node läuft, eine Festplatte, HTTPS. Drei Wege,
Reihenfolge nach Aufwand:

1. **Railway** (oder ähnlich: Render, Fly). Repo verbinden, «Volume»
   anlegen, zwei Passwörter als Umgebungsvariablen, Domain kommt mit. Rund
   fünf Dollar im Monat – Stand nachprüfen. *Mein Vorschlag für den Anfang.*
2. **Ein kleiner Server** (Hetzner o. ä., rund vier Euro): mehr Kontrolle,
   dafür SSH und ein Reverse-Proxy für HTTPS. Derselbe `server.js`.
3. **Ein Rechner im Betrieb**, nur im eigenen Netz. Kein HTTPS nötig, kein
   Zugriff von unterwegs.

Die genaue Anleitung steht in `ONLINE.md`, sobald der Server fertig ist.

---

## 9 · Entschieden (26. September, abends)

1. **Laufend speichern, keine Knöpfe.** Online ist es eine Webseite: was
   eingetragen ist, gilt. Sicherung einspielen und Kopie herunterladen
   stehen unter «Sätze & Einstellungen», nicht in der Kopfzeile.
2. **Geteilt gegen persönlich.** Alles, was den Bestand betrifft
   (Zuordnung der Stellen, Einstellungen, Sätze, Produkte, Daten), gilt für
   alle. Was nur die Ansicht betrifft (welche Nährstoffe gezeigt werden,
   welcher Reiter offen ist, Wesentlich oder Alles), merkt sich nur der
   eigene Browser.
3. **O₂-Gerät** misst mg/l, nur im Reservoir vorne. Die Handy-Seite zeigt das
   Feld nur bei «vorne»; die Sättigungsgrenze rechnet die App selbst.
4. **Kürzel** wird jedes Mal verlangt und gilt eine Stunde. Danach fragt die
   Handy-Seite wieder, ausnahmslos – jeder Eintrag trägt einen Namen.
5. **Zielwochen 2 und 4, Kulturdauer 4 Wochen** (Winter 6). Alle zwei
   Wochen ein Satz in Woche 2 und einer in Woche 4; dazwischen wird ein Satz
   ausgelassen. Bestehende Bestände werden beim Laden auf diese Werte
   gehoben und sagen es.
6. **Beigaben in drei Reitern:** Säure (heute nur Schwefelsäure 25 %, Liter
   vorne und hinten getrennt), Düngen (Wasser vorne/hinten, Biovin in
   Litern, Magnesium, Kali, Zink in Gramm), nur Wasser (vorne/hinten).
7. **Für den Chef:** Beigabe-Bänder unter jedem Zeitdiagramm – *seit wann*
   Magnesium, Kali, Zink dazukommen, gekoppelt an die gewählten Nährstoffe,
   mit Kästchen und Klick auf die Liste der Gaben. Dazu der Schalter
   **Wesentlich / Alles** in der Reiterleiste: Wesentlich lässt nur das
   Diagramm mit seiner Nährstoffauswahl stehen.
8. **Transparenz:** jede Analyse zeigt im Detail «der Bericht im Wortlaut» –
   den Text, den die App aus dem PDF gelesen hat. Jede Zahl lässt sich dort
   nachlesen; kein PDF muss aufbewahrt werden.

9. **Balken je Mittel, keine Versuchs-Etiketten** (Nachtrag vom Abend).
   Die Balken erzählen je Mittel: Halades vom 6. bis 19. August und dann
   nicht mehr, Zitronensäure Ende August,
   Schwefelsäure seit 16. September, Magnesium seit Mai, Kali und Zink seit
   26. August. Der Zitronensäure-Versuch vom September wird nicht als
   Versuch ausgewiesen – es sind Messungen und Gaben wie alle anderen. Die
   Mengen stehen im Kästchen, für den Admin; der Chef sieht den Balken.
10. **Die Tabelle April–September** liegt als Fixture im Repository und
    wird beim Import Zeile für Zeile geprüft (siehe `BRIEFING.md`,
    Tabellenimport). Was darin nicht eindeutig ist, bleibt beim Import eine
    Notiz mit Nachfrage.

## 10 · Entschieden (30. September)

11. **Kein Passwort, kein Login.** Dashboard unter `/`, Eingabemaske unter
    `/maske` (per QR-Code am Tank; der Code steht im Dashboard oben rechts,
    zum Drucken). Die Maske fragt nur nach dem Namen, jede Stunde neu, und
    hat keinen Link ins Dashboard. Schutz: lange Adresse, keine Suchmaschine
    (`noindex`, `robots.txt`), Sicherungskopien auf dem Server. Wer später
    ein Passwort will, setzt `ADMIN_PASSWORT` (und/oder `MASKE_PASSWORT`) –
    ohne Codeänderung.
12. **Uhrzeiten.** Jede Messung und jede Beigabe trägt ab jetzt die Uhrzeit
    des Handys. Alte Einträge ohne Uhrzeit bleiben ohne; im Diagramm werden
    mehrere am selben Tag in ihrer Reihenfolge verteilt und als «Uhrzeit
    nicht erfasst» bezeichnet.
13. **Klärungen zur Tabelle:** «A» ist HA (Halades), «MKBoden» ist EM
    (Effektive Mikroorganismen) – mit eigenem Balken; die Zeile ohne Datum
    war ein Versehen; pH 1,36 ist zu ignorieren; «neu jeweils 1 kg
    Kalisulfat pro 10'000 l …» ist eine Betriebsregel, keine Gabe. Annahmen
    sind erlaubt, wenn sie als solche dastehen.
14. **Die Daten April–September kommen fertig mit.** Von Hand gelesen,
    bereinigt, mit Uhrzeiten aus dem Bericht, als Paket in der Anwendung;
    online ein Klick auf «Aktivieren». Jeder Balken lässt sich je Mittel
    ein- und ausblenden, auch EM und Halades.
15. **Balken von Hand, Logbuch ruhiger** (Nachtrag). Magnesium, Kalisulfat
    und Zink werden weiterhin gegeben: ihre Balken laufen bis heute. Jeder
    Balken lässt sich anklicken und mit Beginn und Ende versehen, oder mit
    «wird weiterhin gegeben»; das gilt für alle. Das Logbuch steht in den
    Diagrammen als eigene Zeile mit gebündelten Marken statt als Linien mit
    Text quer durchs Bild.

## 11 · Entschieden (5. Oktober): eine schlanke App

16. **Keine Tipps, keine Analysen – einfach angenehm visualisieren.** Das
    Dashboard hat fünf Reiter:
    - **Analysen** – oben hochladen, darunter alle Berichte; Klick öffnet den
      Bericht im Pop-up, trocken: die Werte mit dem Optimum des Labors, ohne
      Befunde und ohne «was ging hoch, was runter».
    - **Blattsaft & Giesswasser** – Blattsaft-Werte wählen, darunter Blatt
      (beide, jung, alt), Linien und Anzeige, dann die Giesswasser-Werte;
      darunter zwei Fenster (Blattsaft, Giesswasser) auf einer Zeitachse und
      darunter die Balken des Kulturmanagements. Keine vorformulierten Fragen
      mehr. Das Kästchen beim Zeigen und der Bericht beim Klicken bleiben.
    - **pH & EC am Tank** – die Werte aus Excel, vom Handy und aus dem Paket
      (nicht die Laborwerte) als Grafik, darunter als Liste.
    - **Einträge Maske** – alle Einträge der Handy-Seite als Liste; wie sie
      dargestellt werden, wird später entschieden.
    - **Einstellungen** – Maske und QR-Code, Entnahmestellen, vorbereitete
      Daten, Sichern.

    **Das Logbuch ist ersetzt** durch «＋ Massnahme eintragen» unter den
    Balken: ein Mittel, eine eigene Massnahme mit Namen (z. B. Schattierung)
    oder ein Ereignis an einem Tag, mit Beginn, Dauer und Notiz. Ereignisse
    ohne Mittel (Tank neu angesetzt, Umpumpen …) stehen als Marken in einer
    eigenen Zeile je Art.

    **Weg sind:** Überblick, Verlauf mit Fragen, Nährstoffe, Substrat,
    Giesswasser-Karten mit Richtwerten, Soll-Ist-Bilanz, Fotos, Rundgang,
    Planer mit Satzpaaren, Sätze, eigene Optima, Schwellen, «Wesentlich».
    Die Daten dazu bleiben im Bestand; die volle Fassung liegt im
    Git-Verlauf (Commit `7274630`). Unverändert: die Handy-Seite, der Server,
    die Online-Anleitung, das Datenpaket, ohne Passwort.

## 12 · Entschieden (5. Oktober, abends): leichter zu bedienen

17. **Phosphorsäure gibt es nicht** – «als hätte es das nie gegeben». Kein
    Produkt, kein Import-Kürzel «PS», nichts im Datenpaket (jetzt 149
    Messungen und 76 Gaben und Ereignisse; die übrigen behalten ihre
    Kennung). Wo sie schon im Bestand steht, verschwindet sie beim Laden;
    Paketeinträge bekommen den heutigen Wortlaut. **Biovin** steht im Reiter
    Blattsaft & Giesswasser nicht mehr im Kulturmanagement – nur dort nicht,
    die Gaben bleiben und stehen im Reiter pH & EC am Tank.
18. **Blattsaft & Giesswasser ist der erste Reiter** und öffnet beim Laden.
19. **Zoomen ohne Versehen.** Das Mausrad scrollt die Seite und zoomt nicht
    mehr. Gezoomt wird mit **−** und **+**, mit Strg + Rad oder zwei Fingern
    auf dem Trackpad. Unten eine **Zoomleiste**, die am Bildrand klebt: −, +,
    ein Schiebebalken für den sichtbaren Ausschnitt, feste Zeiträume und
    «Punkte verbinden».
20. **Getrennt, aber zusammen.** Blattsaft und Giesswasser – am Tank pH, EC
    und Sauerstoff – sind je eine eigene Grafik mit eigener Datumsachse.
    Gezoomt und verschoben wird gemeinsam, und ein feiner Zeiger steht in
    allen am selben Tag.
21. **Kulturmanagement:** gleich unter der Überschrift «＋ Massnahme
    eintragen». Die Ereignisse (Wasserzugabe, Neuansatz, Umpumpen,
    Kalibrierung, Notiz) sind eingeklappt und lassen sich aufklappen. Jede
    Zeile lässt sich nach oben und unten schieben, ausblenden (beides nur
    auf dem eigenen Gerät) und löschen (die Einträge selbst, für alle, mit
    Rückfrage).
22. **Viele Messungen am Tag.** Seit September wird teils stündlich
    gemessen. Weit herausgezoomt wird ein solcher Tag ein Punkt (Mittelwert)
    mit einem Strich vom tiefsten zum höchsten Wert – die Schwankung bleibt
    sichtbar, ohne Haufen. Ab etwa drei Wochen Ausschnitt steht wieder jede
    Messung einzeln; ein Klick auf den Tagespunkt zoomt dorthin.
23. **Kleinigkeiten:** jede Grafik wählt ihre Werte in der eigenen
    Kopfzeile; die Liste der Messungen am Tank ist eingeklappt.

## 13 · Entschieden (6. Oktober): die Grafiken angenehm bedienen

Was sich am 5. Oktober abends (§12) geändert hat, gilt weiter – mit diesen
Änderungen:

24. **Reiter:** Blattsaft & Giesswasser · pH, EC & O₂ · Einträge Mobile App ·
    Analysen · Einstellungen. Die Seite beginnt **immer** bei Blattsaft &
    Giesswasser; der zuletzt offene Reiter wird nicht mehr gemerkt. Der Link
    oben rechts heisst «Mobile App ↗» (die Adresse bleibt `/maske`).
25. **«Ältere Daten übernommen» nur einmal.** Wer «Verstanden» klickt (oder
    den Hinweis schliesst), sieht ihn auf diesem Gerät nicht wieder. Online
    geht der umgebaute Bestand gleich auf den Server zurück – vorher wurde
    er nur im Browser umgebaut, und der Hinweis kam bei jedem Öffnen.
26. **− und + oben rechts**, über der ersten Grafik, zusammen mit dem
    Zeitraum und festen Zeiträumen. Sie springen auf runde Zeiträume
    (3 Monate, 6 Wochen, 3 Wochen, 2 Wochen, 1 Woche, am Tank weiter bis
    3 Tage, 1 Tag, 12 und 6 Stunden).
27. **Rollbalken unten wie im Browser**, nur waagrecht: im Windows- oder
    Mac-Aussehen, je nach Gerät. Der Daumen ist der sichtbare Ausschnitt.
    In der Grafik ziehen verschiebt nur, wenn gezoomt ist.
28. **Zeigen ohne Zielen:** Der nächste Punkt (in 20 Bildpunkten) bekommt
    einen Ring und das Kästchen; unten an der Achse steht das Datum unter
    dem Zeiger. Am Handy zeigt das erste Tippen, das zweite öffnet.
29. **«Punkte verbinden»** steht bei den Nährstoffen jeder Grafik – im
    Blattsaft, im Giesswasser, am Tank je Grafik – und gilt nur für sie.
30. **«Stellen zuordnen»** steht wieder sichtbar im Kopf des Giesswassers,
    mit der Zahl der offenen Bezeichnungen (wie «RV» und «Reservoir
    vorne», die dieselbe Stelle meinen). In den Einstellungen bleibt es auch.
31. **Kulturmanagement zwischen den Grafiken:** im Reiter Blattsaft &
    Giesswasser zwischen Blattsaft und Giesswasser, am Tank gleich unter dem
    pH. **Eine Zeile je Mittel** – Magnesium im Mai und im Juli in derselben
    Zeile –, links der Name, im Balken nur das Datum. Die Reihenfolge wird
    **gezogen wie eine Warteschlange** (am Namen oder am Griff, in der Tafel
    und im Dialog «Zeilen verwalten»); die Pfeile ↑ ↓ sind weg.
32. **Am Tank etwas früher mehr Punkte:** statt «ein Punkt je Tag» ab
    36 Bildpunkten je Tag gibt es jetzt drei Stufen – jede Messung ab
    30 Bildpunkten je Tag, dazwischen ein Punkt je halben Tag (00–12,
    12–24 Uhr), erst unter 14 Bildpunkten je Tag einer je Tag. Bei üblicher
    Breite: bis gut 5 Wochen jede Messung (vorher 4), bis gut 2½ Monate
    halbe Tage. Bei 3 Tagen und weniger zeigt die Achse Stunden.

## 14 · Entschieden (12. Oktober): Nachweisgrenze und was zusammengehört

33. **Unter der Nachweisgrenze steht in den Grafiken bei 0.** Ein Wert wie
    «Nitrat < 0,3» ist ein hohler Punkt auf der x-Achse; «Punkte verbinden»
    läuft durch ihn hindurch – aus 2 → < 0,3 → 3 wird 2 → 0 → 3, der
    Einbruch ist zu sehen. Im Bestand, im Bericht und im Kästchen bleibt der
    Laborwert «< 0,3» (gespeichert wird nie eine 0). Stoffe, die bisher immer
    unter der Grenze lagen, stehen zur Wahl, mit hohlem Punkt im Knopf.
    Damit ist der Grundsatz «keine Zahl aus einer Nachweisgrenze» für die
    Grafiken auf Wunsch des Nutzers gelockert – sonst nirgends.
34. **Die Tageslinie.** Zeigt man auf einen Punkt (oder ein Ereignis im
    Kulturmanagement), steht an seinem Tag eine gestrichelte Linie über die
    ganze Höhe jeder Grafik und durch das Kulturmanagement. Punkte desselben
    Zeitpunkts sind fein beringt; jede Grafik hat ein Datumsschild, und wo es
    an dem Tag keine Probe gibt, steht «keine Probe». Keine Toleranz: was an
    einem anderen Tag beprobt wurde, gehört nicht dazu – das zu paaren wäre
    eine Deutung.
35. **Am Handy** zeigt das erste Tippen den Tag (Linie, Ringe, Kästchen), das
    zweite öffnet; die Linie bleibt beim Scrollen stehen, damit man sie in
    der anderen Grafik sieht.
36. **Im Bericht** stehen die anderen Berichte desselben Tages und «Im Verlauf
    zeigen»; in den Listen trennt ein Strich die Tage.

## 15 · Entschieden (19. Oktober): Living Herbs vs Topfbasilikum

37. **Ein eigener Reiter für einen Vergleich an einem Tag**, gleich nach
    Blattsaft & Giesswasser: fünf Einsendungen vom 09.04.2026 (acht
    Laborproben). Oben fünf Zeilen mit den Beschreibungen aus dem Mail, so
    wie sie dort stehen. Keine Zeitachse – alles ist vom selben Tag.
38. **Balken statt Punkte, eine Kachel je Nährstoff.** Kalium liegt bei
    Tausenden, Molybdän bei Zehntel-ppm: jede Kachel hat ihre eigene Achse
    ab 0, jeder weitere Nährstoff kommt daneben. In der Kachel je Probe eine
    Gruppe; **Farbe = Nährstoff** (wie überall), **junges Blatt voll, altes
    hell**, das Optimum des Labors als Band dahinter. Erkennungsmerkmal der
    Probe ist ihre **Nummer ①–⑤** – in der Zeile, unter der Gruppe, im
    Kästchen und im Bericht dieselbe. Zeigt man auf eine Probe, ist sie in
    allen Kacheln und in ihrer Zeile hinterlegt.
39. **Die Gruppen laut Mail:** 09-844 (Elaine, im Verkauf) Topfbasilikum,
    09-498 und 10-228 Living Herbs. Ob 08-441 Living Herbs oder
    Topfbasilikum war, sagt das Mail nicht – das steht so da, nicht
    geraten. Text und Gruppe lassen sich ändern; dann steht «(geändert)».
40. **Die Mangelprobe bleibt eine eigene Probe.** Im Bericht steht «08-441
    Eichhof Nur Mangel»; der Zusatz hinter der Satznummer wird jetzt
    gelesen (bei älteren Berichten aus dem Wortlaut nachgetragen). Das
    Labor nennt sie «Blatt (Alt)» – so steht es da, mit «laut Labor».
41. **Nicht im Verlauf.** Vier Sätze am selben Tag würden im Verlauf
    Blattsaft & Giesswasser übereinanderliegen; dort steht ein Hinweis mit
    dem Weg in den Vergleich. «auch im Verlauf zeigen» schaltet sie für
    alle dazu.
42. **Übernommen wird über den Kontrolldialog.** Die fünf PDFs sind in der
    App hinterlegt (gelesen wie beim Hochladen); «Die 5 Berichte
    übernehmen» zeigt alle Werte zur Kontrolle. Selbst hochgeladene PDFs
    landen über Satz, Tag und Zusatz in ihrer Zeile.
43. **Alle Nährstoffe auf einmal** (Nachtrag 19. Oktober): keine Grenze bei
    der Auswahl, daneben «alle · keine». Jede weitere Kachel reiht sich im
    Raster an, Zeile um Zeile. Zwischen den Proben einer Kachel trennt eine
    dünne gestrichelte Linie; die Nummern ①–⑤ bleiben.
44. **Weitere Analysen dazunehmen** (21. Oktober): «＋ Analyse aus dem
    Bestand hinzufügen» unter den Zeilen listet alle übrigen
    Blattsaftberichte zum Ankreuzen. Jeder wird eine eigene Zeile mit der
    nächsten Nummer, seinem Datum und Kulturbild; Beschreibung und Gruppe
    mit ✎. Diese Zeilen bleiben im Verlauf (nur die Proben aus dem Mail sind
    dort ausgeblendet) und lassen sich wieder herausnehmen – die Analyse
    bleibt im Bestand. Ob eine Zeile ein- oder ausgeblendet ist, merkt sich
    das Gerät; neue Zeilen sind eingeschaltet.

## 16 · Entschieden (17. Dezember): Werte aus der Grafik nehmen

45. **Im Bericht oben ein Häkchen je Probe** – «In der Grafik zeigen», bei
    Blattsaft für junges und altes Blatt getrennt. Man klickt einen Punkt
    an, der Bericht geht auf, und dort entscheidet man, ob die Probe in der
    Grafik Blattsaft & Giesswasser steht. Das ist eine Entscheidung über die
    Daten und gilt darum für alle, die das Dashboard öffnen; die Werte
    bleiben im Bestand, im Bericht und im Reiter Analysen. Im Kopf der
    Grafik steht dann «n Proben ausgeblendet ›» mit einer Liste zum
    Zurückholen.
