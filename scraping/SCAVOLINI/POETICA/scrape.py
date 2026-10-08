"""Scavolini Poetica scraper.

Reads the Greek page address in POETICA.txt, finds the English counterpart through the page's hreflang link, and writes
what both pages print, as printed, to data/pages.json. The pages are server-rendered, so plain HTTP is enough (crawl4ai,
used for Fantini, is not needed here). Nothing is translated, rounded or derived. Run from anywhere:

    python scraping/SCAVOLINI/POETICA/scrape.py                    # pages -> raw/pages, data/pages.json
    python scraping/SCAVOLINI/POETICA/scrape.py --images           # + the collection's photographs and swatches
    python scraping/SCAVOLINI/POETICA/scrape.py --documents        # + the catalogue and the colour chart PDFs

Cached pages in raw/pages are reused unless --refresh is given. robots.txt disallows only /download/*; none is fetched.
"""

import argparse
import json
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path
from urllib.parse import quote, urljoin

from bs4 import BeautifulSoup
from PIL import Image

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw" / "pages"
DATA = HERE / "data"
IMAGES = HERE / "images"
DOCUMENTS = HERE / "documents"
PAUSE_SECONDS = 2.0
USER_AGENT = "Mozilla/5.0 (compatible; AfoiDeliCatalogueReview/1.0)"
IMAGE_HOST = "scavolini-cdn.thron.com/delivery/public/image/scavolini/"


def clean(text):
    return " ".join((text or "").split())


def fetch(url, dest=None):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=120) as response:
        body = response.read()
    time.sleep(PAUSE_SECONDS)
    if dest is not None:
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(body)
    return body


def load_page(name, url, refresh):
    path = RAW / f"{name}.html"
    if refresh or not path.exists():
        fetch(url, path)
    return path.read_text(encoding="utf-8")


def english_url(greek_html, greek_url):
    soup = BeautifulSoup(greek_html, "html.parser")
    link = soup.select_one('link[rel="alternate"][hreflang="en"]')
    if not link:
        sys.exit("no hreflang=en link on the Greek page")
    return urljoin(greek_url, link["href"])


# ---------- images --------------------------------------------------------------------------------------------------


def image_of(picture):
    """The picture's photograph: id, file name and the supplier's full-size address (the 0x0 rendition)."""
    img = picture.select_one("img")
    src = (img.get("src") or img.get("data-src") or "") if img else ""
    found = re.search(r"/image/scavolini/([0-9a-f-]{36})/nuctwf/std/[^/]+/(.+)$", src)
    if not found:
        return None
    uuid, name = found.group(1), found.group(2)
    return {
        "id": uuid,
        "fileName": name,
        "url": f"https://{IMAGE_HOST}{uuid}/nuctwf/std/0x0/{quote(name)}",
        "alt": clean(img.get("alt")) or None,
    }


def pictures(node):
    found = [image_of(p) for p in node.select("picture")]
    return [image for image in found if image]


# ---------- one language page --------------------------------------------------------------------------------------


def parse_page(html, url):
    soup = BeautifulSoup(html, "html.parser")
    out = {"url": url, "lang": soup.html.get("lang")}
    title = soup.select_one("title")
    out["title"] = clean(title.get_text()) if title else None
    intro = soup.select_one("section.sn_intro_kitchens")
    out["name"] = clean(intro.select_one("h1").get_text())
    out["tagline"] = clean(intro.select_one(".sn_paragraph_xxl").get_text(" "))
    out["anchors"] = [clean(a.get_text()) for a in intro.select("a[data-anchor]")]
    out["features"] = [clean(s.get_text()) for s in intro.select(".sn_intro_kitchens_features span")]
    out["heroImage"] = pictures(intro)[0]
    block = soup.select_one("section.sn_info_image")
    out["introTitle"] = clean(block.select_one(".h5").get_text())
    paragraph = block.select_one(".sn_info_image_content p")
    out["introParagraphs"] = [clean(part) for part in paragraph.get_text("\n").split("\n") if clean(part)]
    out["introImage"] = pictures(block)[0]
    catalogue = block.select_one("a#richiesta-catalogo-api")
    out["catalogue"] = {"label": clean(catalogue.get_text()), "url": catalogue["href"]}
    out["compositions"] = [
        {"image": pictures(fig)[0], "caption": clean(fig.select_one("figcaption").get_text())}
        for fig in soup.select("section.sn_slider_details figure")
    ]
    out["mustHaves"] = []
    for slide in soup.select("section.sn_slider_highlights .swiper-slide"):
        out["mustHaves"].append(
            {
                "index": clean(slide.select_one(".index").get_text()),
                "title": clean(slide.select_one(".title").get_text()),
                "image": pictures(slide)[0],
            }
        )
    colours = soup.select_one("section.sn_slider_colors")
    out["coloursTitle"] = clean(colours.select_one("h2").get_text())
    out["colourDetailImages"] = [pictures(fig)[0] for fig in colours.select(".sn_slider_colors_details figure")]
    out["colourPairs"] = []
    for fig in colours.select(".sn_slider_colors_thumbs figure"):
        names = [clean(s.get_text()) for s in fig.select("figcaption strong")]
        out["colourPairs"].append({"caption": clean(fig.select_one("figcaption").get_text(" ")), "names": names, "swatches": pictures(fig)})
    chart = colours.select_one('a[href*="create_PDF"]')
    out["colourChart"] = {"label": clean(chart.get_text()), "url": urljoin(url, chart["href"])}
    out["advantages"] = [
        {"title": clean(col.select_one(".h6").get_text()), "text": clean(col.select_one(".sn_paragraph").get_text())}
        for col in soup.select("section.sn_text_cols .col-12")
    ]
    out["fullImage"] = pictures(soup.select_one("section.sn_image_full"))[0]
    out["combine"] = parse_combine(soup, url)
    related = soup.select_one("section.sn_related_collection")
    out["relatedCollection"] = {
        "text": [clean(t.get_text(" ")) for t in related.select(".h3, .sn_paragraph_xxl, a")] if related else [],
        "image": pictures(related)[0] if related else None,
        "links": [urljoin(url, a["href"]) for a in related.select("a[href]")] if related else [],
    }
    footer = soup.select_one("footer")
    out["footer"] = clean(footer.get_text(" | ")) if footer else None
    return out


