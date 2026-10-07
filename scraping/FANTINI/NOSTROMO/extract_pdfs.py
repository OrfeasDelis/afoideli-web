"""Extracts what Fantini's PDFs print: text only, nothing is read from images or inferred.

Reads the PDFs that scrape.py downloaded (documents/) and writes, beside the page data:

    data/pdf/<art>.json     per article: the datasheet (finishes with article codes, pressure and flow table, bullets),
                            the spare-parts list, the technical drawing's numbers, the assembly instructions' page count
    data/series-pdf.json    the technical manual's general notes, finish codes with their RAL and base material
    documents/text/...      the full text of every PDF, page by page (git-ignored with documents/)

    python scraping/FANTINI/NOSTROMO/extract_pdfs.py

Needs PyMuPDF (fitz) and poppler's pdftotext on the PATH. Dimension numbers in the drawings carry no names in the text
layer (leader lines point at them), so they are kept as printed, in reading order, and never assigned to a dimension.
"""

import json
import re
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

import fitz

HERE = Path(__file__).resolve().parent
DOCS = HERE / "documents"
TEXT = DOCS / "text"
DATA = HERE / "data"
OUT = DATA / "pdf"
MANUAL = DOCS / "series" / "MANUALE_TECNICO-NOSTROMO_ENG_1775653588.pdf"
CATALOGUE = DOCS / "series" / "CATALOGO-NOSTROMO_ENG_1770040672.pdf"
FINISH_CODES = ("02", "13", "29", "P5", "P6", "P9", "S1", "S5", "Q7", "Q8", "93")
CODE = re.compile(r"\b(\d{2})\s([0-9A-Z]{2})\s([0-9A-Z]{3,})\b")
NUMBER = re.compile(r"^[Øø]?\d+(?:[.,]\d+)?(?:-\d+(?:[.,]\d+)?)?°?$")
UNIT_WORDS = {"MAX", "MAX.", "MIN", "MIN.", "Max"}
THREAD = re.compile(r'^(?:G\s?)?\d+/\d+["”]?$|^G$')
PDFTOTEXT = shutil.which("pdftotext")


def clean(text):
    return " ".join((text or "").split())


def pdf_pages(path):
    """Layout text, one string per page."""
    if PDFTOTEXT:
        raw = subprocess.run([PDFTOTEXT, "-layout", "-enc", "UTF-8", str(path), "-"], capture_output=True, check=True).stdout
        return raw.decode("utf-8", "replace").split("\f")[:-1] or [""]
    with fitz.open(path) as document:
        return [page.get_text("text", sort=True) for page in document]


def save_text(path, pages):
    target = TEXT / path.relative_to(DOCS).with_suffix(".txt")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text("".join(f"=== page {i} ===\n{text}\n" for i, text in enumerate(pages, 1)), encoding="utf-8")
    return target.relative_to(HERE).as_posix()


# ---------------------------------------------------------------- the manual's finish table
def manual_notes(document):
    """Page 3 of the technical manual. Paragraphs are text blocks; each 'Finishing:' block sits under the 'Base material:'
    block that shares its left edge, which is how a finish is tied to its base material."""
    blocks = [(round(b[0]), clean(b[4])) for b in document[2].get_text("blocks") if b[6] == 0 and clean(b[4])]
    materials = {x: text.split(":", 1)[1].strip() for x, text in blocks if text.startswith("Base material:")}
    codes = "|".join(FINISH_CODES)
    entry = re.compile(rf"\b({codes})\s+(.+?)(?=\s+(?:{codes})\s|$)")
    finishes = []
    for x, text in blocks:
        if not text.startswith("Finishing:"):
            continue
        for code, name in entry.findall(text[len("Finishing:") :]):
            ral = re.search(r"\(RAL\s*(\d{4})\)", name)
            finishes.append(
                {"code": code, "name": clean(re.sub(r"\(RAL\s*\d{4}\)", "", name)), "ral": ral.group(1) if ral else None, "baseMaterial": materials.get(x)}
            )
    skip = ("Base material:", "Finishing:")
    notes = [
        text.removeprefix("Technical information ").strip()
        for _, text in blocks
        if len(text) > 12 and not text.startswith(skip) and text != "NOSTROMO" and not text.isdigit()
    ]
    return {"page": 3, "notes": notes, "finishes": finishes}


