#!/usr/bin/env python3
"""Tests for fetch.py that need no network: urllib's HTTP and HTTPS handlers are replaced by a table of answers, and
every file is written under a temporary folder.

Run from the repository's root:  npm run test:fetch  (or  python scraping/_fetch/test_fetch.py), whenever fetch.py
changes. It is a command of its own and no step of npm run check, so that Python is no requirement of the gate (the
owner's answer of 2026-11-23: "A separate command, run when the downloader changes").
"""
import contextlib
import hashlib
import http.client
import importlib.util
import io
import json
import os
import tempfile
import time
import unittest
import urllib.error
import urllib.request
import urllib.response
from unittest import mock

SPEC = importlib.util.spec_from_file_location("fetch", os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch.py"))
fetch = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(fetch)

MAKER = "https://maker.test"
CDN = "https://cdn.maker.test"
OTHER = "http://other.test"
# A .png, since the maker's answer is a PNG: a file is saved only as the format its target's extension names.
TARGET = "scraping/TEST/images/photo.png"
PNG = b"\x89PNG\r\n\x1a\n" + bytes(24)
JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01" + bytes(16)
WEBP = b"RIFF" + (24).to_bytes(4, "little") + b"WEBPVP8 " + bytes(16)
PDF = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n1 0 obj\n<<>>\nendobj\n%%EOF\n"
SVG = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10H0z"/></svg>'
SVG_WITH_SCRIPT = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
# As a drawing program exports one: a byte order mark, CRLF lines, the XML declaration, a comment and a doctype with an
# internal subset, then the root element.
SVG_EXPORTED = (
    '\ufeff<?xml version="1.0" encoding="utf-8"?>\r\n'
    "<!-- Generator: Adobe Illustrator 27.8.0, SVG Export Plug-In . SVG Version: 6.00 Build 0)  -->\r\n"
    '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd" [\r\n'
    '\t<!ENTITY ns_svg "http://www.w3.org/2000/svg">\r\n]>\r\n'
    '<svg version="1.1" xmlns="&ns_svg;" viewBox="0 0 10 10">\r\n</svg>\r\n'
).encode("utf-8")
PAGE = b"<!DOCTYPE html>\n<html><body><h1>Not found</h1></body></html>\n"
OPEN = (200, {"Content-Type": "text/plain"}, b"User-agent: *\nAllow: /\n")
CLOSED = (200, {"Content-Type": "text/plain"}, b"User-agent: *\nDisallow: /\n")
CLOSED_PRIVATE = (200, {"Content-Type": "text/plain"}, b"User-agent: *\nDisallow: /private/\n")


def moved(location, code=302):
    return code, {"Location": location}, b""


def image(body=PNG, kind="image/png"):
    return 200, {"Content-Type": kind}, body


def line(**fields):
    """A manifest line for the maker's /photo.jpg, saved at TARGET, with the fields given changed or added."""
    return {"url": MAKER + "/photo.jpg", "to": TARGET, "page": MAKER + "/", "what": "a test file", **fields}


class Web(urllib.request.BaseHandler):
    """Stands in for urllib's HTTP and HTTPS handlers. Each address answers from the table `answers`, any other with
    404, and every address asked for is kept in `asked`, in order."""

    answers = {}
    asked = []

    def http_open(self, request):
        url = request.full_url
        Web.asked.append(url)
        answer = Web.answers.get(url, (404, {}, b""))
        if isinstance(answer, Exception):  # no answer at all: a network error, a timeout
            raise answer
        code, headers, body = answer
        head = "".join(f"{name}: {value}\r\n" for name, value in headers.items()) + "\r\n"
        answer = urllib.response.addinfourl(io.BytesIO(body), http.client.parse_headers(io.BytesIO(head.encode())), url, code)
        answer.msg = http.client.responses.get(code, "")
        return answer

    https_open = http_open


class Downloader(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = folder.name
        for patch in (
            mock.patch.object(urllib.request, "HTTPHandler", Web),
            mock.patch.object(urllib.request, "HTTPSHandler", Web),
            mock.patch.object(urllib.request, "getproxies", lambda: {}),
            mock.patch.object(fetch, "ROOT", self.root),
            mock.patch.object(fetch, "HERE", os.path.join(self.root, "scraping", "_fetch")),
            mock.patch.object(fetch, "DELAY", 0),
            mock.patch.dict(fetch._robots, clear=True),
            mock.patch.dict(fetch._last, clear=True),
        ):
            patch.start()
            self.addCleanup(patch.stop)
        urllib.request.install_opener(None)  # urlopen builds its opener again, from the stand-in handlers
        self.addCleanup(urllib.request.install_opener, None)
        Web.answers, Web.asked = {}, []

    def serve(self, answers):
        Web.answers = answers

    def path(self, to=TARGET):
        return os.path.join(self.root, *to.split("/"))

    def status(self, **fields):
        """The status fetch() gives the maker's /photo.jpg line with these fields."""
        return fetch.fetch(line(**fields))[0]

    def run_manifest(self, *lines):
        """main() on one manifest of these lines; the lines it adds to results.jsonl."""
        folder = os.path.join(self.root, "scraping", "_fetch")
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, "manifest-test.jsonl"), "w", encoding="utf-8") as manifest:
            manifest.writelines(json.dumps(each) + "\n" for each in lines)
        with contextlib.redirect_stdout(io.StringIO()):
            fetch.main()
        with open(os.path.join(folder, "results.jsonl"), encoding="utf-8") as results:
            return [json.loads(each) for each in results]