def parse_combine(soup, url):
    """The 'to combine with' lists: other Scavolini products (tables, chairs, stools), by name and sheet address."""
    section = soup.select_one("section.sn_slider_accessories")
    labels = [clean(el.get_text()) for el in section.select(".sn_slider_accessories_tabs a")]
    items = []
    for thumb in section.select(".sn_slider_accessories_thumbs .swiper-slide"):
        name = thumb.select_one(".title, .h4, .h5, .h6, strong") or thumb.find(string=True, recursive=False)
        sheet = thumb.select_one("a[href]:not([href^='javascript'])")
        if sheet and name:
            photo = pictures(thumb)
            items.append(
                {
                    "name": clean(name.get_text() if hasattr(name, "get_text") else name),
                    "url": urljoin(url, sheet["href"]),
                    "imageFileName": photo[0]["fileName"] if photo else None,
                }
            )
    return {"labels": labels, "items": items}


# ---------- downloads -----------------------------------------------------------------------------------------------


def all_images(page):
    seen = {}

    def add(image, role, caption):
        if image and image["id"] not in seen:
            seen[image["id"]] = {**image, "role": role, "caption": caption}

    add(page["heroImage"], "cover", None)
    add(page["introImage"], "editorial", None)
    for item in page["compositions"]:
        add(item["image"], "ambient", item["caption"])
    for item in page["mustHaves"]:
        add(item["image"], "detail", item["title"])
    for image in page["colourDetailImages"]:
        add(image, "ambient", None)
    for pair in page["colourPairs"]:
        for image in pair["swatches"]:
            add(image, "swatch", None)
    add(page["fullImage"], "editorial", None)
    add(page["relatedCollection"]["image"], "editorial", None)
    return list(seen.values())


def download_images(images):
    manifest = []
    for image in images:
        name = re.sub(r"[^A-Za-z0-9._-]+", "_", image["fileName"])
        dest = IMAGES / f"{image['id'][:8]}-{name}"
        if not dest.exists():
            fetch(image["url"], dest)
        with Image.open(dest) as opened:
            width, height = opened.size
        manifest.append({**image, "file": dest.relative_to(HERE).as_posix(), "sizeBytes": dest.stat().st_size, "width": width, "height": height})
    return manifest


def download_documents(page):
    DOCUMENTS.mkdir(exist_ok=True)
    catalogue = DOCUMENTS / "POETICA_UA.pdf"
    if not catalogue.exists():
        fetch(page["catalogue"]["url"], catalogue)
    chart = DOCUMENTS / "colour-chart.pdf"
    if not chart.exists():
        fetch(page["colourChart"]["url"], chart)
    return [
        {"kind": "catalogue", "label": page["catalogue"]["label"], "url": page["catalogue"]["url"], "file": catalogue.relative_to(HERE).as_posix()},
        {"kind": "other", "label": page["colourChart"]["label"], "url": page["colourChart"]["url"], "file": chart.relative_to(HERE).as_posix()},
    ]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--images", action="store_true")
    parser.add_argument("--documents", action="store_true")
    args = parser.parse_args()

    greek_url = (HERE / "POETICA.txt").read_text(encoding="utf-8").split()[0]
    greek_html = load_page("gr-main", greek_url, args.refresh)
    en_url = english_url(greek_html, greek_url)
    english_html = load_page("en-main", en_url, args.refresh)
    pages = {"el": parse_page(greek_html, greek_url), "en": parse_page(english_html, en_url), "retrieved": date.today().isoformat()}
    pages["images"] = all_images(pages["en"])
    DATA.mkdir(exist_ok=True)
    if args.images:
        pages["images"] = download_images(pages["images"])
    if args.documents:
        pages["documents"] = download_documents(pages["en"])
    (DATA / "pages.json").write_text(json.dumps(pages, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(pages['images'])} images, {len(pages['en']['compositions'])} compositions, {len(pages['en']['combine']['items'])} combine-with items")


if __name__ == "__main__":
    main()
