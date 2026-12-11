"""Extrae texto y una imagen por página de un PDF.

Uso: python3 pipeline/extract.py "<pdf>" work/<tema>
Escribe <outdir>/pages.json = [{"page": n, "text": "...", "png": "p-NNN.png"}]
y los PNG a 100 dpi en <outdir>. work/ no se publica (.gitignore).
"""
import json
import subprocess
import sys
from pathlib import Path


def page_count(pdf: str) -> int:
    info = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True, check=True).stdout
    return int(next(l for l in info.splitlines() if l.startswith("Pages:")).split()[1])


def main(pdf: str, outdir: str) -> None:
    out = Path(outdir)
    out.mkdir(parents=True, exist_ok=True)
    n = page_count(pdf)
    subprocess.run(["pdftoppm", "-r", "100", "-png", pdf, str(out / "p")], check=True)
    pngs = sorted(out.glob("p-*.png"))
    width = len(pngs[0].stem.split("-")[1]) if pngs else 3
    pages = []
    for i in range(1, n + 1):
        text = subprocess.run(["pdftotext", "-layout", "-f", str(i), "-l", str(i), pdf, "-"],
                              capture_output=True, text=True, check=True).stdout
        pages.append({"page": i, "text": text.strip(), "png": f"p-{i:0{width}d}.png"})
    (out / "pages.json").write_text(json.dumps(pages, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{n} páginas → {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
