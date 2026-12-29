# Trainingslog – Projektnotizen

Fitness-/Trainingslog des Nutzers (deutsche Oberfläche) als **ein einziges Artefakt** auf claude.ai: `index.html` plus Bilddateien unter `b/`.
Genutzt auf iPad (Haupt-Gerät, quer und hoch) und weiteren Geräten. Es gibt nur **dieses eine** Artefakt:
Änderungen werden immer als neue Version auf denselben Slug veröffentlicht, nie ein neues Artefakt anlegen.
Der Nutzer schreibt mal deutsch, mal englisch: in der Sprache der letzten Nachricht antworten, App-Texte bleiben deutsch.

## Repo
- **Öffentlich**, Standardzweig `main`. Enthält alles außer den Daten: Quellen, fertige Bilder, Werkzeuge, diese Notizen. Hier wird gearbeitet.
- **Nie hinein:** Trainings- und Körperdaten, Datenexporte, Besitzer-ID, Slug und Link des Artefakts, private Mailadresse. Vor jedem Push `python3 -I tools/vorab.py`, es muss `SAUBER` melden.
- Datenexporte liegen im privaten Ordner **neben** dem Repo: `../trainingslog/backup/` (andere Stelle über `TL_PRIVAT`). In einem neuen Container fehlt er, siehe „Neue Sitzung“.
- Nicht im Repo, weil jederzeit neu herstellbar: `index.html` (gebaut) und die Rohlagen der Bilder (Arbeitsordner `/home/user/render`, mehrere GB).

## Identität (nicht ändern)
- Titel `Trainingslog`, Icon `Activity`
- Slug, Link und Besitzer-ID stehen in `CLAUDE.local.md` (nur örtlich, von Git ausgeschlossen). Fehlt sie: `list_artifacts`, das eigene Artefakt mit dem Titel `Trainingslog`; die Besitzer-ID nennt `db_whoami`.
- Sichtbarkeit **public**: jeder schreibende Aufruf (`publish_files`, `publish_version`, `edit_version`, `db_write`,
  `db_str_replace`) braucht `shared_live: "public"`, Seitenänderungen zusätzlich `artifact_title: "Trainingslog"`.
  Die Sichtbarkeit selbst kann Claude nicht ändern (nur der Nutzer auf claude.ai).
- Stand 2026-12-27: Version `1798412222-25df`, 304 Dateien, alle Prüfsummen in `tools/live.txt` (Medaillenkasten mit drehbarer 3D-Medaille). Davor `1798409830-f47a` (Zielgerade, Zielfoto, endgültige Bretterwand der Stoppuhren), `1798407135-af5d` (Spinde, Kraftrack mit Planer, Scheibenbaum, Stoppuhren, Startnummern), `1798394615-2621` (Stecktafel), `1798392730-abce` (Eingabe-Blatt mit Uhr, Kreidetafel, Bahn und Becken), `1798388139-1792`, `1798357100-f46d`, `1798301100-0f27` (erstes Redesign), `1796509086-f255` (Übernahme am 2026-12-08). `b/bahn.webp` und `b/becken.webp` werden nicht mehr benutzt.
- Runtime-Contract `0.2.99`. Deklarierte Capabilities: `db` (Regeln: Wurzel admin/admin, `data/users/{self}` interact/interact), `downloads`, `user`.
  **Nach jedem Publish prüfen, dass alle drei noch deklariert sind** (`read_declaration`). Fehlt `db`, fällt die App in den
  lokalen Modus und der Nutzer sieht scheinbar keine Daten.

