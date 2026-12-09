#!/usr/bin/env python3
"""Generate the site's sitemap and language-specific RSS feeds."""

from datetime import datetime, timezone
from email.utils import format_datetime
from html.parser import HTMLParser
from pathlib import Path
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
BASE_URL = "https://alwitwity.netlify.app"
ATOM_NS = "http://www.w3.org/2005/Atom"
ET.register_namespace("atom", ATOM_NS)


class PageMetadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.language = ""
        self.title = ""
        self.social_title = ""
        self.description = ""
        self.page_type = ""
        self.published = ""
        self.canonical = ""
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "html":
            self.language = attributes.get("lang", "")
        elif tag == "title":
            self.in_title = True
        elif tag == "meta":
            key = attributes.get("property") or attributes.get("name")
            value = attributes.get("content", "")
            if key == "description":
                self.description = value
            elif key == "og:title":
                self.social_title = value
            elif key == "og:type":
                self.page_type = value
            elif key == "article:published_time":
                self.published = value
        elif tag == "link" and attributes.get("rel") == "canonical":
            self.canonical = attributes.get("href", "")

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def page_url(path):
    relative = path.relative_to(ROOT)
    if relative.name == "index.html":
        directory = relative.parent.as_posix()
        return f"{BASE_URL}/{'' if directory == '.' else directory + '/'}"
    return f"{BASE_URL}/{relative.with_suffix('').as_posix()}"


def html_pages():
    return sorted(
        path for path in ROOT.rglob("*.html")
        if ".git" not in path.relative_to(ROOT).parts
        and not any(part.startswith(".") for part in path.relative_to(ROOT).parts)
        and path.name != "404.html"
    )


def write_sitemap(pages):
    urlset = ET.Element(
        "urlset",
        {"xmlns": "http://www.sitemaps.org/schemas/sitemap/0.9"},
    )
    for path in pages:
        url = ET.SubElement(urlset, "url")
        ET.SubElement(url, "loc").text = page_url(path)
        modified = datetime.fromtimestamp(path.stat().st_mtime, timezone.utc)
        ET.SubElement(url, "lastmod").text = modified.date().isoformat()
    ET.ElementTree(urlset).write(
        ROOT / "sitemap.xml", encoding="utf-8", xml_declaration=True
    )


def article_pages(pages):
    articles = []
    for path in pages:
        metadata = PageMetadata()
        metadata.feed(path.read_text(encoding="utf-8"))
        if metadata.page_type != "article" or not metadata.published:
            continue
        if metadata.language not in ("ar", "en"):
            continue
        if not metadata.title.strip() or not metadata.description.strip():
            raise ValueError(f"Article metadata is incomplete: {path}")
        published = datetime.fromisoformat(metadata.published.replace("Z", "+00:00"))
        if published.tzinfo is None:
            raise ValueError(f"Article date must include a timezone: {path}")
        articles.append(
            {
                "language": metadata.language,
                "title": (metadata.social_title or metadata.title).strip(),
                "description": metadata.description.strip(),
                "link": metadata.canonical or page_url(path),
                "published": published,
            }
        )
    return sorted(articles, key=lambda article: article["published"], reverse=True)


def write_feed(language, items):
    if language == "en":
        filename = "rss-en.xml"
        feed_title = "Ahmed Jawad Al-Witwity — Articles"
        feed_description = "English articles by Ahmed Jawad Al-Witwity."
        site_url = f"{BASE_URL}/en/"
        locale = "en"
    else:
        filename = "rss.xml"
        feed_title = "أحمد جواد وتوت — المقالات"
        feed_description = "مقالات أحمد جواد وتوت."
        site_url = f"{BASE_URL}/"
        locale = "ar"

    rss = ET.Element("rss", {"version": "2.0"})
    channel = ET.SubElement(rss, "channel")
    ET.SubElement(channel, "title").text = feed_title
    ET.SubElement(channel, "link").text = site_url
    ET.SubElement(channel, "description").text = feed_description
    ET.SubElement(channel, "language").text = locale
    ET.SubElement(
        channel,
        f"{{{ATOM_NS}}}link",
        {
            "href": f"{BASE_URL}/{filename}",
            "rel": "self",
            "type": "application/rss+xml",
        },
    )

    for article in items:
        if article["language"] != language:
            continue
        item = ET.SubElement(channel, "item")
        ET.SubElement(item, "title").text = article["title"]
        ET.SubElement(item, "link").text = article["link"]
        ET.SubElement(item, "description").text = article["description"]
        ET.SubElement(item, "pubDate").text = format_datetime(
            article["published"]
        )
        ET.SubElement(
            item, "guid", {"isPermaLink": "true"}
        ).text = article["link"]

    ET.ElementTree(rss).write(
        ROOT / filename, encoding="utf-8", xml_declaration=True
    )


def main():
    pages = html_pages()
    write_sitemap(pages)
    articles = article_pages(pages)
    write_feed("ar", articles)
    write_feed("en", articles)
    print(
        f"Generated sitemap.xml for {len(pages)} pages; "
        f"rss.xml ({sum(item['language'] == 'ar' for item in articles)} articles); "
        f"rss-en.xml ({sum(item['language'] == 'en' for item in articles)} articles)."
    )


if __name__ == "__main__":
    main()
