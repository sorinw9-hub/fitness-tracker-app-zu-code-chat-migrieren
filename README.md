# fitness-tracker-app-zu-code-chat-migrieren

**Trainingslog**, ein Fitness- und Trainingstagebuch als eine einzige Webseite: Kraft, Ausdauer, Körperwerte, Verlauf, Rekorde und Rückblicke in einer gerenderten alten Turnhalle. Reines HTML, CSS und JavaScript mit WebGL2, ohne Bibliotheken. Die App läuft als Artefakt auf claude.ai und speichert dort in ihrer eigenen Datenbank.

| Ordner | Inhalt |
|---|---|
| `src/` | Quellen der App, 67 Teile |
| `b/` | fertige Bilder der App (WebP), selbst gerendert |
| `tools/` | Bauen, Sicht- und Regressionstests, Render-Skripte für Blender (`tools/halle/`) |
| `CLAUDE.md` | Projektnotizen: Datenmodell, Aufbau, Arbeitsablauf, Veröffentlichen |

## Bauen und ansehen

```bash
python3 -I tools/build.py       # baut index.html aus src/
python3 -m http.server 8000     # dann http://localhost:8000 öffnen
```

Außerhalb von claude.ai speichert die App nur im Browser und zeigt Beispieldaten, bis der erste Eintrag da ist.

## Nicht enthalten

Persönliche Trainings- und Körperdaten (liegen nur in der Datenbank der App), die gebaute `index.html` und die Rohdaten der gerenderten Bilder.

Schrift: Archivo, SIL Open Font License, siehe `tools/archivo-LICENSE.txt`.
