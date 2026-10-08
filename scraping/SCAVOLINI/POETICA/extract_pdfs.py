"""Reads the Poetica catalogue and the colour chart (text only: pdftotext and PyMuPDF), as printed.

    python scraping/SCAVOLINI/POETICA/extract_pdfs.py

Writes documents/text/*.txt (the whole text, git-ignored) and data/catalogue.json, data/colour-chart.json. Nothing is
translated or tidied. The catalogue prints every caption in seven languages; only the English line (and the Italian
original beside it) is kept. Groupings that come from the page layout (which heading a swatch sits under) are marked
`byLayout` so a reviewer knows they were read from positions, not from a table.
"""

import json
import re
import subprocess
from datetime import date
from pathlib import Path

import fitz

HERE = Path(__file__).resolve().parent
DOCUMENTS = HERE / "documents"
TEXT = DOCUMENTS / "text"
DATA = HERE / "data"
CATALOGUE = DOCUMENTS / "POETICA_UA.pdf"
CHART = DOCUMENTS / "colour-chart.pdf"
SWATCH_PAGES = range(53, 60)  # catalogue pages 54 to 60: kitchen structure colours, door types and colours
SWATCH_CODE = re.compile(r"SCAV \d+[\w*]*(?: ?_\w+)?\*?")  # the code as printed, with its markers: SCAV 1016*, SCAV 1022_V
COMPOSITION_LABEL = re.compile(r"^(\d(?:\.\d)?) p\. (\d+)/(\d+)$")
LEGEND_LINE = re.compile(r"^[A-ZÀ-Ü0-9 .,/'’()\"“”&+-]+\s?:")
ENGLISH_CAPTION = re.compile(r"^(Composition|Corner|Linear|U-shaped)")
HEADING = re.compile(r"^(ANTA|STRUTTURA|PIANO|GOLA|VETRO)\b")
SPEC_SECTIONS = ("Kitchen cabinet", "Air Box cabinets", "Drawers and baskets", "Accessories", "Cabinet components")
CHART_TITLE_SIZE = 11.6
CHART_HEADING_SIZE = 9.3
SIBLING_LEGEND_Y = 540  # legend rows at or below this height belong to the `.1` variant on a shared legend page
WRAP_GAP = 3  # points between a colour name and its wrapped second line


def clean(text):
    return " ".join((text or "").split())


def lines_of(block):
    return [clean(line) for line in block[4].split("\n") if clean(line)]


def pdftotext(source, target):
    TEXT.mkdir(parents=True, exist_ok=True)
    subprocess.run(["pdftotext", "-enc", "UTF-8", "-layout", str(source), str(target)], check=True)


# ---------- catalogue: compositions ---------------------------------------------------------------------------------


def composition_labels(page):
    """The contents page: each composition's number, catalogue page range, Italian and English caption."""
    blocks = page.get_text("blocks")
    labels = []
    for block in blocks:
        found = COMPOSITION_LABEL.match(clean(block[4]))
        if found:
            labels.append({"id": found.group(1), "pages": f"{found.group(2)}/{found.group(3)}", "x": block[0], "y": block[1]})
    for label in labels:
        column = sorted((b for b in blocks if abs(b[0] - label["x"]) < 4 and b[1] > label["y"]), key=lambda b: b[1])
        captions = []
        for block in column:
            text = clean(block[4])
            if COMPOSITION_LABEL.match(text) or text.startswith("p."):
                break
            captions.append(text)
        english = next((c for c in captions if ENGLISH_CAPTION.match(c)), None)
        label["captionIt"] = captions[0] if captions and captions[0] != english else None
        label["captionEn"] = english
    return [{key: value for key, value in label.items() if key not in ("x", "y")} for label in labels]


def composition_of_page(text):
    found = re.findall(r"Poetica\s*(\d(?:\.\d)?)\b", text)
    return found[0] if found else None


def page_legend(page):
    entries = []
    for block in page.get_text("blocks"):
        lines = lines_of(block)
        if len(lines) >= 2 and LEGEND_LINE.match(lines[0]) and LEGEND_LINE.match(lines[1]):
            entries.append({"it": lines[0], "en": lines[1], "y": round(block[1])})
    return entries


def grip_profiles(page):
    found = []
    for block in page.get_text("blocks"):
        for line in lines_of(block):
            if "recessed grip profile and plinth" in line:
                found.append({"en": line, "y": round(block[1])})
    return found


