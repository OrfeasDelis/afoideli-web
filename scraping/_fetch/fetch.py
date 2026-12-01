#!/usr/bin/env python3
"""Download the files the collectors listed, onto the owner's computer.

Run from the repository's root:  python scraping/_fetch/fetch.py

Reads every scraping/_fetch/manifest-*.jsonl (one JSON object per line: url, to, page, what) and saves each url at
`to`. Standard library only. It never overwrites a file, honours each site's robots.txt (a line whose site's robots.txt
cannot be read at all is held, never fetched; a 404 or 410 means no rules), waits between requests to
one site, accepts images, PDFs and SVGs only, and writes only under scraping/. What happened to each line is appended
to scraping/_fetch/results.jsonl, with `final`, the address the file was read from.

A redirect is followed only on the line's own origin (https, the same host and port), or to an origin the line names
in an optional `redirect_to` field (one origin or a list, such as "https://cdn.example.com"), and in both cases only
where that origin's robots.txt allows the new address. Any other redirect refuses the line, and nothing is asked of
the new address (CD-11). A redirect to an address that passes another one through (a query value that is an absolute
address, as scrapedcontent.php?url=…) is refused even on the line's own origin. Tests, with no network: npm run
test:fetch (python3 scraping/_fetch/test_fetch.py), whenever this file changes; they are no step of npm run check.

A file is saved only where its first bytes are the format its target's extension names: PNG (.png), JPEG (.jpg,
.jpeg), WebP (.webp), SVG (.svg) or PDF (.pdf). An SVG, a page or anything else that comes for a .jpg is refused, as
is a target whose extension names none of them, before any request. This is for new downloads only: a file already
there is kept, as before, whatever it holds (the owner's answer of 2026-11-23: "Yes: refuse a file whose first bytes
are another format").
"""
import glob
import hashlib
import json
import os
import re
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

# The format each extension a target may end in names, the extension in lower case.
FORMATS = {".png": "PNG", ".jpg": "JPEG", ".jpeg": "JPEG", ".webp": "WebP", ".svg": "SVG", ".pdf": "PDF"}
CHECKED = "PNG, JPEG, WebP, SVG, PDF"
NONE_OF_THEM = "none of PNG, JPEG, WebP, SVG and PDF"
# How much of a file the SVG check reads: room for a byte order mark, an XML declaration, comments and a doctype.
SVG_HEAD = 64 * 1024
# An SVG document's opening: a byte order mark, then white space, processing instructions (the XML declaration among
# them), comments and a doctype naming svg, in any order, then the root element. Each part ends where it first can, so
# that a long text that is not an SVG is read once.
SVG_OPENING = re.compile(
    "\ufeff?(?:[ \t\r\n]"
    "|<\\?(?:[^?]|\\?(?!>))*\\?>"
    "|<!--(?:[^-]|-(?!->))*-->"
    "|<!DOCTYPE[ \t\r\n]+svg(?:[^\\[>]|\\[[^\\]]*\\])*>)*"
    "<svg[ \t\r\n/>]"
)


class RobotsUnread:
    """A robots.txt that could not be read (no answer came: a network error, a timeout): nothing of its site is asked for
    (RFC 9309 assumes full disallow), and the line says why."""

    def __init__(self, reason):
        self.reason = reason


def robots_of(url):
    """The parsed robots.txt of a url's origin, read once: a 404 or 410 is no rules, any other error answer disallows
    everything, and no answer at all is RobotsUnread."""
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
        except Exception as error:
            parser = RobotsUnread(f"{origin}/robots.txt could not be read ({type(error).__name__}: {error})")
        _robots[origin] = parser
    return _robots[origin]


def allowed_by_robots(url):
    robots = robots_of(url)
    return not isinstance(robots, RobotsUnread) and robots.can_fetch(AGENT, url)


def robots_unread(url):
    """Why a url's robots.txt is unread, or None where it was read."""
    robots = robots_of(url)
    return robots.reason if isinstance(robots, RobotsUnread) else None


# An address at the start of a text: a scheme and two slashes or backslashes, two alone (scheme-relative), or http(s)
# with one, as browsers read «https:/host».
# White space before the address, or the «+» a form-encoded query writes for a space, hides nothing.
ADDRESS_START = re.compile(r"^[\s+]*(?:[a-z][a-z0-9+.-]*:)?[\\/]{2}|^[\s+]*https?:[\\/]", re.I)


def passes_through(url):
    """Whether an address serves another one: its query, or a key or a value of it, is itself an address
    (scrapedcontent.php?url=https://…, proxy.php?https://…), read raw and unquoted up to three times; a query still
    percent-encoded after three rounds is taken for one, since it cannot be read."""
    query = urllib.parse.urlsplit(url).query
    if not query:
        return False
    readings = [query]
    for _ in range(3):
        readings.append(urllib.parse.unquote(readings[-1]))
    if re.search(r"%[0-9a-f]{2}", readings[-1], re.I):
        return True
    for text in dict.fromkeys(readings):
        parts = [text] + [side for pair in re.split(r"[&;]", text) for side in pair.split("=", 1)]
        if any(ADDRESS_START.match(part) for part in parts):
            return True
    return False


def target_of(entry):
    target = os.path.normpath(os.path.join(ROOT, entry["to"]))
    if not target.startswith(os.path.join(ROOT, "scraping") + os.sep):
        raise ValueError("the target is outside scraping/")
    return target