## Dateien
| Pfad | Zweck |
|---|---|
| `src/` | **Quellen der App, hier wird geändert** (siehe Code-Landkarte) |
| `b/` | Bilder der App (WebP), werden **mitveröffentlicht** und relativ geladen (`fetch('b/…')`, CSS `url(b/…)`) |
| `index.html` | gebautes Ergebnis, wird veröffentlicht, liegt nicht im Repo. Nie direkt ändern |
| `tools/dateien.py` | Dateiliste für `publish_files` als JSON; `--neu` nur Geändertes gegenüber der veröffentlichten Version (`tools/live.txt`), `--live VERSION` schreibt diese Liste nach dem Veröffentlichen neu. `--neu` meldet auf stderr jedes Bild, das ein **schon veröffentlichtes gleichen Namens** ersetzt, und wer es nutzt: vor dem Veröffentlichen lesen (`abrieb.webp` gehört den 3D-Scheiben, `linien-maske.webp` der Zielgerade) |
| `tools/vorab.py` | Prüfung vor Veröffentlichen und Push: Persönliches (gegen den neuesten Datenexport), Schlüssel, Kennungen, fehlende Bilder |
| `tools/daten.py` | nennt die Testdaten: `$DATEN`, sonst neuester Export im privaten Ordner, sonst zwei Jahre erfundene Trainings |
| `tools/build.py` | `python3 -I tools/build.py` baut `index.html` aus `src/` und prüft die JS-Syntax; `--split` zerlegt eine Live-Datei wieder in `src/` |
| `tools/look.js` | Sichttest: rendert viele Ansichten parallel in headless Chromium (Optionen im Dateikopf), meldet JS-Fehler und seitliches Überlaufen |
| `tools/tests/` | Prüfskripte für `look.js` (`js=DATEI`): `j-cloud.js` + `shim.js` (nachgebaute claude.ai-Datenbank, `part=main|hot|slow`), `j-film.js` (Filmstreifen der Animationen, braucht `clock`, `act=heute|kraft|ausdauer|koerper|feier|neu|zeitraum|sheet`), `j-act.js` (Gesten), `j-lost.js` (Grafikkontext verloren, `part=weg|back`), `j-imp.js` (Einstellungen/Import, `part=arten` oder `part=daten+leer`), `j-leer.js`, `j-ablauf`/`j-fei`/`j-feirm`/`j-feilost` (Speichern und Rekordfeier), `j-rue`/`j-ruebed` (Rückblick), `j-wand` (Rekordwand), `j-karte` (Muskeltafel), `j-ziel` (Anzeigetafel), `j-schreib` (Gewichtsschreiber), `j-buch` (Trainingsbuch), `j-spinde` (Spindreihe, `teil=werte|tueren|wege`), `j-spbild`/`j-spfilm` (Bilder und Bewegung der Türen), `j-rack` (Kraftrack, `teil=bedien|film|plan`), `j-racktipp` (Planer bis zum Eintrag), `j-ausbed` (Startnummern, Stoppuhren und Rennen bedienen; das Rennen braucht die 3D-Bühne, also ohne `nogl`), `j-ausprobe` (Bilder beider Karten, `v=<Artname>`, meldet zu breite Texte), `j-bibfilm` (Startnummern, `art=auf|wisch`), `j-rand` (ragt etwas seitlich hinaus), `j-lint` (Textüberlagerungen, `seiten=`), `j-achse` (Achsen), `j-gl` (WebGL-Fehler), `j-mem` (Grafikspeicher), `j-klein` (winzige Fenster), `j-krrest`/`j-tab` (Kraft-Reste, Tabellen), `j-rundgang` (Seite in echten Scrollschritten ablichten), `j-bild` (Karten ablichten, `el=#card-a|#card-b`, `v=<Artname>`, meldet zu breite Texte; senkrechte Schrift ist ein Fehlalarm), `j-zielfoto` (`teil=film|bedien`), `j-gdfilm` (Zielgerade: Auftritt, Hinweisfenster, Tabelle), `j-medaille` (`teil=film|ruhe|bedien`, `m=JJJJ-MM`; ohne `nogl`, sonst nur das Ersatzbild), `j-still` (fertige Bühnenbilder zu festen Zeiten, `seiten=…+z=2026-12-31T23:30:00`), `j-feuer` (Feuerwerk), `j-renn`/`j-wechsel`/`j-uhr`/`j-tafel`/`j-blatt`/`j-lauf` (Eingabe-Blatt: Pace-Rennen, Artwechsel, Wanduhr, Kreidetafel), `j-innen` (Karten, die in sich scrollen), `j-kalender` (Trainingskalender, `part=tage|wege|verlust`), `j-tippen` (Finger, braucht Breite unter 1100), `j-steck`/`j-steckfilm` (Bilder der Stecktafel, `z=` Uhrzeit), `j-kontrast` (Schrift auf Bildern, `in=`; `art=allg` misst jede sichtbare Schrift einer Karte, Licht über die Option `um=2026-12-27T12:20:00`, `nav=0` blendet die Tableiste aus; große Zahlen mit Linien im Messfeld geben falschen Alarm). **Läufe:** `rauch.sh` (alle Seiten), `reg.sh a…e` (Regressionsgruppen, Inhalt im Kopf), `regzwei.sh a b` (Gruppen nebeneinander), `lk.sh ORDNER auftrag…` (einzelner Sichttest), `kontr2.sh ORDNER KARTE` (Schrift in allen Lichtstimmungen), `wkzwei.sh aus|kraft`, `wkmed.sh`, `wkb.sh` (Safaris Motor), `ruhig.sh BEFEHL` hält eigene Blender-Rechnungen so lange an. Pfade und Testdaten kommen aus `pfade.sh`: Bilder und Protokolle nach `$TL_TMP` (aufs Scratchpad setzen, sonst `/tmp/trainingslog`). `zwei.py` erzeugt die erfundenen Testdaten, `muenze.js` rendert die Medaille allein in vielen Winkeln, `sheet.py` setzt Bilder zu einem Bogen zusammen |
| `tools/webkit/wk.py` | Bilder und JS in WebKitGTK (Safari-Motor): `WKP=4801 WKD=:77 python3 tools/webkit/wk.py ORDNER 1180x820 hell go:#kraft warte:16000 bild:k` |
| `tools/halle/` | Blender-/Cycles-Skripte, aus denen die Bilder in `b/` gerendert werden (siehe „Bilder neu rendern“) |
| `tools/archivo.woff2` | App-Schrift für lokale Tests (Google Fonts sind hier blockiert), Lizenz in `archivo-LICENSE.txt` (SIL OFL) |
| `tools/dbdump_to_backup.py` | DB-Export (JSONL) in App-Backup-Format umwandeln |
| `tools/shot.js` | alter Rauchtest, durch `look.js` ersetzt |
| `../trainingslog/backup/` | **privat, nicht im Repo:** Datenexporte (`db-…jsonl` roh, `trainingslog-backup-…json` im App-Format) und ältere Versionen |

Die Exporte enthalten persönliche Trainings- und Körperdaten: nirgends veröffentlichen, nie committen.

## Daten (in der Datenbank des Artefakts, nicht im HTML, nicht auf dem Gerät)
- Collection `data/users/<Besitzer-ID>` (die App bildet den Pfad aus `claude.use('user').id()`).
  Dokumente: `m-YYYY-MM` (je Monat), `settings`, `draft` (angefangener Eintrag, oft nicht vorhanden).