def door_description(page):
    for block in page.get_text("blocks"):
        lines = lines_of(block)
        if len(lines) >= 3 and lines[0].startswith("Frame door -"):
            return {"title": lines[0], "subtitle": lines[1], "text": " ".join(lines[2:])}
    return None


def read_compositions(doc):
    """Per composition: its pages, legend rows and grip-profile line. A legend page that also serves the composition's
    `.1` variant (3 and 3.1, 4 and 4.1) lists the variant's rows from SIBLING_LEGEND_Y down; that split is read from the layout."""
    labels = {label["id"]: label for label in composition_labels(doc[2])}
    for label in labels.values():
        label.update({"pdfPages": [], "legend": [], "gripProfile": [], "doorDescriptions": [], "legendSplitByLayout": False})
    for index in range(3, 52):
        page = doc[index]
        own = composition_of_page(page.get_text())
        if own not in labels:
            continue
        sibling = f"{own}.1" if f"{own}.1" in labels else None
        labels[own]["pdfPages"].append(index + 1)
        for entry in page_legend(page):
            owner = sibling if sibling and entry["y"] >= SIBLING_LEGEND_Y else own
            labels[owner]["legendSplitByLayout"] = labels[owner]["legendSplitByLayout"] or owner != own
            labels[owner]["legend"].append({"it": entry["it"], "en": entry["en"], "pdfPage": index + 1})
        for profile in grip_profiles(page):
            owner = sibling if sibling and profile["y"] >= SIBLING_LEGEND_Y else own
            labels[owner]["gripProfile"].append({"en": profile["en"], "pdfPage": index + 1})
        description = door_description(page)
        if description:
            labels[own]["doorDescriptions"].append({**description, "pdfPage": index + 1})
    return list(labels.values())


def read_intro(doc):
    """The English introduction on catalogue page 2: heading line, then the paragraphs (the second is not on the web page)."""
    for block in doc[1].get_text("blocks"):
        lines = lines_of(block)
        if lines and lines[0] == "Tradition and warmth":
            text = " ".join(lines[1:])
            head, sep, tail = text.partition(" The culmination")
            return {"heading": lines[0], "paragraphs": [head] + ([f"The culmination{tail}"] if sep else []), "pdfPage": 2}
    return None


# ---------- catalogue: swatches -------------------------------------------------------------------------------------


def column_of(block):
    return 0 if block[0] < 900 else 1


def is_heading(lines):
    return bool(lines) and (lines[0] == "STRUTTURA CUCINA" or (len(lines) == 1 and HEADING.match(lines[0]) and "SP." in lines[0]))


def read_swatches(doc):
    """Door and structure colours: a 'SCAV nnnn' code block with the name block beneath it, grouped by the heading above."""
    swatches, headings = [], []
    for index in SWATCH_PAGES:
        blocks = doc[index].get_text("blocks")
        codes = [b for b in blocks if SWATCH_CODE.fullmatch(clean(b[4]))]
        page_headings = [
            {"text": lines_of(b)[0], "y": b[1], "column": column_of(b)} for b in blocks if is_heading(lines_of(b))
        ]
        headings.extend({"text": h["text"], "pdfPage": index + 1} for h in page_headings)
        for code in codes:
            names = [b for b in blocks if abs(b[0] - code[0]) < 4 and 0 < b[1] - code[1] < 40 and lines_of(b) and not lines_of(b)[0].startswith("SCAV")]
            if not names:
                continue
            name = min(names, key=lambda b: b[1] - code[1])
            above = [h for h in page_headings if h["column"] == column_of(code) and h["y"] <= code[1]]
            above = above or [h for h in page_headings if h["y"] <= code[1]]  # a heading that spans the page width
            swatches.append(
                {
                    "code": clean(code[4]),
                    "nameIt": lines_of(name)[0],
                    "nameEn": lines_of(name)[1] if len(lines_of(name)) > 1 else None,
                    "group": max(above, key=lambda h: h["y"])["text"] if above else None,
                    "byLayout": True,
                    "pdfPage": index + 1,
                }
            )
        if index == SWATCH_PAGES[0]:  # the structure colours carry no SCAV code in this table
            for block in blocks:
                lines = lines_of(block)
                if 140 < block[1] < 200 and len(lines) >= 3 and lines[0].isupper():
                    swatches.append({"code": None, "nameIt": lines[0], "nameEn": lines[1], "group": "STRUTTURA CUCINA", "byLayout": True, "pdfPage": index + 1})
    return swatches, headings