def format_of(data):
    """The format a file's first bytes are (PNG, JPEG, WebP, SVG or PDF), or None for anything else; the four binary
    formats by their signatures, as the site's own upload check reads them (lib/agent-api/media.ts)."""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "PNG"
    if data.startswith(b"\xff\xd8\xff"):
        return "JPEG"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "WebP"
    if data.startswith(b"%PDF-"):
        return "PDF"
    if SVG_OPENING.match(data[:SVG_HEAD].decode("utf-8", "replace")):
        return "SVG"
    return None


def first_bytes_refusal(target, data):
    """Why a downloaded file may not be saved at `target`, or None where its first bytes are the format the target's
    extension names."""
    extension = os.path.splitext(target)[1]
    named, found = FORMATS[extension.lower()], format_of(data)
    if found == named:
        return None
    return f"its first bytes are {found or NONE_OF_THEM}, not the {named} its extension ({extension}) names"


def origin_of(url):
    """An address's scheme, host and port, in lower case and with the scheme's default port, so that two spellings of
    one origin compare equal."""
    parts = urllib.parse.urlsplit(url)
    scheme = parts.scheme.lower()
    return scheme, (parts.hostname or "").lower(), parts.port or {"https": 443, "http": 80}.get(scheme)


def named_origins(entry):
    """The origins a line's `redirect_to` names: one origin or a list, each https or http, a host and no path. Anything
    else fails the line."""
    named = entry.get("redirect_to", [])
    named = [named] if isinstance(named, str) else named
    if not isinstance(named, list):
        raise ValueError("redirect_to must be an origin or a list of origins, such as https://cdn.example.com")
    origins = set()
    for origin in named:
        parts = urllib.parse.urlsplit(origin) if isinstance(origin, str) else None
        if (parts is None or parts.scheme not in ("https", "http") or not parts.hostname or "@" in parts.netloc
                or parts.path not in ("", "/") or parts.query or parts.fragment):
            raise ValueError(f"redirect_to {origin!r} is not an origin such as https://cdn.example.com")
        origins.add(origin_of(origin))
    return frozenset(origins)


def redirect_refusal(entry, address):
    """Why a line may not follow a redirect to `address`, or None where it may: the address must be on the line's own
    origin or on one its redirect_to names, and that origin's robots.txt must allow it."""
    origin = origin_of(address)
    if passes_through(address):
        return f"redirected to an address that passes another one through: {address}"
    if origin != origin_of(entry["url"]) and origin not in named_origins(entry):
        where = "another site" if origin[0] == "https" else f"an {origin[0]} address"
        return f"redirected to {where}, which the line does not name in redirect_to: {address}"
    unread = robots_unread(address)
    if unread:
        return f"redirected to an address whose site's robots.txt is unread: {unread}"
    if not allowed_by_robots(address):
        return f"redirected to an address robots.txt disallows: {address}"
    return None


class RedirectRefused(Exception):
    """A redirect the line does not allow (redirect_refusal); the new address is never asked for."""


class LineRedirects(urllib.request.HTTPRedirectHandler):
    """urllib's own redirects, each first checked against the line it belongs to."""

    def __init__(self, entry):
        super().__init__()
        self.entry = entry

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        refusal = redirect_refusal(self.entry, newurl)
        if refusal:
            fp.close()
            raise RedirectRefused(refusal)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(entry):
    """What happened to one line: its status, a detail, and the address the answer came from (None if none came)."""
    url = entry["url"]
    if urllib.parse.urlsplit(url).scheme != "https":
        return "refused", "not an https address", None
    named_origins(entry)
    target = target_of(entry)
    if os.path.exists(target):
        return "kept", "the file is already there", None
    if os.path.splitext(target)[1].lower() not in FORMATS:
        name = os.path.basename(target)
        return "refused", f"the target's extension names none of the formats the downloader checks ({CHECKED}): {name}", None
    unread = robots_unread(url)
    if unread:
        return "held", f"not fetched: {unread}; robots.txt is honoured, so the line waits for a run that reads it", None
    if not allowed_by_robots(url):
        return "refused", "robots.txt disallows it", None
    host = urllib.parse.urlsplit(url).netloc
    wait = DELAY - (time.time() - _last.get(host, 0))
    if wait > 0:
        time.sleep(wait)
    _last[host] = time.time()
    request = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept": "image/*,application/pdf"})
    try:
        with urllib.request.build_opener(LineRedirects(entry)).open(request, timeout=60) as answer:
            final = answer.geturl()
            kind = (answer.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            if not kind.startswith(ALLOWED):
                return "refused", f"content type {kind or 'unknown'}", final
            data = answer.read(MAX_BYTES + 1)
    except RedirectRefused as refusal:
        return "refused", str(refusal), None
    if len(data) > MAX_BYTES:
        return "refused", "larger than 40 MB", final
    refusal = first_bytes_refusal(target, data)
    if refusal:
        return "refused", refusal, final
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "wb") as handle:
        handle.write(data)
    return "saved", f"{len(data)} bytes, {kind}, sha256 {hashlib.sha256(data).hexdigest()}", final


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
                        status, detail, final = fetch(entry)
                    except Exception as error:  # one bad line never stops the run
                        entry = entry if isinstance(locals().get("entry"), dict) else {}
                        status, detail, final = "failed", f"{type(error).__name__}: {error}", None
                    counts[status] = counts.get(status, 0) + 1
                    log.write(json.dumps({"manifest": os.path.basename(manifest), "line": number, "url": entry.get("url"),
                                          "to": entry.get("to"), "status": status, "detail": detail, "final": final,
                                          "at": time.strftime("%Y-%m-%dT%H:%M:%S")}, ensure_ascii=False) + "\n")
                    print(f"{status:8} {entry.get('to', '?')}  {detail if status != 'saved' else ''}")
    print("\nDone:", ", ".join(f"{count} {status}" for status, count in sorted(counts.items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
