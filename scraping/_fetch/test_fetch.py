#!/usr/bin/env python3
"""Tests for fetch.py that need no network: urllib's HTTP and HTTPS handlers are replaced by a table of answers, and
every file is written under a temporary folder.

Run from the repository's root:  python scraping/_fetch/test_fetch.py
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
import urllib.request
import urllib.response
from unittest import mock

SPEC = importlib.util.spec_from_file_location("fetch", os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch.py"))
fetch = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(fetch)

MAKER = "https://maker.test"
CDN = "https://cdn.maker.test"
OTHER = "http://other.test"
TARGET = "scraping/TEST/images/photo.jpg"
PNG = b"\x89PNG\r\n\x1a\n" + bytes(24)
SVG_WITH_SCRIPT = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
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
        code, headers, body = Web.answers.get(url, (404, {}, b""))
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
        # serves an SVG with a script (docs/round-17/w7-code.md, CD-11).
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


if __name__ == "__main__":
    unittest.main()
