"""Aplica arreglos por id. Uso: python3 pipeline/fix.py data/x/tema.json fixes.json
fixes.json = {"<id>": {"stem": "...", "options[3]": "...", "explanation": "...", "page": N}, "<id2>": "DROP"}"""
import json, re, sys
p, f = sys.argv[1:3]
d = json.load(open(p, encoding="utf-8")); fixes = json.load(open(f, encoding="utf-8"))
Q = {q["id"]: q for q in d["questions"]}
missing = [k for k in fixes if k not in Q]
if missing: sys.exit(f"ids no encontrados: {missing}")
drop = {k for k, v in fixes.items() if v == "DROP"}
for k, v in fixes.items():
    if v == "DROP": continue
    for field, val in v.items():
        m = re.fullmatch(r"options\[(\d)\]", field)
        if m: Q[k]["options"][int(m.group(1))] = val
        else: Q[k][field] = val
d["questions"] = [q for q in d["questions"] if q["id"] not in drop]
json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False)
print(f"{len(fixes) - len(drop)} arreglos, {len(drop)} descartes")