class RedirectsOffTheSite(Downloader):
    """CD-11: a redirect to another host, or to plain http, is followed only where the line names that origin in
    `redirect_to` and that origin's robots.txt allows the new address."""

    def test_the_audits_case_is_refused_and_nothing_is_written(self):
        # The maker's address sends the downloader to a plain-http site whose robots.txt closes everything and which
        # serves an SVG with a script (docs/history/round-17/w7-code.md, CD-11).
        self.serve({
            MAKER + "/robots.txt": OPEN,
            MAKER + "/photo.jpg": moved(OTHER + "/private/evil.svg"),
            OTHER + "/robots.txt": CLOSED,
            OTHER + "/private/evil.svg": image(SVG_WITH_SCRIPT, "image/svg+xml"),
        })
        self.assertEqual(self.status(), "refused")
        self.assertFalse(os.path.exists(self.path()))
        self.assertNotIn(OTHER + "/private/evil.svg", Web.asked)

    def test_another_https_host_the_line_does_not_name_is_refused(self):
        self.serve({MAKER + "/photo.jpg": moved(CDN + "/photo.png"), CDN + "/photo.png": image()})
        self.assertEqual(self.status(), "refused")
        self.assertFalse(os.path.exists(self.path()))
        self.assertNotIn(CDN + "/photo.png", Web.asked)

    def test_plain_http_on_the_same_host_is_refused(self):
        self.serve({MAKER + "/photo.jpg": moved("http://maker.test/photo.jpg"), "http://maker.test/photo.jpg": image()})
        self.assertEqual(self.status(), "refused")
        self.assertNotIn("http://maker.test/photo.jpg", Web.asked)

    def test_a_named_origin_whose_robots_txt_allows_is_followed_and_the_log_names_the_final_address(self):
        self.serve({MAKER + "/photo.jpg": moved(CDN + "/files/photo.png"), CDN + "/robots.txt": OPEN,
                    CDN + "/files/photo.png": image()})
        [result] = self.run_manifest(line(redirect_to=[CDN]))
        self.assertEqual(result["status"], "saved")
        self.assertEqual(result["url"], MAKER + "/photo.jpg")
        self.assertEqual(result["final"], CDN + "/files/photo.png")
        with open(self.path(), "rb") as saved:
            self.assertEqual(saved.read(), PNG)

    def test_a_named_origin_whose_robots_txt_disallows_the_address_is_refused(self):
        self.serve({MAKER + "/photo.jpg": moved(CDN + "/private/photo.png"), CDN + "/robots.txt": CLOSED_PRIVATE,
                    CDN + "/private/photo.png": image()})
        self.assertEqual(self.status(redirect_to=[CDN]), "refused")
        self.assertIn(CDN + "/robots.txt", Web.asked)
        self.assertNotIn(CDN + "/private/photo.png", Web.asked)

    def test_plain_http_is_followed_only_where_the_line_names_it_and_its_robots_txt_allows(self):
        self.serve({MAKER + "/photo.jpg": moved(OTHER + "/photo.png"), OTHER + "/robots.txt": OPEN, OTHER + "/photo.png": image()})
        self.assertEqual(self.status(redirect_to=OTHER), "saved")

    def test_every_step_of_a_chain_is_checked(self):
        self.serve({MAKER + "/photo.jpg": moved(CDN + "/photo.png"), CDN + "/photo.png": moved("https://elsewhere.test/photo.png"),
                    "https://elsewhere.test/photo.png": image()})
        self.assertEqual(self.status(redirect_to=[CDN]), "refused")
        self.assertNotIn("https://elsewhere.test/photo.png", Web.asked)

    def test_redirect_to_names_origins_only_and_anything_else_fails_the_line_before_a_request(self):
        for wrong in ("cdn.maker.test", CDN + "/files/", "ftp://cdn.maker.test", CDN + "?a=1", [CDN, 3], {"host": CDN}):
            with self.subTest(redirect_to=wrong):
                Web.asked.clear()
                with self.assertRaises(ValueError):
                    fetch.fetch(line(redirect_to=wrong))
                self.assertEqual(Web.asked, [])


