"""Check that catalog links lead to the expected resource or article."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import csv
from html.parser import HTMLParser
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.labels = []
        self.ignored = set()
        self.title = ""
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.ignored.add(tag)
        if tag == "title":
            self.in_title = True
        attributes = dict(attrs)
        if tag == "meta" and attributes.get("name") == "citation_title":
            self.labels.append(attributes.get("content") or "")

    def handle_endtag(self, tag):
        self.ignored.discard(tag)
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if not self.ignored:
            self.labels.append(data)
        if self.in_title:
            self.title += data


def check(url, expected):
    request = Request(url, headers={"User-Agent": "RiceResourceCatalog/1.0"})
    try:
        with urlopen(request, timeout=12) as response:
            final = response.geturl()
            body = response.read(1_500_000).decode("utf-8", errors="replace")
    except HTTPError as error:
        return f"HTTP {error.code}"
    except (URLError, TimeoutError, OSError):
        return "未获得有效响应"
    page = Page()
    page.feed(body)
    title = page.title.strip().casefold()
    if any(marker in title for marker in ("captcha", "checking your browser", "just a moment", "access denied", "not found")):
        return "验证页或错误页"
    if any(marker in final.casefold() for marker in ("/login", "/sign-in", "/authorize", "/signin")):
        return "登录入口"
    visible = " ".join(" ".join(page.labels).split()).casefold()
    return "页面内容匹配" if expected.casefold() in visible else "需人工检查页面"


def probe(row):
    key, paper, paper_label, resource, resource_label = row
    return key, [check(paper, paper_label), check(resource, resource_label)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", help="Headerless TSV: key, paper URL, paper text, resource URL, resource text")
    args = parser.parse_args()
    with open(args.manifest, encoding="utf-8", newline="") as source:
        rows = list(csv.reader(source, delimiter="\t"))
    if any(len(row) != 5 or not all(row) for row in rows) or len({row[0] for row in rows}) != len(rows):
        parser.error("Each row must have five nonempty fields and a unique key.")
    with ThreadPoolExecutor(max_workers=6) as pool:
        result = dict(pool.map(probe, rows))
    print(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2))


if __name__ == "__main__":
    main()