- Monat: `{v:1, s:{<id>: Training}, w:{<YYYY-MM-DD>: Körperwerte}}`. Löschen ist weich: `del:true`; `u` = Änderungszeit in ms.
- Training: `d` Datum, `t` Trainingsart-ID, `min`, `rpe`, `n` Notiz, `src` Herkunft;
  Kraft `ex:[{e:<Übungs-ID>, s:[[kg,Wdh],…]}]`; Ausdauer `km`, `sec`, `hr`, `hm`, `rt` (easy|tempo|int|long|race);
  Score-Typen (AMRAP) `rd` Runden, `rp` Zusatz-Wdh. Körperwerte: `kg`, `bf`, `wc`.
- `settings`: `types` (id, name, `kind` strength|distance|session|score, `slot` Farbe 0–7 oder −1, icon, unit, pace, arch, wod),
  `exercises` (id, name, group, bar, bw, arch), `goals` (perWeek, kmWeek, weight, minWeek), `demoOff`.
- Ohne claude.ai-Runtime (lokaler Modus): `localStorage['trainingslog-v1']` = `{months, settings, draft}`; UI-Auswahl in `localStorage['trainingslog-ui']`.
- **Abwärtskompatibilität ist Pflicht:** Schlüssel, IDs und Feldnamen nicht umbenennen oder entfernen; nur additiv erweitern
  oder beim Laden migrieren (`normSettings`). Alle bestehenden Einträge müssen unverändert laden.
- Daten nie ins HTML einbetten (Artefakt ist öffentlich). DB-Schreibzugriffe nur nach Backup und nur auf den eigenen Pfad.

