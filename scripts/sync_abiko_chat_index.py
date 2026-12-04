#!/usr/bin/env python3
"""Build the Abiko City link index without mirroring page contents."""

import argparse
import json
import re
import time
from collections import deque
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


HOST = 'www.city.abiko.chiba.jp'
ORIGIN = f'https://{HOST}'
SEEDS = ('/site_map.html', '/kurashi/faq/index.html', '/shisei/opendata/opendata.html')
SECTIONS = {'kurashi', 'anshin', 'kosodate', 'kenko', 'event', 'shisei'}
DESTINATION = Path(__file__).resolve().parents[1] / 'assets/data/abiko-chat-official-index.json'
HTML_PATH = re.compile(r'/[a-zA-Z0-9_/.-]+\.html')
IGNORED_TITLE = re.compile(r'^(?:ここ|こちら|詳細|一覧|戻る|次へ|前へ|ページの先頭へ)(?:を?ご?覧ください)?[。！ !]*$')


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


def city_path(url):
    parsed = urlsplit(url)
    path = unquote(parsed.path)
    if (parsed.scheme == 'https' and parsed.netloc == HOST and not parsed.query
            and HTML_PATH.fullmatch(path) and path.split('/')[1] in SECTIONS
            and all(part not in {'.', '..', ''} for part in path.split('/')[1:])):
        return path


class IndexLinks(HTMLParser):
    def __init__(self, url):
        super().__init__()
        self.url = url
        self.depth = 0
        self.anchor = None
        self.links = []

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == 'div' and (self.depth or data.get('id') == 'main_inner'):
            self.depth += 1
        if self.depth and tag == 'a' and data.get('href'):
            self.anchor = (city_path(urljoin(self.url, data['href'])), [])

    def handle_data(self, data):
        if self.anchor:
            self.anchor[1].append(data)

    def handle_endtag(self, tag):
        if tag == 'a' and self.anchor:
            path, parts = self.anchor
            title = ' '.join(''.join(parts).split())
            if path and 3 <= len(title) <= 135 and not IGNORED_TITLE.fullmatch(title):
                self.links.append((path, title))
            self.anchor = None
        if tag == 'div' and self.depth:
            self.depth -= 1


def can_scan(path):
    return path.endswith('/index.html') and path.count('/') <= 6


def crawl(limit):
    opener = build_opener(NoRedirect())
    pending = deque(SEEDS)
    visited = set()
    found = {}
    failed = 0
    while pending and len(visited) < limit:
        path = pending.popleft()
        if path in visited:
            continue
        visited.add(path)
        url = ORIGIN + path
        request = Request(url, headers={'Accept': 'text/html', 'User-Agent': 'AbikoDashboard/1.0 (public link index)'})
        try:
            with opener.open(request, timeout=8) as response:
                if response.headers.get_content_type() != 'text/html':
                    continue
                parser = IndexLinks(url)
                parser.feed(response.read(750_000).decode(response.headers.get_content_charset() or 'utf-8', 'replace'))
        except HTTPError as error:
            if error.code in (403, 429, 503):
                raise SystemExit(f'City site stopped the crawl (HTTP {error.code}). Keep the existing index.') from None
            failed += 1
            continue
        except (URLError, TimeoutError, UnicodeError, LookupError, ValueError):
            failed += 1
            continue
        else:
            for link, title in parser.links:
                if link not in found:
                    found[link] = (title, path)
                    if can_scan(link):
                        pending.append(link)
        finally:
            time.sleep(.24)

    coverage = {path.split('/')[1] for path in found}
    if coverage != SECTIONS or len(found) < 200 or failed > len(visited) // 8:
        raise SystemExit('City index is incomplete. Keep the existing index.')
    print(f'{len(found)} links from {len(visited) - failed} pages; {failed} failed')
    return found, len(visited) - failed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=DESTINATION)
    parser.add_argument('--limit', type=int, default=150)
    args = parser.parse_args()
    entries, scanned = crawl(args.limit)
    today = datetime.now(timezone(timedelta(hours=9))).date().isoformat()
    index = {
        'publisher': 'city',
        'checkedOn': today,
        'scannedPages': scanned,
        'pages': [[path, *entries[path]] for path in sorted(entries)],
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    write_index(args.output, index)


def write_index(path, index):
    manifest = {key: index[key] for key in ('publisher', 'checkedOn', 'scannedPages')}
    head = json.dumps(manifest, indent=2)[:-2]
    records = ',\n'.join('    ' + json.dumps(record, ensure_ascii=False) for record in index['pages'])
    path.write_text(f'{head},\n  "pages": [\n{records}\n  ]\n}}\n', encoding='utf-8')


if __name__ == '__main__':
    main()
