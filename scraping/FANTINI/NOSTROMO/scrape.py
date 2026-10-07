"""Fantini Nostromo scraper (crawl4ai).

Reads the series URL in NOSTROMO.txt, fetches the series pages and every Nostromo product page they lead to, and writes
what the pages print, as printed, to data/. Nothing is translated, rounded or derived: a value the page does not state is
left null or out. Run from anywhere:

    python scraping/FANTINI/NOSTROMO/scrape.py                    # pages -> raw/pages, data/
    python scraping/FANTINI/NOSTROMO/scrape.py --images           # + download photographs, swatches, certification marks
    python scraping/FANTINI/NOSTROMO/scrape.py --documents series # + the catalogue and technical manual PDFs
    python scraping/FANTINI/NOSTROMO/scrape.py --documents pdf    # + every product PDF (drawing, manual, details, spares)

Cached pages in raw/pages are reused unless --refresh is given, so a re-run does not hit the site again.
"""

import argparse
import asyncio
import hashlib
import json
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

from bs4 import BeautifulSoup

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw" / "pages"
DATA = HERE / "data"
PRODUCTS = DATA / "products"
IMAGES = HERE / "images"
DOCUMENTS = HERE / "documents"
BASE = "https://www.fantini.it"
SERIES = "Nostromo"
SERIES_PAGES = ("concept", "gallery", "downloads")
PAUSE_SECONDS = 1.0
BATCH = 3
USER_AGENT = "Mozilla/5.0 (compatible; AfoiDeliCatalogueReview/1.0)"
CARD = "article.component-card-product-traditional"
TRANSFORM = re.compile(r"^[a-z]{1,3}_[^/]*$")


def clean(text):
    return " ".join((text or "").split())


def full_image(url):
    """The same file without Cloudinary's resize/format segments (the supplier's own full-size path)."""
    head, sep, tail = url.partition("/upload/")
    if not sep:
        return url
    kept = [seg for seg in tail.split("/") if not TRANSFORM.match(seg) and not re.fullmatch(r"v\d+", seg)]
    return f"{head}{sep}{'/'.join(kept)}"


def slug_of(url):
    return urlparse(url).path.strip("/").split("/")[-1]


# ---------- parsing -------------------------------------------------------------------------------------------------


def parse_card(card):
    art = next((clean(s.get_text()) for s in card.select("header span") if clean(s.get_text()).startswith("Art.")), "")
    link = card.select_one("a[data-to]")
    image = card.select_one("img")
    meta = {}
    for li in card.select("li"):
        parts = [clean(s.get_text()) for s in li.select("span")]
        if len(parts) >= 2:
            meta[parts[0].rstrip(":")] = parts[1]
    text = clean(card.get_text(" "))
    tail = re.search(r"Finish:\s*" + re.escape(meta.get("Finish", "")) + r"\s*(.*?)\s*(?:Available in|Open link|$)", text)
    available = re.search(r"Available in (\d+) different finishes", text)
    listing = [clean(part) for part in (tail.group(1) if tail else "").split("➝") if clean(part)]
    return {
        "art": art.replace("Art.", "").strip() or None,
        "url": BASE + link["data-to"] if link else None,
        "title": clean(card.select_one("footer p").get_text()) if card.select_one("footer p") else None,
        "image": image["src"] if image else None,
        "meta": meta,
        "listing": listing,
        "finishesAvailable": int(available.group(1)) if available else None,
    }


def parse_header(soup):
    h1 = soup.find("h1")
    block = h1.find_parent() if h1 else None
    facts = {}
    if block:
        for li in block.select("li"):
            parts = [clean(s.get_text()) for s in li.select("span")] or clean(li.get_text()).split(":", 1)
            if len(parts) >= 2:
                facts[parts[0].rstrip(":")] = parts[1]
    return clean(h1.get_text()) if h1 else None, facts


def parse_specs(soup):
    arts = [h for h in soup.find_all("h2") if clean(h.get_text()).startswith("Art.")]
    if not arts:
        return None, None, []
    block = arts[-1].find_parent()
    finish_label = next((s for s in block.find_all("span") if clean(s.get_text()) == "Finish:"), None)
    finish = clean(finish_label.find_next_sibling("span").get_text()) if finish_label else None
    code = clean(arts[-1].get_text()).replace("Art.", "").strip()
    return code, finish, [clean(li.get_text()) for li in block.select(".rich-html-typography li")]