## Code-Landkarte `src/` (alle JS-Teile teilen sich eine IIFE, Reihenfolge = Dateiname)
| Teil | Inhalt |
|---|---|
| `00-head.html`, `20-shell.html`, `35-open.html`, `99-end.html` | Kopf mit `claude:search`, Gerüst (`.side`, `.topbar`, `#banner`, `#view`, `.tabbar`, `#fab`, `#sheet`, `#toast`, `#tip`), IIFE auf/zu |
| `10-style.css` … `17-tafel.css` | `10` Farb-Tokens (`light-dark()`), Karten, Listen, Diagramme, Einstellungen · `12-hero` Bühnen-Aufbau, Glastafeln, Dock · `13-aus` Ausdauer · `14-koerper` Körper · `15-rueck` Rückblick und Rekordwand · `16-sheet` Eingabe-Blatt · `17-tafel` Milchglas-Flächen unter der Bühne, Scheibenfotos · `18-feier` Rekordfeier · `19-karte` Muskeltafel · `19-gestell` Kraftrack und Planer · `19-baum` Scheibenbaum (nutzt Karte und Scheiben des Racks) · `19-stopp` Stoppuhren · `19-leine` Startnummern · `19-spinde` Spindreihe · `19-logbuch` Trainingsbuch · `19-schreiber` Gewichtsschreiber · `19-stecktafel` Trainingskalender und Tages-Anhänger · `19-zieltafel` Anzeigetafel · `19-gerade` Zielgerade · `19-zielfoto` Zielfoto · `19-medaillen` Medaillenkasten. **Reihenfolge zählt**, spätere überschreiben frühere |
| `30-ah-worker.js` | Web-Worker für den Apple-Health-Import |
| `40-core.js` | Utilities, Modell/`normSettings`, Zustand `S`, `Store` (Cloud- und Lokal-Adapter), Schreiben, Auswertungen (`derive`, `periodRange`, `buckets`, Riegel) |
| `45-motion.js` | Rollziffern, Einblenden, `afterRender`, `onScroll` (Schärfe zieht beim Scrollen weg, Kopf blendet aus), `tint(t)` (setzt `--tc` und Bildspalte `--k`), `celebrate()` |
| `47-scn.js` | von `tools/halle/meta2js.py` erzeugt: Miniaturen (base64), Maßstäbe und Kameras der Hallenbilder. Nicht von Hand ändern |
| `48-glsl.js`, `50-stage.js` | WebGL2-Bühne `Stage` ohne Bibliothek: gerenderte Halle in getrennten Lichtlagen, davor die Hantel in Echtzeit mit gleichem Licht, Schatten und Spiegelung; Nachbild mit Glastafeln, Blendenflecken, Tiefenunschärfe |
| `49-aus-scn.js`, `51-bahn.js`, `52-becken.js` | eigene Szenen `track` (Stadion, eigener Winter-Bildsatz) und `pool` (Schwimmhalle). `49` ist erzeugt (`aus_pack.py`, `dunst_pack.py`) |
| `54-feier-d.js`, `55-feier.js` | Rekordfeier in der Halle: goldene 3D-Zahl, Bild sichern; `Rekordwand` spielt sie erneut ab |
| `52-dial.js`, `53-waage-d.js`, `53-waage.js` | Waage: `Dial` (Bedienung) und Szene `waage` |
| `60-charts.js` | SVG-Diagramme, `foto()` zeichnet Scheibenfotos in SVG, gezeichnete Ersatzbilder ohne WebGL (`barSVG`, `fieldSVG`) |
| `65-icons.js` | Symbole |
| `70-views.js` | `render`, `renderStatus`, `heroStage`, `VIEWS.*`, `vArt` |
| `71-karte-d.js`, `72-karte.js` | Muskeltafel auf Kraft (gestochene Figur, Tippen führt zur Übung) |
| `73-zieltafel.js` | Fallblatt-Anzeigetafel auf Ausdauer: Zielzeit, Pace, Zwischenzeiten, Rennen gegen das Ziel |
| `73-logbuch.js` | Trainingsbuch: `lbBuch(items, {q,f,lim,art})` für Verlauf und Trainingsarten, `lbNeu()` zeichnet neu, `lbSprung(m)` springt zum Monat, `lbFolgen()` führt das Register nach |
| `74-schreiber.js` | Gewichtsschreiber auf Körper |
| `74…77-rueck*.js` | Rückblick (Monat/Jahr) als Geschichte mit Bild-Export, Rekordwand |
| `75-lader.js`, `77-felder.js`, `78-saetze.js`, `80-sheet.js` | Eingabe-Blatt: Scheiben auflegen, Pace-Feld mit Rennen gegen letzten und schnellsten Lauf, Wanduhr für die Dauer, Kreidetafel für AMRAP, Gewichtsrolle, Sätze, Timer, Entwurf, Speichern. `openNew(art)`, `openDay(datum)` (vom Kalender, Seite bleibt danach stehen), `openEdit(id)` |
| `79-stecktafel.js` | `Steck`: Trainingskalender als Birkenbrett in eigenem WebGL-Kontext (ein Shader, alles analytisch) · `Kaltag`: Papieranhänger eines Tages mit Einträgen und „Nachtragen“ |
| `78-gestell.js` | Kraftrack auf Kraft: `rackKarte(o)` (Karte `#card-e1`, Tabelle bleibt die Papierkarte aus `card()`), `rackBild(el, W, H, c)` (Skala auf den Löchern, Schnur, Hantel), `rackAuftritt(root)` (Fahrt durch den Verlauf beim ersten Sichtbarwerden je Übung). Die Zahl auf dem Blech ist die Höhe der Stange; Scheiben aus `loadBar(e1RM)`, goldene Klemmen bei einem Rekordtag. Maße `GS` und Bogen `GS_P` gehören zu `tools/halle/rack.py` |
| `78-gestell.js` (Planer) | `rackPlan`: Reiter „Planen“ unter dem Rack, Tipp auf eine Wiederholungszahl lädt die Stange mit dem errechneten Gewicht (`gsLast`, `gsPlan`), darunter das echte Bestgewicht. `rackEintragen` → `uebungEintragen(id, satz)` in `80-sheet.js` (hängt an einen offenen Kraft-Entwurf an, ersetzt ihn nicht). Aktionen `gs-plan`, `gs-log`, `mus-ex`, `ex-r` |
| `78-baum.js` | Scheibenbaum `#card-exs`: `baumKarte`, `baumAuftritt`, `aufsRack(id)` (Übung aufs Rack legen und hinrollen), höchstens `BM_MAX` Arme |
| `78-stopp.js` | Stoppuhren `#card-best` auf Ausdauer: `suRekorde(t, all)` (längste und schnellste ab Schwelle, `SU_L` je Pace-Art), Zifferblatt als SVG, `suStell` (Zeiger), `suWahl(i)` (Druck auf die Krone, Rangliste), `suJagd()` (setzt `S.zielB`, Rennen gegen den Rekord auf der Bahn). Aktionen `su`, `su-b` |
| `78-leine.js` | Startnummern `#card-elist`: `leinenKarte(t, all)` (die letzten 24, Tipp öffnet den Eintrag, Link ins Trainingsbuch), Zahlengröße aus den Zeichenbreiten (`LN_BR`), Schwung beim Wischen (`--sw`), Wind (`.weht`), Hintergrund wandert mit (`--px`). `data-jahr=sommer|winter|bad`, `data-fest` = Lichterbaum bis 6. Januar. Aktion `bib` |
| `78-gerade.js` | Zielgerade `#card-ekm` auf Ausdauer (Kilometer, Meter oder Stunden je Woche/Monat): `geradeKarte(o)`, `geradeBild` (alles DOM/SVG: Boden, gemalte Linien mit Abriebmaske `linien-maske.webp`, Stäbe `.gd-st` je Einheit, Schnur = 4-Wochen-Schnitt, Zielband, Licht `.gd-li` über allem), `geradeAuftritt` (Wind im Astschatten). Bahnnummer = Kalenderwoche. `data-jahr=sommer|winter|bad`. Steht ein höherer Nachbar im Weg, wandert der Wert der laufenden Woche in die Legende (`.gd-jw`) |
| `78-zielfoto.js` | Zielfoto `#card-pace` (nur Läufe in min/km; sonst und über den Umschalter `S.zf='verlauf'` das alte Zeitdiagramm): `zielFoto(t, timed)` nimmt die letzten acht Einheiten, der schnellste des Zeitraums ist immer dabei. `zfGrund`/`zfLineal`/`zfMal` zeichnen aufs Canvas (eine Spalte in die Breite gezogen, Trikots per Maske gefärbt), `zfLauf` = Aufnahme von rechts nach links, `zfSetz(p, i)` Haarlinie, `zfZiel()` legt die gewählte Pace auf die Anzeigetafel, `zfLicht()` bei Themenwechsel. Maße `ZF_S` druckt `lauf_pack.py`. Aktionen `zf`, `zf-r`, `zf-z` |
| `78-medaillen.js` | Medaillenkasten `#card-mon` auf Ausdauer: `medaillenKarte(t, all)` (zwölf Fächer eines Jahres, Gold = weitester Monat, dann Silber, Bronze, sonst Stahl; ohne Strecke zählt die Zeit), Jahreswechsel `meJahr(j)` (`S.meJ`), Rückseite `meZeilen`. `Muenze` = Medaille in der Hand: eigener WebGL-Kontext (Shader `MEG`, analytischer Zylinder, Relief aus `med-relief[-r].webp`, Gravur als Canvas-Textur), `auf(btn, still)`, `um`, `zu`, `weg`, `frei` (gibt den Kontext frei, beim Verlassen der Seite), `vor` (baut ihn, sobald der Kasten zu sehen ist); ohne WebGL Ersatzbild `.me-fb`. Maße im Kopf von `19-medaillen.css` = `KA` in `medaille.py` und `medaille_pack.py`. Aktionen `me`, `me-um`, `me-zu`, `me-j`, `me-buch` |
| `79-spinde.js` | `Spind`: Trends auf Heute als gerenderte Spindreihe. `html(liste, kopf)` (Kennzahlen kommen fertig aus `70-views.js`, `VIEWS.heute`), `tipp(k)` öffnet/schließt, `zu()` beim Verlassen. Aktionen `spind`, `wkz` (Stunden im Wochendiagramm), `ziel` (Zielfeld in den Einstellungen) |
| `85-settings.js` | Einstellungen, Backup/CSV (`offerFile` nutzt `downloads`), Importe |
| `90-demo.js` | Beispieldaten (nie gespeichert) |
| `95-wiring.js` | `onData`, Routing (`#heute|kraft|ausdauer|koerper|verlauf|einstellungen|art-<typ-id>`), Klick-Delegation über `data-act`, Hot-Reload, Start |