# ---------------------------------------------------------------- the per-article datasheet
def bullets_of(lines):
    header, notes = [], []
    for index, line in enumerate(lines):
        for match in re.finditer(r"•\s*(.+?)(?=\s{3,}|•|$)", line):
            item = clean(match.group(1))
            ahead = " ".join(lines[index + 1 : index + 3])
            (notes if "Pressure" in ahead else header).append(item)
    return header, notes


def flow_table(lines):
    start = next((i for i, line in enumerate(lines) if "Pressure" in line and "Flow rate" in line), None)
    if start is None:
        return None
    rows = []
    for line in lines[start + 1 :]:
        match = re.search(r"(\d+(?:\.\d+)?)\s{2,}(\d+(?:\.\d+)?)\s*$", line)
        if match and not line.strip().startswith("Fratelli"):
            rows.append({"pressureBar": match.group(1), "flowRate": match.group(2)})
    return {"columns": ["Pressure (bar)", "Flow rate (l/min)"], "rows": rows}


def drawing_values(page, has_bullets):
    """Numbers in the drawing, as printed, in reading order. Above the ART. line on a single sheet; between the title and
    the aerator note on the drawing page of a two-page kit sheet."""
    words = page.get_text("words")
    art = next((w for w in words if w[4].startswith("ART")), None)
    aerator = next((w for w in words if w[4] == "Integrated"), None)
    if art is None:
        return []
    top, bottom = (0, art[1] - 3) if has_bullets else (art[3] + 28, aerator[1] - 2 if aerator else page.rect.height - 40)
    picked = [w for w in words if top <= w[1] < bottom and (NUMBER.match(w[4]) or w[4] in UNIT_WORDS or THREAD.match(w[4]))]
    return [w[4] for w in sorted(picked, key=lambda w: (round(w[1] / 6), w[0]))]


def sheet_of(path, names):
    pages = pdf_pages(path)
    sheet = {"file": path.relative_to(HERE).as_posix(), "pages": len(pages), "art": None, "title": None, "bullets": [], "flowNote": None,
             "finishes": [], "flow": None, "drawings": [], "contact": None, "textFile": save_text(path, pages)}
    seen = set()
    with fitz.open(path) as document:
        for number, text in enumerate(pages, 1):
            lines = [line for line in text.splitlines() if clean(line)]
            art = re.search(r"ART\.\s*(\S+(?:\s*\+\s*\S+)?)", text)
            sheet["art"] = sheet["art"] or (clean(art.group(1)) if art else None)
            title_at = next((i for i, line in enumerate(lines) if "ART." in line), None)
            if title_at is not None and sheet["title"] is None:
                for line in lines[title_at + 1 : title_at + 5]:
                    candidate = clean(re.split(r"\s{3,}", line.strip())[0])
                    if candidate and not candidate.startswith(("•", "External", "Built-in", "Date", "Project", "Finish")):
                        sheet["title"] = candidate
                        break
            header, notes = bullets_of(lines)
            sheet["bullets"] = sheet["bullets"] or header
            sheet["flowNote"] = sheet["flowNote"] or (notes[0] if notes else None)
            sheet["flow"] = sheet["flow"] or flow_table(lines)
            for prefix, code, suffix in CODE.findall(text):
                article = f"{prefix} {code} {suffix}"
                if article not in seen:
                    seen.add(article)
                    sheet["finishes"].append({"part": suffix, "articleCode": article, "finishCode": code, "finishName": names.get(code)})
            values = drawing_values(document[number - 1], bool(header))
            if values:
                sheet["drawings"].append({"page": number, "values": values})
            footer = next((clean(line) for line in lines if line.strip().startswith("Fratelli Fantini")), None)
            sheet["contact"] = sheet["contact"] or footer
    labels = [label for label in ("External piece", "Built-in piece") if label in "".join(pdf_pages(path))]
    parts = list(dict.fromkeys(f["part"] for f in sheet["finishes"]))
    sheet["partRoles"] = (
        [{"part": parts[0], "role": "External piece"}, {"part": parts[1], "role": "Built-in piece"}]
        if len(labels) == 2 and len(parts) == 2
        else []
    )
    return sheet


# ---------------------------------------------------------------- spare parts
ROW_START = re.compile(r"^\s*(\d{1,2})\s+([0-9A-Za-z_]{6,})\s{2,}(.+)$")
VALIDITY = re.compile(r"\s{2,}((?:Da|Fino a|From|Until|A partir de|Jusqu).*)$")


def split_validity(text):
    match = VALIDITY.search(text)
    return (text[: match.start()].strip(), clean(match.group(1))) if match else (text.strip(), None)