class RedirectsOnTheSite(Downloader):
    def test_a_redirect_on_the_lines_own_origin_is_followed_and_the_log_names_the_final_address(self):
        self.serve({MAKER + "/photo.jpg": moved(MAKER + "/files/photo.png", 301), MAKER + "/files/photo.png": image()})
        [result] = self.run_manifest(line())
        self.assertEqual(result["status"], "saved")
        self.assertEqual(result["final"], MAKER + "/files/photo.png")

    def test_a_redirect_to_an_address_the_sites_robots_txt_disallows_is_refused(self):
        self.serve({MAKER + "/robots.txt": CLOSED_PRIVATE, MAKER + "/photo.jpg": moved(MAKER + "/private/photo.png"),
                    MAKER + "/private/photo.png": image()})
        self.assertEqual(self.status(), "refused")
        self.assertNotIn(MAKER + "/private/photo.png", Web.asked)

    def test_the_log_names_the_listed_address_as_final_when_there_is_no_redirect(self):
        self.serve({MAKER + "/photo.jpg": image()})
        [result] = self.run_manifest(line())
        self.assertEqual(result["final"], MAKER + "/photo.jpg")


class RobotsUnreadAndPassthroughs(Downloader):
    """The second code review of the Fima import (L7): robots.txt is honoured, so a site whose robots.txt cannot be read
    at all is asked for nothing, and a redirect into an address that passes another one through is refused, even on the
    line's own origin. A 404 or 410 still means no rules."""

    def test_a_network_error_on_robots_txt_holds_the_line_and_asks_for_nothing_else(self):
        self.serve({MAKER + "/robots.txt": urllib.error.URLError("connection reset"), MAKER + "/photo.jpg": image()})
        [result] = self.run_manifest(line())
        self.assertEqual(result["status"], "held")
        self.assertIn("robots.txt could not be read (URLError", result["detail"])
        self.assertNotIn(MAKER + "/photo.jpg", Web.asked)
        self.assertFalse(os.path.exists(self.path()))

    def test_a_redirect_to_a_site_whose_robots_txt_is_unread_is_refused(self):
        self.serve({CDN + "/robots.txt": TimeoutError("timed out"), MAKER + "/photo.jpg": moved(CDN + "/photo.png"), CDN + "/photo.png": image()})
        status, detail = fetch.fetch(line(redirect_to=CDN))[:2]
        self.assertEqual(status, "refused")
        self.assertIn("robots.txt is unread", detail)
        self.assertNotIn(CDN + "/photo.png", Web.asked)

    def test_a_robots_txt_that_answers_404_or_410_is_no_rules(self):
        for code in (404, 410):
            with self.subTest(code=code):
                fetch._robots.clear()
                if os.path.exists(self.path()):
                    os.remove(self.path())
                self.serve({MAKER + "/robots.txt": (code, {}, b""), MAKER + "/photo.jpg": image()})
                self.assertEqual(self.status(), "saved")

    def test_a_redirect_on_the_same_origin_into_a_passthrough_is_refused_and_not_asked_for(self):
        through = MAKER + "/scrapedcontent.php?url=https://dam.other.test/filestore/1.jpg"
        self.serve({MAKER + "/photo.jpg": moved(through), through: image()})
        status, detail = fetch.fetch(line())[:2]
        self.assertEqual(status, "refused")
        self.assertIn("passes another one through", detail)
        self.assertNotIn(through, Web.asked)

    def test_a_doubly_encoded_passthrough_is_refused_and_not_asked_for(self):
        through = MAKER + "/scrapedcontent.php?url=https%253A%252F%252Fdam.other.test%252F1.jpg"
        self.serve({MAKER + "/photo.jpg": moved(through), through: image()})
        status, detail = fetch.fetch(line())[:2]
        self.assertEqual(status, "refused")
        self.assertIn("passes another one through", detail)
        self.assertNotIn(through, Web.asked)

    def test_a_passthrough_that_takes_the_whole_query_is_refused_and_not_asked_for(self):
        for through in (MAKER + "/proxy.php?https://dam.other.test/1.jpg", MAKER + "/proxy.php?https:/dam.other.test/1.jpg&w=1",
                        MAKER + "/proxy.php?\\\\dam.other.test\\1.jpg"):
            with self.subTest(through=through):
                Web.asked = []
                self.serve({MAKER + "/photo.jpg": moved(through), through: image()})
                self.assertEqual(fetch.fetch(line())[0], "refused")
                self.assertNotIn(through, Web.asked)

    def test_a_query_still_encoded_after_three_rounds_is_taken_for_a_passthrough(self):
        self.assertTrue(fetch.passes_through(MAKER + "/s.php?u=https%2525253A%2525252F%2525252Fdam.other.test"))
        self.assertTrue(fetch.passes_through(MAKER + "/s.php?u=%25252525"))

    def test_a_plus_sign_before_the_address_hides_no_passthrough(self):
        # A form-encoded query writes a space as «+»: «?url=+https://…» serves that address all the same.
        self.assertTrue(fetch.passes_through(MAKER + "/scrapedcontent.php?url=+https://dam.other.test/1.jpg"))
        self.assertTrue(fetch.passes_through(MAKER + "/scrapedcontent.php?url=%2B+%20//dam.other.test/1.jpg"))
        self.assertTrue(fetch.passes_through(MAKER + "/proxy.php?+https://dam.other.test/1.jpg"))
        self.assertFalse(fetch.passes_through(MAKER + "/photo.png?size=1+2&name=a+b"))

    def test_a_query_without_an_address_is_no_passthrough(self):
        self.assertFalse(fetch.passes_through(MAKER + "/photo.png?width=800&v=2"))
        self.assertTrue(fetch.passes_through(MAKER + "/s.php?url=%2F%2Fdam.other.test%2F1.jpg"))