- `Stage`: ein Canvas für die ganze App, wird nach jedem `render()` in den Slot gehängt. `attach(el,spec,fresh)`, `detach`, `hold(v)`, `replay`, `theme`, `fonts`, `scroll(v,cut)`, `ok`.
  spec: `{id, scene, tint, items, lock, gold, boot, race, onTap, onShaft, alt}`; `alt` liefert das Ersatzbild ohne WebGL. Gleicher Anfang der `id` (vor `-`) = gleiche Ansicht, Glastafeln bleiben dann stehen.
- Licht: `MOOD` mit `nacht` (dunkles Design), `morgen` (bis 10:30), `tag`, `abend` (ab 15:30). Jede Lage ist ein eigenes Bild `b/<szene>-<f>-<n>.webp`, gemischt und gezündet wird live.
  Der Start ist zugleich der Ladezustand: Mondlicht aus eingebetteten Miniaturen, dann Lampen, dann Scheiben, sobald Daten da sind. Fehlen die Bilder, bleibt die Miniatur.
- Jahreszeiten vor den Fenstern (`season()`): Schnee Dez.–9. März, Blüten 20. März–15. Mai, Laub 20. Sept.–Nov.; Masken `b/<szene>-aus.webp`.
- Winterstadion Dez.–9. März (`track-winter-*`), Lichterkette am Baum bis 6. Januar, Feuerwerk am 31.12. und 1.1. im dunklen Design (Stadion und Hallenfenster, `FEUER`, `feuer()`, `fensterfeuer()`).
- `b/track[-winter]-dunst.webp` = geglättete Entfernung (`f=(1-exp(-z/600))/.77687`), steuert Dunst und Wolkenschatten; die Tiefenkarte `-geo` ist für die Kamerafahrt um ein Pixel aufgeweitet und taugt dafür nicht.
- Grenze iPad: höchstens 16 Texturen je Fragment-Shader (Stadion nutzt 15). Beim Verkleinern im Nachbild immer `textureLod(…,0.)`, sonst flackern alte Bilder durch.
- Goldener Verschluss: Wochenziel erreicht (Heute) bzw. letzter Satz ist der Bestwert (Kraft).
- Eigene Szene: `Stage.scene(name, def)` mit `mood`, `init(g)`, `attach`, `step`, `draw(g, sc)`, `drag`, `tap`, `replay`; gezeichnet wird lineares HDR in `sc`. Shader übersetzen nebenher (`prg` prüft erst beim ersten Zugriff auf `.u`); scheitert einer, zeigt nur diese Ansicht ihr Ersatzbild.
- Verlorener Kontext: nach 3 s Ersatzbild, kommt er zurück, wieder 3D. Läuft es zu langsam, sinkt die Auflösung `q`; in Ruhe 30, später 16 und 1 Bild je Sekunde.
- Kommentar `/* ---- Öffentliche Schnittstelle ---- */` in `50-stage.js` stehen lassen: `look.js` hängt dort `window.__stage` für Tests ein.
- Eintritts-Animationen laufen nur bei neuer Ansicht oder echter Änderung (`_frisch` ist während `mountFigs()` gesetzt).
- Stecktafel: `heatmap()` in `60-charts.js` rechnet das Raster (`kalMasse`, lange Zeiträume in mehreren Reihen statt seitlichem Scrollen) für Brett und SVG-Ersatz, `Steck.mount(card,{…})` zeichnet nur. Grafikkontext entsteht erst, wenn das Brett in die Nähe kommt; gezeichnet wird nur bei Bewegung. Sonne nach Uhrzeit und Monat (`sonne(h)`), nachts Lampe. Neue Einträge (`z.neu`) fliegen erst, wenn das Brett sichtbar und kein Blatt offen ist. Karte hat dann Klasse `holz` mit heller Farbwelt, auch im dunklen Design.
- `whenLoaded(fn)`: Eingabe erst öffnen, wenn die eigenen Trainingsarten geladen sind.
- Hot-Reload: `window.claude.hot` sichert `{view, period, offener Eintrag}`; beim Ändern dieser Zustände beachten, damit eine offene iPad-Seite einen Versionswechsel übersteht.
- Reserviert: Klassen `.big` (Riesenzahlen), `.lb` (Scheibenlader; das Buch heißt `.lbuch`), `.sr`, `.fb`, `.rk`/`.rl`/`.rs`/`.rm` (Rückblick), `.kt-*`, `.bdl`, `fd-*`, `.sfl`, `.kz*`, `.ck*`, `.tpr`, `.bk-*`, `.st-cv`, `.holz`, `.sp`, `.sp-*`, `.spw*`, `.spalt`, `.pkt`, `.pendel`, `.gst`, `.gs-*`, `.faehrt`; an `#sheet` `spr`, `uhr`, `korn`; `@property` `--x`, `--a` (Uhrzeiger: `--zw`). `light-dark()` nimmt nur Farben. CSS-Teile müssen vor `20-shell.html` sortieren.
- Sanftes Scrollen des Browsers kann unter Last ausfallen: für Sprünge mit Ziel `lbSprung`-Muster (eigenes Gleiten) nehmen.
- Geschützte Leerzeichen in den Quellen immer als `\u00a0` / `\u202f` schreiben (als Zeichen gehen sie beim Bearbeiten verloren).

