"""Regenera data/anatomia/index.json con los temas que tengan JSON. Orden y títulos fijos."""
import json, os
TOPICS = [("cabeza1", "Cabeza I: cráneo y encéfalo", "Cabeza I_ Cráneo y encéfalo.pdf"),
          ("cabeza2", "Cabeza II: pares craneales y sentidos", "Cabeza II pares craneales y organos de los sentidos.pdf"),
          ("respiratorio", "Aparato respiratorio", "5 - Aparato respiratorio.pdf"),
          ("cardiovascular", "Aparato cardiovascular", "Aparato cardiovascular.pdf"),
          ("digestivo", "Aparato digestivo", "Aparato digestivo.pdf"),
          ("urinario", "Aparato urinario", "Aparato urinario.pdf"),
          ("genital", "Aparato genital", "Aparato genital - ACTUALIZADO.pdf")]
idx = {"id": "anatomia", "title": "Anatomía", "topics": []}
for tid, title, pdf in TOPICS:
    f = f"data/anatomia/{tid}.json"
    if os.path.exists(f):
        n = len(json.load(open(f, encoding="utf-8"))["questions"])
        idx["topics"].append({"id": tid, "title": title, "pdf": pdf, "file": f"{tid}.json", "count": n})
json.dump(idx, open("data/anatomia/index.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print([(t["id"], t["count"]) for t in idx["topics"]])