class UnchangedBehaviour(Downloader):
    """What fetch.py did before CD-11, and still does."""

    def test_an_answer_is_saved_with_its_size_type_and_checksum(self):
        self.serve({MAKER + "/photo.jpg": image()})
        status, detail = fetch.fetch(line())[:2]
        self.assertEqual((status, detail), ("saved", f"{len(PNG)} bytes, image/png, sha256 {hashlib.sha256(PNG).hexdigest()}"))
        with open(self.path(), "rb") as saved:
            self.assertEqual(saved.read(), PNG)

    def test_only_an_https_address_is_asked_for(self):
        self.assertEqual(fetch.fetch(line(url="http://maker.test/photo.jpg"))[:2], ("refused", "not an https address"))
        self.assertEqual(Web.asked, [])

    def test_a_file_already_there_is_kept_and_not_asked_for(self):
        os.makedirs(os.path.dirname(self.path()))
        with open(self.path(), "wb") as old:
            old.write(b"old")
        self.assertEqual(self.status(), "kept")
        self.assertEqual(Web.asked, [])

    def test_a_robots_txt_that_answers_403_closes_the_site(self):
        self.serve({MAKER + "/robots.txt": (403, {}, b""), MAKER + "/photo.jpg": image()})
        self.assertEqual(self.status(), "refused")
        self.assertNotIn(MAKER + "/photo.jpg", Web.asked)

    def test_a_page_is_not_saved(self):
        self.serve({MAKER + "/photo.jpg": (200, {"Content-Type": "text/html"}, b"<html></html>")})
        self.assertEqual(fetch.fetch(line())[:2], ("refused", "content type text/html"))
        self.assertFalse(os.path.exists(self.path()))

    def test_a_file_larger_than_the_limit_is_not_saved(self):
        self.serve({MAKER + "/photo.jpg": image()})
        with mock.patch.object(fetch, "MAX_BYTES", 8):
            self.assertEqual(fetch.fetch(line())[:2], ("refused", "larger than 40 MB"))
        self.assertFalse(os.path.exists(self.path()))

    def test_a_target_outside_scraping_fails_the_line(self):
        with self.assertRaises(ValueError):
            fetch.fetch(line(to="public/brands/maker.png"))

    def test_one_bad_line_does_not_stop_the_run(self):
        self.serve({MAKER + "/photo.jpg": image()})
        results = self.run_manifest(line(to="../outside.png"), line())
        self.assertEqual([result["status"] for result in results], ["failed", "saved"])

    def test_requests_to_one_host_wait_between_them(self):
        self.serve({MAKER + "/photo.jpg": image()})
        fetch._last["maker.test"] = time.time()
        with mock.patch.object(fetch, "DELAY", 5), mock.patch.object(fetch.time, "sleep") as sleep:
            fetch.fetch(line())
        self.assertEqual(sleep.call_count, 1)
        self.assertGreater(sleep.call_args[0][0], 4)