def spare_parts(path):
    pages = pdf_pages(path)
    lines = [line for text in pages for line in text.splitlines() if clean(line)]
    heading = next((clean(line) for line in lines if line.strip().startswith("ART.")), None)
    titles = [clean(part) for part in heading.split(" - ", 1)[1].split(" / ")] if heading and " - " in heading else []
    rows, current = [], None
    for line in lines:
        if line.strip().startswith(("ART.", "NOSTROMO")) or "Codice / Code" in line or line.strip().startswith("Fratelli"):
            continue
        start = ROW_START.match(line)
        if start:
            current = {"position": start.group(1), "code": start.group(2), "lines": [start.group(3)]}
            rows.append(current)
        elif current is not None:
            current["lines"].append(line.strip())
    # A vertically centred cell can print its Italian line above the code line, so it lands at the end of the row before.
    for before, after in zip(rows, rows[1:]):
        while len(before["lines"]) > 3 and len(after["lines"]) < 3:
            after["lines"].insert(0, before["lines"].pop())
    parts = []
    for row in rows:
        raw = list(row["lines"])
        split = [split_validity(text) for text in row["lines"]]
        names = [name for name, _ in split]
        validity = [note for _, note in split]
        parts.append(
            {
                "position": row["position"],
                "code": row["code"],
                "description": {"it": names[0], "en": names[1] if len(names) > 1 else None, "fr": " ".join(names[2:]) or None},
                "validity": {"it": validity[0], "en": validity[1] if len(validity) > 1 else None, "fr": validity[2] if len(validity) > 2 else None}
                if validity[0]
                else None,
                "lineCount": len(names),
                "irregular": len(names) != 3,
                "rawLines": raw,
            }
        )
    return {"file": path.relative_to(HERE).as_posix(), "pages": len(pages), "heading": heading,
            "title": dict(zip(("it", "en", "fr"), titles)) if titles else None, "parts": parts, "textFile": save_text(path, pages)}


def technical_drawing(path):
    with fitz.open(path) as document:
        words = [w for page in document for w in page.get_text("words")]
    picked = [w for w in words if NUMBER.match(w[4]) or w[4] in UNIT_WORDS or THREAD.match(w[4])]
    values = [w[4] for w in sorted(picked, key=lambda w: (round(w[1] / 6), w[0]))]
    return {"file": path.relative_to(HERE).as_posix(), "values": values}


def assembly(path):
    pages = pdf_pages(path)
    return {"file": path.relative_to(HERE).as_posix(), "pages": len(pages), "textFile": save_text(path, pages)}


# ---------------------------------------------------------------- the catalogue's article cells
HEADER = re.compile(r"^[0-9A-Z][0-9A-Z+]{2,}(?:\s*/\s*[0-9A-Z][0-9A-Z+]{2,})*$")
LANGUAGES = ("it", "en", "fr", "de", "es")


def catalogue_articles(path, first=31, last=36):
    """Pages 31 to 36 of the catalogue set each article in a cell: its codes, one description per language, the cartridge
    and the finish codes it comes in. Cells in one column belong together."""
    entries = []
    with fitz.open(path) as document:
        for number in range(first, last + 1):
            blocks = [(b[0], b[1], [clean(line) for line in b[4].splitlines() if clean(line)]) for b in document[number - 1].get_text("blocks") if b[6] == 0]
            section = next((lines[0] for x, y, lines in blocks if lines and "/" in lines[0] and lines[0].isupper() and y < 120 and "NOSTROMO" not in lines[0]), None)
            headers = [(x, y, lines) for x, y, lines in blocks if len(lines) >= 3 and HEADER.match(lines[0]) and any(c.isdigit() for c in lines[0])]
            for x, y, lines in headers:
                lower = [yy for xx, yy, _ in headers if abs(xx - x) < 6 and yy > y]
                limit = min(lower) if lower else 10_000
                cell = [b for b in blocks if abs(b[0] - x) < 6 and y < b[1] < limit]
                body = []
                for line in lines[1:]:
                    if line.startswith(("Cartuccia", "Finiture")):
                        break
                    body.append(line)
                sentences = [s for s in re.split(r"(?<=\.)\s+(?=[A-Z0-9])", " ".join(body)) if s]
                cartridge = next((" ".join(l) for _, _, l in cell if l and l[0].startswith("Cartuccia")), None)
                finishing = next((l for _, _, l in cell if l and l[0].startswith("Finiture")), None)
                variants = [
                    {"code": match.group(1), "note": match.group(2)}
                    for _, _, cell_lines in cell
                    for line in cell_lines
                    if (match := re.match(r"^([0-9A-Z][0-9A-Z+]{2,})\s+-\s+(.+)$", line))
                ]
                entries.append(
                    {
                        "page": number,
                        "section": section,
                        "codes": [c.strip() for c in lines[0].split("/")],
                        "descriptions": dict(zip(LANGUAGES, sentences)) if len(sentences) == len(LANGUAGES) else None,
                        "cartridge": cartridge,
                        "finishCodes": [c.strip() for c in finishing[1].split(",")] if finishing and len(finishing) > 1 else [],
                        "variants": variants,
                        "rawLines": body,
                    }
                )
    return entries


