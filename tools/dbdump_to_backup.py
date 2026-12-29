#!/usr/bin/env python3
"""Wandelt einen db_list-Export (JSONL, eine Zeile pro Dokument) in das Backup-Format der App um:
   {app:'trainingslog', v:1, exported, settings, months}
Die Datei ist identisch aufgebaut wie "Backup speichern" in den App-Einstellungen und kann dort
wieder eingespielt werden (Einstellungen > Backup > Backup einspielen; das Einspielen führt zusammen).

Aufruf (beide Dateien im privaten Ordner neben dem Repo, nie darin):
  python3 -I tools/dbdump_to_backup.py <eingabe.jsonl> <ausgabe.json>
"""
import datetime
import json
import sys

if len(sys.argv) != 3:
    sys.exit(__doc__)
src, dst = sys.argv[1], sys.argv[2]

months, settings, other = {}, None, []
with open(src, encoding="utf-8") as f:
    for line in f:
        line = line.strip()
        if not line:
            continue
        doc = json.loads(line)
        doc_id, data = doc.get("id", ""), doc.get("data")
        if doc_id.startswith("m-"):
            months[doc_id] = data
        elif doc_id == "settings":
            settings = data
        else:
            other.append(doc_id)  # z. B. "draft" (angefangener Eintrag): gehört nicht ins Backup

out = {
    "app": "trainingslog",
    "v": 1,
    "exported": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
    "settings": settings,
    "months": months,
}
with open(dst, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

n_sessions = sum(len([e for e in (m.get("s") or {}).values() if e and not e.get("del")]) for m in months.values())
n_body = sum(len([b for b in (m.get("w") or {}).values() if b and not b.get("del")]) for m in months.values())
print(f"{len(months)} Monate, {n_sessions} Trainings, {n_body} Körperwerte, settings={'ja' if settings else 'nein'}"
      + (f", übersprungen: {other}" if other else "") + f" -> {dst}")