- Safari-Eigenheiten: spät gesetztes `href` an SVG-`<image>` wird nicht neu gezeichnet (echtes `<img>` nehmen); `border-image` braucht eine nicht ganz durchsichtige Randfarbe; `repeating-linear-gradient` über breite Flächen verschmiert (gekachelter `linear-gradient`); Karten mit `overflow:hidden` können in sich scrollen (`overflow:hidden;overflow:clip`); ein Vorfahr mit `overflow-x:clip` (nur eine Achse) **und** runden Ecken verschluckt alles mit `perspective()` (deshalb hat `.page` keinen Beschnitt, das macht `body`).
- Safari liefert `url()` aus einer eigenen CSS-Eigenschaft mit Schrägstrich-Maskierung: Bildpfade nie über `getPropertyValue` lesen, sondern im Skript angeben (`rackBild`).
- Belegte Klassennamen: `.gst .gs-* .plant .ohne` (Rack), `.bm .bm-*` (Baum), `.su .su-*` (Uhren), `.bib .bib-*` (Startnummern), `.ln` (Linie in Diagrammen), `.sp .sp-*` (Spinde), `.gd .gd-*` (Zielgerade), `.zf .zf-*` (Zielfoto), `.me .me-*` mit `[data-r=gold|silber|bronze|stahl]` (Medaillenkasten).
- Räumliche Türen (`.sp-f` vorn, `.sp-r` hinten, `.sp-k` Kante): jedes Teil trägt die volle Projektion `--raum` (gemeinsamer Fluchtpunkt `--cx/--cy` ab der Angel, Winkel `--th`), kein `preserve-3d`.

## Design-Briefing: „Die Halle“
- Eine alte Turnhalle, gerendert wie fotografiert: hell = Tageslicht nach Uhrzeit, dunkel = Nacht mit Hallenlampen. Jedes Training ist eine Hantelscheibe in der Farbe seiner Art.
- Heute = die Woche auf der Stange, Kraft = der letzte Top-Satz, Ausdauer = Stadion oder Schwimmhalle, Körper = alte Zeigerwaage, Verlauf = der ganze Monat auf der Stange, Einstellungen = je Art eine Scheibe. Darunter hat jede Seite einen gebauten Gegenstand: Rekordwand, Spindreihe und Stecktafel, Kraftrack mit Planer, Scheibenbaum und Muskeltafel, Zielgerade, Zielfoto, Anzeigetafel, Stoppuhren, Startnummern und Medaillenkasten, Gewichtsschreiber, Trainingsbuch. Eingabe-Blatt: Bahn/Becken von oben, Wanduhr, Kreidetafel.
- Unter der Bühne Milchglas über der unscharfen Halle. Bedienflächen im Bild sind Glastafeln (`data-glass`), die der Shader bricht.
- Archivo mit Breitenachse: breit und fett für Zahlen und Titel, normal für Text. Rot ist Marke und Aktion.
- Die Bühne füllt den ersten Bildschirm. iPad quer = Seitenleiste ab 1024 px, darunter Tableiste, bis 760 px Handy-Aufbau.
- Regeln: `prefers-reduced-motion` schaltet alles ab, keine gefilterten Elemente animieren, 44-px-Ziele, 16-px-Eingaben, kein Text unter 13 px,
  kein seitliches Scrollen ab 320 px, sichtbarer Fokus, keine Emoji, keine gesperrten Versalien.

## Arbeitsablauf pro Änderung (im Wurzelordner des Repos)
1. Teil in `src/` ändern, `python3 -I tools/build.py`.
2. Ansehen, Aufträge laufen parallel (vorher `export TL_TMP=<Scratchpad>`):
   `tools/tests/lk.sh bilder "a~heute~1180x820~dark" "b~kraft~820x1180~light" "c~verlauf~390x844~dark~full"`, Bilder liegen dann in `$TL_TMP/bilder`.
   Format: `name~ansicht~BREITExHÖHE~dark|light~optionen(+)`. Alle Seiten: `tools/tests/rauch.sh`. Bei Änderungen an Speichern/Laden zusätzlich `tools/tests/reg.sh b` (nachgebaute Datenbank), vor dem Veröffentlichen alle Gruppen.
3. `python3 -I tools/vorab.py` muss `SAUBER` melden.
4. Veröffentlichen: `get_artifact` (Version), `list_files`, frischer Datenexport mit `db_list` in den privaten Ordner, dann `publish_files` mit `slug`, `base_version`,
   `files:` `index.html` **und alle geänderten `b/…`** (Liste: `python3 -I tools/dateien.py --neu`), `shared_live:"public"`, `artifact_title:"Trainingslog"`, `label`.
   Vorher muss jede fremde Datei komplett gelesen sein. `claude:search` im Kopf bei Bedarf anpassen (unter 600 Zeichen, nichts Persönliches).