def facts_from_specs(specs):
    """Only the two statements that carry a value become key facts; the wording and units stay as printed."""
    rules = (("Spout projection", r"^spout projection (.+)$"), ("Flow restrictor", r"^flow restrictor (.+)$"))
    out = []
    for label, pattern in rules:
        for spec in specs:
            hit = re.match(pattern, spec, re.I)
            if hit:
                out.append({"label": label, "value": hit.group(1)})
    return out


def parse_product(html, url):
    soup = BeautifulSoup(html, "html.parser")
    ld = next((json.loads(t.string) for t in soup.find_all("script", type="application/ld+json") if t.string), {})
    series, header = parse_header(soup)
    code, finish, specs = parse_specs(soup)
    marker = next((h for h in soup.find_all("h2") if clean(h.get_text()) == "Product variants"), None)
    before = marker.find_all_previous("a") if marker else soup.find_all("a")
    downloads = [
        {"label": a.get("title") or clean(a.get_text()).replace(" Download icon", ""), "url": a["href"]}
        for a in reversed(before)
        if a.get("href", "").startswith("https://res.cloudinary.com") and re.search(r"\.(pdf|zip|dwg|dxf)$", a["href"], re.I)
        and "Fratelli_Fantini" not in a["href"]
    ]
    swatches = [{"name": i.get("alt"), "swatch": i["src"]} for i in soup.select("img[src*=FINITURA_]")]
    certs = [i["src"] for i in soup.select("img[src*=cloudinary]") if i.get("alt") == "Certification"]
    group = marker.find_next("h1") if marker else None
    return {
        "art": ld.get("name") or code,
        "url": url,
        "series": series,
        "design": header.get("Design"),
        "collection": header.get("Collection"),
        "productGroup": clean(group.get_text()) if group else None,
        "finish": finish,
        "specs": specs,
        "keyFacts": facts_from_specs(specs),
        "finishes": swatches,
        "certifications": certs,
        "downloads": downloads,
        "images": [{"role": "main", "url": u} for u in (ld.get("image") or [])],
        "variants": [parse_card(c) for c in soup.select(CARD)],
    }


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def parse_series(html, url):
    soup = BeautifulSoup(html, "html.parser")
    main = soup.find("main") or soup
    links = sorted({BASE + a["href"] if a["href"].startswith("/") else a["href"]
                    for a in main.select("a[href*='/product/']")})
    for card in main.select(CARD):
        card.decompose()
    current = slug_of(url.rsplit("/", 1)[0])
    others = {slug_of(a["href"]) for a in main.select("a[href*='/serie/']")} - {current}
    blocks, images, docs, seen = [], [], [], set()
    for el in main.find_all(["h1", "h2", "h3", "div", "img", "a"]):
        if el.name == "div" and not {"html-typography", "text-display-6"} & set(el.get("class") or []):
            continue
        if el.name in ("h1", "h2", "h3") and slugify(clean(el.get_text())) in others:
            break  # the carousel of other series starts here
        if el.name == "img":
            src = el.get("src", "")
            full = full_image(src)
            if "fantiniProduzione" not in src or "FINITURA_" in src or "COPERTINA" in src or full in seen:
                continue
            seen.add(full)
            images.append({"role": "series", "url": full, "caption": clean(el.get("alt")) or None})
        elif el.name == "a":
            href = el.get("href", "")
            if href.endswith(".pdf") and "Fratelli_Fantini" not in href:
                label = re.split(r"\s+Design:", clean(el.get_text()).replace(" Download icon", ""))[0].strip()
                label = label.removeprefix(SERIES + " ").strip()
                docs.append({"label": label or el.get("title"), "url": href})
        elif clean(el.get_text()):
            blocks.append({"type": el.name if el.name != "div" else "p", "text": clean(el.get_text())})
    return {
        "url": url,
        "title": next((b["text"] for b in blocks if b["type"] == "h1"), None),
        "text": blocks,
        "images": images,
        "documents": list({d["url"]: d for d in docs}.values()),
        "productLinks": links,
    }


# ---------- fetching ------------------------------------------------------------------------------------------------


