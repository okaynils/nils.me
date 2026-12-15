"""Refresh the small public subset used on /about. Never store raw feeds."""
import csv
import json
import re
import sys
import xml.etree.ElementTree as ET
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from subprocess import CalledProcessError, check_output

OUTPUT = Path(__file__).resolve().parents[1] / "content/media.json"
PROFILE = "https://letterboxd.com/okaynils/"
GOODREADS = "https://www.goodreads.com/review/custom_widget/70064031"


def fetch(url):
    return check_output(["curl", "-fsSL", "--max-time", "12", url], encoding="utf-8")


def poster(slug, source):
    local = f"/images/movies/{slug}.jpg"
    if (OUTPUT.parents[1] / "public" / local.lstrip("/")).is_file():
        return local
    if source and source.startswith("https://a.ltrbxd.com/"):
        return source
    return None


class PinnedFilms(HTMLParser):
    """The diary RSS doesn't include the four profile pins."""
    def __init__(self):
        super().__init__()
        self.active = False
        self.films = {}

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == "section":
            self.active = data.get("id") in ("favourites", "favorites")
        if not self.active:
            return
        slug = data.get("data-item-slug") or data.get("data-film-slug")
        title = data.get("data-item-name") or data.get("data-film-name")
        if title and slug and re.fullmatch(r"[a-z0-9-]+", slug):
            year = re.search(r" \((\d{4})\)$", title)
            self.films[slug] = dict(
                title=title[:year.start()] if year else title,
                year=year[1] if year else data.get("data-film-release-year"),
                href=f"https://letterboxd.com/film/{slug}/",
                cover=poster(slug, data.get("data-poster-url")),
            )

    def handle_endtag(self, tag):
        if tag == "section":
            self.active = False


def pins():
    parser = PinnedFilms()
    parser.feed(fetch(PROFILE))
    return list(parser.films.values())[:4]


def recent(entries, count=3):
    return sorted(entries, key=lambda e: e["date"], reverse=True)[:count]


def diary(xml):
    entries = []
    for item in ET.fromstring(xml).findall("./channel/item"):
        title = item.findtext("{*}filmTitle")
        date = item.findtext("{*}watchedDate")
        href = item.findtext("link", "")
        if title and date and href.startswith(PROFILE + "film/"):
            slug = href.split("/")[5]
            image = re.search(r'<img[^>]+src="([^"]+)"', item.findtext("description") or "")
            entries.append(dict(title=title, href=href, date=date,
                                cover=poster(slug, image[1] if image else None),
                                rating=float(item.findtext("{*}memberRating") or 0)))
    return recent(entries, 4)


def book(book_id, title):
    if not book_id.isdigit() or not title:
        raise ValueError("Invalid book")
    return dict(title=title, href="https://www.goodreads.com/book/show/" + book_id)


def currently_reading():
    source = fetch(f"{GOODREADS}.currently-reading?shelf=currently-reading&widget_id=700640311"
                   "&num_books=4&sort=date_added&order=d&show_author=1&show_cover=1")
    # Read the quoted HTML as data, without executing the widget's JavaScript.
    match = re.search(r"var widget_code = '(.*)'", source)
    if not match:
        raise ValueError("Missing Goodreads widget")
    html = json.loads('"' + match[1].replace("\\'", "'") + '"')
    if "shelf=currently-reading&" not in html or "gr_custom_container_" not in html:
        raise ValueError("Unexpected Goodreads shelf")
    entries = []
    for row in html.split('class="gr_custom_each_container_')[1:]:
        image = re.search(r'<img alt="([^"]+)"[^>]+src="(https://i\.gr-assets\.com/[^"]+)"', row)
        author = re.search(r'/author/show/[^"]+">([^<]+)</a>', row)
        book_id = image and re.search(r"/(\d+)\.", image[2])
        if not image or not book_id or not author:
            raise ValueError("Incomplete Goodreads entry")
        entries.append(dict(book(book_id[1], unescape(image[1])), author=unescape(author[1]),
                            cover=unescape(image[2])))
    return entries[:4]


def import_books(path):
    with open(path, encoding="utf-8-sig", newline="") as source:
        current = [dict(book(row["Book Id"], row["Title"]), author=row.get("Author"))
                   for row in csv.DictReader(source) if row["Exclusive Shelf"] == "currently-reading"]
    return dict(current=current[:4])


if __name__ == "__main__":
    media = json.loads(OUTPUT.read_text())
    if len(sys.argv) > 1:
        media["books"] = import_books(sys.argv[1])
    else:
        for group, key, load in [
            ("movies", "favorites", pins),
            ("movies", "log", lambda: diary(fetch(PROFILE + "rss/"))),
            ("books", "current", currently_reading),
        ]:
            try:
                entries = load()
                if not entries and group == "movies":
                    raise ValueError("No accessible entries")
                media[group][key] = entries
                print(f"{group} {key}: {len(entries)} entries")
            except (CalledProcessError, OSError, ValueError, ET.ParseError) as error:
                print(f"Keeping saved {group} {key} ({error})")
    OUTPUT.write_text(json.dumps(media, ensure_ascii=False, indent=2) + "\n")