5. Prüfen: `list_files`-SHA-256 == `sha256sum index.html`, alle `b/…` vorhanden · `read_declaration` zeigt `db`, `downloads`, `user` · `db_whoami` ok · `db_usage` Dokumentzahl unverändert.
6. `python3 -I tools/dateien.py --live <Version>`, Version oben eintragen, committen, pushen. So entspricht jeder Stand im Repo einer veröffentlichten Version.
7. Rollback: `git checkout <Commit> -- src b`, bauen (Prüfsumme gegen `tools/live.txt` dieses Commits), veröffentlichen.

## Bilder neu rendern (`tools/halle/`)
- Die Skripte laufen direkt aus `tools/halle/` (`wr.sh skript.py key=wert`, wartet nicht; `run.sh` Proben, höchstens zwei zugleich; `heavy.sh` Endbilder, eines nach dem anderen). Zwischenlagen, Protokolle (`out/`) und Blender liegen im Arbeitsordner `/home/user/render`, relative Pfade meinen ihn. Packschritte schreiben direkt nach `b/` und `src/`, zum Ausprobieren `ziel=ORDNER` angeben (`aus_pack.py` und `dunst_pack.py` brauchen darin `src/`, die übrigen meinen damit den Bilderordner und wollen den Schrägstrich am Ende).
- Einrichten: `mkdir -p /home/user/render/out && cd /home/user/render && uv venv --python 3.13 venv && uv pip install --python venv/bin/python bpy==5.3.1 numpy pillow scipy opencv-python-headless`. Nur für die Muskeltafel: MakeHuman-Netz (CC0) nach `mh/` (`base.obj`, die in `figur_mesh.py` genannten `.target`-Dateien, `rigs/default*` aus `github.com/makehumancommunity/makehuman`, Ordner `makehuman/data`).
- Die Rohlagen aller jetzigen Bilder gab es nur im Container der Entstehung: wer ein Bild ändern will, rendert dessen Lagen neu (Cycles auf der CPU, je Szene Minuten bis Stunden). Am 2026-12-29 geprüft: Winterstadion, Medaillen, Spinde, Rack, Stoppuhren, Startnummern und Läufer entstehen mit diesen Skripten und den Rohlagen Byte für Byte wieder.
- Kette der Halle: Szene (`halle.py`, `stadion.py`, `becken.py`, `waage.py`) → EXR je Lichtlage → `pack.py` (Tonwert, WebP nach `b/`, Werte nach `meta.json`) → `meta2js.py` (`src/47-scn.js`).
- Stadion/Becken: `stadion.py`, `winter.py` (Lauf `win_fin.sh`, dann `win_fin2.sh`), `becken.py` → `aus_pack.py <szene> <quelle>`. Winter zuletzt: `win_bc.py winF .11`, dann `aus_pack.py track-winter winF w=2048 gw_kette=1.5 m_kette=6 box=-.93,.81,-1.20,.24 h0=31 gs=40 mb=1.2`. Dunst: `dunst.py s=win|stad o=winF|stadF`, dann `dunst_pack.py track-winter|track <quelle>`. `aus_meta.json` hält die Werte aller Szenen.
- Weitere: `tafel_*` (Anzeigetafel), `schreiber*`, `streifen.py`, `buch.py` + `buch_kacheln.py` (Drahtbindung, Papier, Leinen), `karte_*`, `putz.py`, `feier*.py`, `sprites.py`, `ueber*.py` (Bahn und Becken von oben, `feld-*`), `uhr*.py` (Wanduhr), `kreide*.py` + `wandlicht.py` (Tafel, `schiefer-*`), `birke.py` (Holz der Stecktafel).
- Kraftrack: `rack.py` (`teil=wand|stange|scheiben`, `bau=breit|hoch`), Helfer `werk.py`, Vorschau `rack_prev.py`, Lauf `rack_fin.sh` (überspringt Fertiges), dann `rack_pack.py`. Lochraster 50 mm; die sechs Teilungen der Skala liegen auf den Löchern `lo` bis `hi` (`GS` in `78-gestell.js`).
- Scheibenbaum: `rack.py teil=baum|baum0 bau=bb|bh` (mit und ohne Arme), Lauf `baum_fin.sh`, dann `rack_pack.py o=baumF nur=baum`.
- Stoppuhren: `stopp.py` (`teil=uhr|krone|glas|stange|wand`, `bau=breit|hoch`, 1 mm = .01), Lauf `stopp_fin.sh` (Bretterwand), dann `stopp_pack.py o=stoppF nur=wand|teile`.
- Startnummern: `bib.py` (`teil=bib nr=1..3 g=tag|nacht|maske`, `teil=seil`), Hintergrund `leine_fin.sh` (Stadion aus Augenhöhe, Sommer und Winter) und `leine_bad.sh` (Hallenbad), dann `bib_pack.py [nur=bib|grund] [satz=bad]`. Falten in zwei Lagen: `bib-N-<tag|nacht>` (Schatten, 28 % des Lichts, Nadeln) über dem gesetzten Text, `bib-N-…-l` (übriges Licht) darunter auf dem Papier, sonst wird die Druckfarbe grau. `stadion.py`/`winter.py`/`becken.py` immer mit `neu=0` (nutzt die fertige Szene), `weg=26` räumt Büsche vor der Kamera weg. `vorrang.sh` hält die Bretterwand an, bis diese Bilder fertig sind.
- Spindreihe: `spind.py` (Maße dort im Kopf, Lagen `sky sun sunM sunA lampe mond`, `teil=front|innen|rueck`, `bau=breit|hoch`), `spind_oben.py` (Ball, Hantel, Handtücher), `spind_ding.py` (Gegenstände im Fach). Lauf `spind_fin.sh` (überspringt Fertiges), dann `spind_pack.py o=spindF q=88 nur=front`, ebenso `nur=innen`. Die Lagen in Prozent in `19-spinde.css` gehören zu diesen Maßen.
- Zielgerade: `gerade_tex.py ZIEL [tartan linien-maske rand schatten wasser fliesen]` (braucht scipy/cv2: `venv/bin/python -I`), Kacheln direkt nach `b/`. Zielfoto: `laeufer.py` (hölzerner Läufer, Vorwärtskinematik, Aufnahme Spalte für Spalte wie eine Zielkamera; `ph` Schrittphase, `dip` Vorlage), Lauf `laeufer_fin.sh`, dann `lauf8.sh`, zuletzt `wr.sh lauf_pack.py` (druckt `brust` und `band` für `ZF_S`).
- Medaillenkasten: `medaille.py` (`teil=vorn|hinten|kasten|licht`, `bau=breit|mittel|hoch`, Lage `g=`; weißes Metall, Farbe erst im Packschritt), Läufe `med_fin.sh` und `med_licht.sh` (überspringen Fertiges), dann `medaille_pack.py o=medF nur=med|kasten|relief|licht`. Beschriftete Flächen (Mittelfeld, Messingschilder) bekommen dort eine Mindesthelligkeit (`matt`, `FE`, `FS`), im Shader ebenso (`lf`): sonst wird die Schrift in den dunklen Fächern des Sonnenschliffs unlesbar. `kontr2.sh ORDNER #card-mon` misst die Schrift in allen Lichtstimmungen, `wkmed.sh PORT BILDSCHIRM` prüft in Safaris Motor.
- `plaketten.py` = Scheibenfotos `b/scheiben.webp` (9 Farben × ohne/mit Nabe), `maske.py` = Fenstermasken.
- Farben der Bilder nur im Packschritt ändern, sonst passt das Echtzeitlicht nicht mehr.