# ---------- catalogue: product specification (English) --------------------------------------------------------------


def english_specification_lines(doc):
    first = doc[66].get_text()
    second = doc[67].get_text()
    text = first[first.index("\nEN\n") + 4 :] + "\n" + second[second.index("EN\n") + 3 : re.search(r"(?m)^FR\s*$", second).start()]
    return [clean(line) for line in text.split("\n") if clean(line)]


def is_capitals(line):
    letters = [c for c in line if c.isalpha()]
    return len(letters) > 2 and all(c.isupper() for c in letters)


def read_specification(doc):
    """The English 'Product specifications' as printed: section titles, capital-letter headings, and the text under each."""
    entries, section = [], None
    for line in english_specification_lines(doc):
        if line in SPEC_SECTIONS:
            section = line
        elif is_capitals(line):
            if entries and not entries[-1]["text"] and entries[-1]["section"] == section:
                entries[-1]["heading"] = f"{entries[-1]['heading']} {line}"
            else:
                entries.append({"section": section, "heading": line, "text": []})
        else:
            if not entries:
                entries.append({"section": section, "heading": None, "text": []})
            entries[-1]["text"].append(line)
    return [{**entry, "text": " ".join(entry["text"])} for entry in entries]


# ---------- colour chart --------------------------------------------------------------------------------------------


def chart_lines(page):
    items = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            items.append(
                {
                    "text": clean("".join(s["text"] for s in line["spans"])),
                    "size": round(line["spans"][0]["size"], 1),
                    "x": line["bbox"][0],
                    "y": line["bbox"][1],
                    "bottom": line["bbox"][3],
                }
            )
    return sorted(items, key=lambda i: (round(i["y"] / 3), i["x"]))


def read_chart(doc):
    """Group headings are the 9.3 pt lines, colour names the 6.4 pt lines; a name wrapped onto a second line is joined."""
    groups, current = [], None
    for number, page in enumerate(doc, start=1):
        recent = []
        for item in chart_lines(page):
            if item["size"] == CHART_TITLE_SIZE:
                continue
            if item["size"] == CHART_HEADING_SIZE:
                current = {"heading": item["text"], "pdfPage": number, "names": []}
                groups.append(current)
                recent = []
                continue
            wrapped = next((r for r in recent if abs(r["x"] - item["x"]) < 8 and 0 <= item["y"] - r["bottom"] < WRAP_GAP), None)
            if wrapped is not None:
                current["names"][wrapped["index"]] = f"{current['names'][wrapped['index']]} {item['text']}"
                continue
            current["names"].append(item["text"])
            recent = [r for r in recent if item["y"] - r["bottom"] < 20] + [{**item, "index": len(current["names"]) - 1}]
    return groups


def write(name, payload):
    (DATA / name).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    DATA.mkdir(exist_ok=True)
    for source, name in ((CATALOGUE, "catalogue"), (CHART, "colour-chart")):
        pdftotext(source, TEXT / f"{name}.txt")
    today = date.today().isoformat()
    doc = fitz.open(CATALOGUE)
    swatches, headings = read_swatches(doc)
    catalogue = {
        "source": "documents/POETICA_UA.pdf",
        "pages": len(doc),
        "metadata": {key: doc.metadata.get(key) for key in ("title", "author", "creationDate", "modDate")},
        "languages": ["it", "en", "fr", "de", "es", "ru", "zh"],
        "intro": read_intro(doc),
        "compositions": read_compositions(doc),
        "swatchHeadings": headings,
        "swatches": swatches,
        "specification": read_specification(doc),
        "textFile": "documents/text/catalogue.txt",
        "retrieved": today,
    }
    write("catalogue.json", catalogue)
    chart_doc = fitz.open(CHART)
    groups = read_chart(chart_doc)
    write(
        "colour-chart.json",
        {"source": "documents/colour-chart.pdf", "pages": len(chart_doc), "title": "Palette_Colori Poetica", "groups": groups, "textFile": "documents/text/colour-chart.txt", "retrieved": today},
    )
    print(
        f"{len(catalogue['compositions'])} compositions, {len(swatches)} catalogue swatches, "
        f"{len(catalogue['specification'])} specification entries, {len(groups)} chart groups, {sum(len(g['names']) for g in groups)} chart names"
    )


if __name__ == "__main__":
    main()