# ---------------------------------------------------------------- run
def kind_of(name):
    for prefix, kind in (("ENG_", "datasheet"), ("RIC_", "spareParts"), ("DIS_", "drawing"), ("ISTR_", "assembly")):
        if name.startswith(prefix):
            return kind
    return None


def article_pdfs(folder):
    found = {"assembly": []}
    for path in sorted(folder.glob("*.pdf")):
        kind = kind_of(path.name)
        if kind == "assembly":
            found["assembly"].append(path)
        elif kind:
            found[kind] = path
    return found


def main():
    retrieved = date.today().isoformat()
    OUT.mkdir(parents=True, exist_ok=True)
    manual_pages = pdf_pages(MANUAL)
    catalogue_pages = pdf_pages(CATALOGUE)
    with fitz.open(MANUAL) as manual:
        notes = manual_notes(manual)
    names = {finish["code"]: finish["name"] for finish in notes["finishes"]}
    series = {"retrieved": retrieved, "manual": {"file": MANUAL.relative_to(HERE).as_posix(), "pages": len(manual_pages),
              "textFile": save_text(MANUAL, manual_pages), **notes},
              "catalogue": {"file": CATALOGUE.relative_to(HERE).as_posix(), "pages": len(catalogue_pages), "textFile": save_text(CATALOGUE, catalogue_pages)}}
    (DATA / "series-pdf.json").write_text(json.dumps(series, indent=2, ensure_ascii=False), encoding="utf-8")
    articles = catalogue_articles(CATALOGUE)
    (DATA / "catalogue.json").write_text(json.dumps({"retrieved": retrieved, "file": CATALOGUE.relative_to(HERE).as_posix(), "articles": articles}, indent=2, ensure_ascii=False), encoding="utf-8")
    issues = [f"catalogue p{a['page']} {'/'.join(a['codes'])}: description is not five languages" for a in articles if not a["descriptions"]]
    for folder in sorted((DOCS / "products").iterdir()):
        files = article_pdfs(folder)
        record = {"art": folder.name, "retrieved": retrieved, "datasheet": None, "spareParts": None, "technicalDrawing": None, "assembly": []}
        if "datasheet" in files:
            record["datasheet"] = sheet_of(files["datasheet"], names)
        if "spareParts" in files:
            record["spareParts"] = spare_parts(files["spareParts"])
        if "drawing" in files:
            record["technicalDrawing"] = technical_drawing(files["drawing"])
        record["assembly"] = [assembly(path) for path in files["assembly"]]
        sheet = record["datasheet"]
        if sheet and not sheet["finishes"]:
            issues.append(f"{folder.name}: no finish codes found on the datasheet")
        if sheet and "Flow rate" in "".join(pdf_pages(files["datasheet"])) and not (sheet["flow"] and len(sheet["flow"]["rows"]) >= 3):
            issues.append(f"{folder.name}: flow table not read")
        odd = [p["position"] for p in (record["spareParts"] or {"parts": []})["parts"] if p["irregular"]]
        if odd:
            issues.append(f"{folder.name}: spare-part rows printed in an irregular layout (kept with rawLines): {', '.join(odd)}")
        (OUT / f"{folder.name}.json").write_text(json.dumps(record, indent=2, ensure_ascii=False), encoding="utf-8")
    (DATA / "pdf-issues.json").write_text(json.dumps(issues, indent=2, ensure_ascii=False), encoding="utf-8")
    sys.stdout.write(f"{len(list(OUT.glob('*.json')))} articles, {len(notes['finishes'])} finish codes, {len(issues)} issues to review\n")


if __name__ == "__main__":
    main()