async def fetch(crawler, config, url, refresh):
    cache = RAW / f"{slug_of(url)}.html"
    if cache.exists() and not refresh:
        return 200, cache.read_text(encoding="utf-8")
    for attempt in range(3):
        result = await crawler.arun(url, config=config)
        if result.success and result.status_code == 200 and result.html:
            cache.write_text(result.html, encoding="utf-8")
            return 200, result.html
        await asyncio.sleep(PAUSE_SECONDS * (attempt + 1))
    return result.status_code, None


async def crawl_batch(crawler, config, urls, refresh):
    pages = {}
    for start in range(0, len(urls), BATCH):
        chunk = urls[start : start + BATCH]
        results = await asyncio.gather(*(fetch(crawler, config, u, refresh) for u in chunk))
        pages.update(dict(zip(chunk, results)))
        await asyncio.sleep(PAUSE_SECONDS)
    return pages


def series_base(seed_url):
    return re.sub(r"/(products|concept|gallery|downloads)/?$", "", seed_url.strip().rstrip("/"))


async def run_crawl(refresh, limit):
    from crawl4ai import AsyncWebCrawler, BrowserConfig, CacheMode, CrawlerRunConfig

    seed = (HERE / "NOSTROMO.txt").read_text(encoding="utf-8").split()[0]
    base = series_base(seed)
    config = CrawlerRunConfig(cache_mode=CacheMode.BYPASS, wait_until="networkidle", delay_before_return_html=2)
    series, products, failed = {}, {}, []
    async with AsyncWebCrawler(config=BrowserConfig(headless=True)) as crawler:
        tabs = await crawl_batch(crawler, config, [f"{base}/{t}" for t in ("products", *SERIES_PAGES)], refresh)
        for url, (status, html) in tabs.items():
            name = slug_of(url)
            if html:
                series[name] = parse_series(html, url)
            else:
                failed.append({"url": url, "status": status})
        queue = list(series.get("concept", {}).get("productLinks", []))
        while queue and (limit is None or len(products) < limit):
            skip = set(products) | {f["url"] for f in failed}
            batch = list(dict.fromkeys(u for u in queue if u not in skip))
            batch = batch[: limit - len(products)] if limit else batch
            if not batch:
                break
            pages = await crawl_batch(crawler, config, batch, refresh)
            queue = []
            for url, (status, html) in pages.items():
                if not html:
                    failed.append({"url": url, "status": status})
                    continue
                record = parse_product(html, url)
                products[url] = record
                queue += [v["url"] for v in record["variants"]
                          if v["url"] and v["meta"].get("Series", "").lower() == SERIES.lower()]
    return seed, series, products, failed


# ---------- output --------------------------------------------------------------------------------------------------


def titles_by_url(products):
    titles = {}
    for record in products.values():
        for card in record["variants"]:
            if card["url"] and card["title"]:
                titles.setdefault(card["url"], {"title": card["title"], "listing": card["listing"],
                                                "finishesAvailable": card["finishesAvailable"]})
    return titles


def finish_record(record):
    out = {key: record[key] for key in ("art", "url", "series", "design", "collection", "productGroup", "finish",
                                         "specs", "keyFacts", "finishes", "certifications", "downloads", "images")}
    return out