## Plattform-Regeln (Artefakt)
- Laden nur von: inline, cdnjs.cloudflare.com, cdn.jsdelivr.net/npm, unpkg.com, fonts.googleapis.com/fonts.gstatic.com. Fremde Bilder sind blockiert; eigene Dateien des Artefakts laden relativ (`b/…`), dazu `data:`/`blob:`. Erlaubt sind nur Bild-, Video- und Tonformate, die geprüft werden können (WebP, PNG, JPEG, MP4, MP3 …).
  `fetch` zu fremden Hosts ist blockiert.
- Im Sandbox-Frame wirkungslos: `alert/confirm/prompt`, `window.print`, `<a download>`, Zwischenablage lesen, Web Share, Kamera/Standort.
  Dateiausgabe läuft über die `downloads`-Capability (`offerFile`), sonst Kopieren.
- Hash-Routen nur als schlichtes `#name` (ASCII, Ziffern, Bindestrich). Reserviert: settings, sidebar, customize, upgrade, downloads, comment-*.
- `viewport-fit=cover` nur mit `env(safe-area-inset-*)`-Polstern (bleibt so).

## Grenzen des lokalen Tests
- WebGL läuft hier in Software (langsam): Ruckeln in Bildern sagt nichts über das iPad. Echte Flüssigkeit kann nur der Nutzer beurteilen.
- Der Cloud-Adapter wird nur gegen eine nachgebaute Datenbank geprüft, nicht gegen die echte.
- Ganzseiten-Bilder zeigen fixierte Elemente mitten in der Seite, und während sanften Scrollens können leere Flächen erscheinen: Effekte des Bildschirmfotos.

## Neue Sitzung (frischer Container)
- App: Repo klonen, `python3 -I tools/build.py`. `python3 -I tools/dateien.py --neu` gibt `[]` aus, wenn der Stand der veröffentlichten Version entspricht. Mit `list_files` abgleichen, ob inzwischen woanders veröffentlicht wurde; dann `read_file` (`paths:["index.html"]`) holen und mit `tools/build.py --split` in `src/` zerlegen.
- Zum Bauen und für die Sichttests ist nichts zu installieren (Python 3, Node, Playwright mit Chromium, Pillow und numpy sind da). Safaris Motor: `apt-get install -y --no-install-recommends webkit2gtk-driver xvfb libgl1-mesa-dri libegl-mesa0 libgles2 gstreamer1.0-plugins-base`.
- Testdaten: ohne Export laufen alle Prüfungen mit erfundenen Daten. Echte Daten: `db_list` (Slug, Collection `data/users/<Besitzer-ID>`, `as_file:true`), in den privaten Ordner legen, `tools/dbdump_to_backup.py EIN.jsonl trainingslog-backup-<Datum>.json`.

## Offene Punkte
- Rückmeldung des Nutzers: läuft die 3D-Bühne auf dem iPad flüssig, klappt das Speichern wie gewohnt? (hier nicht prüfbar)
- Die Frage, ob „kg pro Woche“ und „seit …“ dieselbe Formel (7-Tage-Schnitt) nutzen sollen, ist gestellt und unbeantwortet.
- Bekannt, aus dem Original übernommen: „Du nimmst etwa … zu“ (Steigung aller Messungen) kann der kurzfristigen Änderung daneben widersprechen.