class FirstBytes(Downloader):
    """The owner's answer of 2026-11-23, "Yes: refuse a file whose first bytes are another format": a file is saved only
    where its first bytes are the format its target's extension names (PNG, JPEG, WebP, SVG or PDF). New downloads only:
    a file already there is kept before any request, as before."""

    NONE = "none of PNG, JPEG, WebP, SVG and PDF"

    def answer(self, to, body, kind):
        """What fetch() gives a line saved at `to` whose address answers `body` as `kind`."""
        self.serve({MAKER + "/photo.jpg": image(body, kind)})
        return fetch.fetch(line(to=to))

    def test_each_format_is_saved_under_an_extension_that_names_it(self):
        for name, body, kind in (
            ("a.png", PNG, "image/png"),
            ("a.jpg", JPEG, "image/jpeg"),
            ("b.jpeg", JPEG, "image/jpeg"),
            ("c.JPG", JPEG, "image/jpeg"),
            ("a.webp", WEBP, "image/webp"),
            ("a.svg", SVG, "image/svg+xml"),
            ("exported.svg", SVG_EXPORTED, "image/svg+xml"),
            ("a.pdf", PDF, "application/pdf"),
        ):
            with self.subTest(name=name):
                to = "scraping/TEST/images/" + name
                self.assertEqual(self.answer(to, body, kind)[0], "saved")
                with open(self.path(to), "rb") as saved:
                    self.assertEqual(saved.read(), body)

    def test_a_file_whose_first_bytes_are_another_format_is_refused_and_nothing_is_written(self):
        # The first is the audit's file on the maker's own address: an SVG with a script, sent as a JPEG for a .jpg.
        for name, body, kind, found, named in (
            ("svg.jpg", SVG_WITH_SCRIPT, "image/jpeg", "SVG", "JPEG"),
            ("png.jpg", PNG, "image/jpeg", "PNG", "JPEG"),
            ("jpeg.png", JPEG, "image/png", "JPEG", "PNG"),
            ("webp.png", WEBP, "image/png", "WebP", "PNG"),
            ("png.webp", PNG, "image/webp", "PNG", "WebP"),
            ("png.svg", PNG, "image/svg+xml", "PNG", "SVG"),
            ("jpeg.pdf", JPEG, "application/pdf", "JPEG", "PDF"),
            ("pdf.jpg", PDF, "image/jpeg", "PDF", "JPEG"),
        ):
            with self.subTest(name=name):
                to = "scraping/TEST/images/" + name
                extension = os.path.splitext(name)[1]
                refusal = f"its first bytes are {found}, not the {named} its extension ({extension}) names"
                self.assertEqual(self.answer(to, body, kind), ("refused", refusal, MAKER + "/photo.jpg"))
                self.assertFalse(os.path.exists(self.path(to)))

    def test_bytes_of_none_of_the_formats_are_refused(self):
        # A host's page sent with an image's type, an empty answer, text that holds an svg element but does not open with
        # one, an XML file of another kind, an element whose name only begins with svg, and a page named .svg.
        for name, body, named in (
            ("page.jpg", PAGE, "JPEG"),
            ("empty.png", b"", "PNG"),
            ("text.svg", b"not a drawing <svg></svg>", "SVG"),
            ("xhtml.svg", b'<?xml version="1.0"?>\n<html xmlns="http://www.w3.org/1999/xhtml"/>', "SVG"),
            ("svgz.svg", b"<svgz/>", "SVG"),
            ("page.svg", PAGE, "SVG"),
        ):
            with self.subTest(name=name):
                to = "scraping/TEST/images/" + name
                extension = os.path.splitext(name)[1]
                refusal = f"its first bytes are {self.NONE}, not the {named} its extension ({extension}) names"
                self.assertEqual(self.answer(to, body, "image/svg+xml")[:2], ("refused", refusal))
                self.assertFalse(os.path.exists(self.path(to)))

    def test_an_opening_that_runs_on_without_an_svg_element_is_refused(self):
        # White space, a comment never closed, or a doctype that never ends, the length of a large page: refused, like
        # any other text.
        for name, body in (
            ("spaces.svg", b" " * 50_000 + b"x"),
            ("comment.svg", b"<!--" + b"-" * 50_000),
            ("doctype.svg", b"<!DOCTYPE svg [" + b"]" * 50_000),
        ):
            with self.subTest(name=name):
                self.assertEqual(self.answer("scraping/TEST/images/" + name, body, "image/svg+xml")[0], "refused")

    def test_the_refusal_is_written_to_the_results_like_any_other(self):
        self.serve({MAKER + "/photo.jpg": image(SVG_WITH_SCRIPT, "image/png")})
        [result] = self.run_manifest(line())
        self.assertEqual((result["status"], result["final"]), ("refused", MAKER + "/photo.jpg"))
        self.assertEqual(result["detail"], "its first bytes are SVG, not the PNG its extension (.png) names")
        self.assertFalse(os.path.exists(self.path()))

    def test_a_target_whose_extension_names_none_of_the_formats_is_refused_before_any_request(self):
        for name in ("a.gif", "a.avif", "a.html", "noextension"):
            with self.subTest(name=name):
                Web.asked.clear()
                checked = "PNG, JPEG, WebP, SVG, PDF"
                refusal = f"the target's extension names none of the formats the downloader checks ({checked}): {name}"
                self.assertEqual(fetch.fetch(line(to="scraping/TEST/images/" + name)), ("refused", refusal, None))
                self.assertEqual(Web.asked, [])

    def test_a_file_already_there_is_kept_whatever_its_first_bytes(self):
        for name in ("old.jpg", "old.gif"):
            with self.subTest(name=name):
                to = "scraping/TEST/images/" + name
                os.makedirs(os.path.dirname(self.path(to)), exist_ok=True)
                with open(self.path(to), "wb") as old:
                    old.write(PAGE)
                Web.asked.clear()
                self.assertEqual(fetch.fetch(line(to=to))[0], "kept")
                self.assertEqual(Web.asked, [])
                with open(self.path(to), "rb") as kept:
                    self.assertEqual(kept.read(), PAGE)


if __name__ == "__main__":
    unittest.main()
