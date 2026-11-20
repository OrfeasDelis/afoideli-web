#!/usr/bin/env python3
"""Download the files the collectors listed, onto the owner's computer.

Run from the repository's root:  python scraping/_fetch/fetch.py

Reads every scraping/_fetch/manifest-*.jsonl (one JSON object per line: url, to, page, what) and saves each url at
`to`. Standard library only. It never overwrites a file, honours each site's robots.txt, waits between requests to
one site, accepts images, PDFs and SVGs only, and writes only under scraping/. What happened to each line is appended
to scraping/_fetch/results.jsonl.
"""
import glob
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.join(ROOT, "scraping", "_fetch")
AGENT = "AfoiDeliCatalogueCollector/1.0 (+https://www.afoideli.gr; catalogue of authorised brands)"
ALLOWED = ("image/", "application/pdf")
MAX_BYTES = 40 * 1024 * 1024
DELAY = 1.5
_robots, _last = {}, {}


def allowed_by_robots(url):
    parts = urllib.parse.urlsplit(url)
    origin = f"{parts.scheme}://{parts.netloc}"
    if origin not in _robots:
        parser = urllib.robotparser.RobotFileParser()
        try:
            request = urllib.request.Request(origin + "/robots.txt", headers={"User-Agent": AGENT})
            with urllib.request.urlopen(request, timeout=20) as answer:
                parser.parse(answer.read().decode("utf-8", "replace").splitlines())
        except urllib.error.HTTPError as error:
            parser.parse([] if error.code in (404, 410) else ["User-agent: *", "Disallow: /"])
        except Exception:
            parser.parse([])
        _robots[origin] = parser
    return _robots[origin].can_fetch(AGENT, url)


def target_of(entry):
    target = os.path.normpath(os.path.join(ROOT, entry["to"]))
    if not target.startswith(os.path.join(ROOT, "scraping") + os.sep):
        raise ValueError("the target is outside scraping/")
    return target


def fetch(entry):
    url = entry["url"]
    if urllib.parse.urlsplit(url).scheme != "https":
        return "refused", "not an https address"
    target = target_of(entry)
    if os.path.exists(target):
        return "kept", "the file is already there"
    if not allowed_by_robots(url):
        return "refused", "robots.txt disallows it"
    host = urllib.parse.urlsplit(url).netloc
    wait = DELAY - (time.time() - _last.get(host, 0))
    if wait > 0:
        time.sleep(wait)
    _last[host] = time.time()
    request = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept": "image/*,application/pdf"})
    with urllib.request.urlopen(request, timeout=60) as answer:
        kind = (answer.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if not kind.startswith(ALLOWED):
            return "refused", f"content type {kind or 'unknown'}"
        data = answer.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        return "refused", "larger than 40 MB"
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "wb") as handle:
        handle.write(data)
    return "saved", f"{len(data)} bytes, {kind}, sha256 {hashlib.sha256(data).hexdigest()}"


def main():
    manifests = sorted(glob.glob(os.path.join(HERE, "manifest-*.jsonl")))
    if not manifests:
        print("No manifest-*.jsonl in scraping/_fetch/: nothing to do.")
        return 0
    counts = {}
    with open(os.path.join(HERE, "results.jsonl"), "a", encoding="utf-8") as log:
        for manifest in manifests:
            with open(manifest, encoding="utf-8") as lines:
                for number, line in enumerate(lines, 1):
                    if not line.strip():
                        continue
                    try:
                        entry = json.loads(line)
                        status, detail = fetch(entry)
                    except Exception as error:  # one bad line never stops the run
                        entry = entry if isinstance(locals().get("entry"), dict) else {}
                        status, detail = "failed", f"{type(error).__name__}: {error}"
                    counts[status] = counts.get(status, 0) + 1
                    log.write(json.dumps({"manifest": os.path.basename(manifest), "line": number, "url": entry.get("url"),
                                          "to": entry.get("to"), "status": status, "detail": detail,
                                          "at": time.strftime("%Y-%m-%dT%H:%M:%S")}, ensure_ascii=False) + "\n")
                    print(f"{status:8} {entry.get('to', '?')}  {detail if status != 'saved' else ''}")
    print("\nDone:", ", ".join(f"{count} {status}" for status, count in sorted(counts.items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