def write_outputs(seed, series, products, failed):
    PRODUCTS.mkdir(parents=True, exist_ok=True)
    titles = titles_by_url(products)
    kept, excluded = [], []
    for url, record in products.items():
        if (record["series"] or "").lower() != SERIES.lower():
            excluded.append({"url": url, "art": record["art"], "series": record["series"]})
            continue
        info = titles.get(url, {})
        unknown = [f"{label} is not printed on the supplier's pages" for label, value in
                   (("Product title", info.get("title")), ("Product group", record["productGroup"])) if not value]
        unknown.append("Dimensions, weight and technical data are in the supplier's product-details and drawing PDFs, "
                       "which have not been read")
        out = {**finish_record(record), "title": info.get("title"), "listing": info.get("listing"),
               "finishesAvailable": info.get("finishesAvailable"), "unknown": unknown,
               "retrieved": date.today().isoformat()}
        (PRODUCTS / f"{record['art'].lower()}.json").write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding="utf-8")
        kept.append(record["art"])
    summary = {"seedUrl": seed, "retrieved": date.today().isoformat(), "series": series, "productCount": len(kept),
               "products": sorted(kept), "excluded": excluded, "failed": failed,
               "unknown": ["The series' /products tab returns HTTP 500 on the supplier's server; products are found through the "
                           "concept page and each page's 'Product variants' list, so a Nostromo article that neither lists is missing."]}
    (DATA / "series.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    return summary


# ---------- downloads -----------------------------------------------------------------------------------------------


def download(url, dest):
    if dest.exists() and dest.stat().st_size > 0:
        return {"status": "present"}
    dest.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            dest.write_bytes(response.read())
        return {"status": "downloaded"}
    except Exception as error:  # report each failure in the manifest; one bad file must not stop the run
        return {"status": "failed", "error": str(error)}


def describe(path, url, outcome):
    entry = {"path": path.relative_to(HERE).as_posix(), "url": url, **outcome}
    if path.exists():
        data = path.read_bytes()
        entry.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
        if path.suffix.lower() in (".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif"):
            try:
                from PIL import Image

                with Image.open(path) as image:
                    entry.update(width=image.width, height=image.height)
            except Exception:
                entry["unreadable"] = True
    return entry


def collect_images(series, products):
    jobs = {}
    for name, page in series.items():
        for i, img in enumerate(page["images"]):
            jobs[IMAGES / "series" / f"{name}-{i:02d}-{Path(img['url']).name}"] = img["url"]
    for record in products.values():
        if (record["series"] or "").lower() != SERIES.lower():
            continue
        art = record["art"].lower()
        for i, img in enumerate(record["images"]):
            jobs[IMAGES / "products" / f"{art}-{img['role']}{i or ''}{Path(img['url']).suffix}"] = img["url"]
        for sw in record["finishes"]:
            jobs[IMAGES / "finishes" / Path(sw["swatch"]).name] = full_image(sw["swatch"])
        for url in record["certifications"]:
            jobs[IMAGES / "certifications" / Path(url).name] = full_image(url)
    return jobs


def collect_documents(series, products, mode):
    jobs = {}
    for page in series.values():
        for doc in page["documents"]:
            jobs[DOCUMENTS / "series" / Path(doc["url"]).name] = doc["url"]
    if mode in ("pdf", "all"):
        for record in products.values():
            if (record["series"] or "").lower() != SERIES.lower():
                continue
            for doc in record["downloads"]:
                if mode == "pdf" and not doc["url"].lower().endswith(".pdf"):
                    continue
                jobs[DOCUMENTS / "products" / record["art"].lower() / Path(doc["url"]).name] = doc["url"]
    return jobs


def run_downloads(jobs, manifest_name):
    entries = []
    for path, url in sorted(jobs.items()):
        entries.append(describe(path, url, download(url, path)))
        time.sleep(0.2)
    manifest = DATA / manifest_name
    existing = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else []
    merged = {e["path"]: e for e in existing} | {e["path"]: e for e in entries}
    manifest.write_text(json.dumps(sorted(merged.values(), key=lambda e: e["path"]), indent=2, ensure_ascii=False), encoding="utf-8")
    failed = [e for e in entries if e["status"] == "failed"]
    print(f"{manifest_name}: {len(entries)} files, {len(failed)} failed")
    return entries


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--refresh", action="store_true", help="fetch pages again instead of using raw/pages")
    parser.add_argument("--limit", type=int, help="stop after this many product pages (for a quick check)")
    parser.add_argument("--images", action="store_true", help="download photographs, swatches and certification marks")
    parser.add_argument("--documents", choices=("none", "series", "pdf", "all"), default="none")
    args = parser.parse_args()
    RAW.mkdir(parents=True, exist_ok=True)
    seed, series, products, failed = asyncio.run(run_crawl(args.refresh, args.limit))
    summary = write_outputs(seed, series, products, failed)
    print(f"{summary['productCount']} Nostromo products, {len(summary['excluded'])} excluded, {len(failed)} failed pages")
    if args.images:
        run_downloads(collect_images(series, products), "images-manifest.json")
    if args.documents != "none":
        run_downloads(collect_documents(series, products, args.documents), "documents-manifest.json")


if __name__ == "__main__":
    sys.exit(main())
