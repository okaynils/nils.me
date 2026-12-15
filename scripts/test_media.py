import json
import tempfile
import unittest
from unittest.mock import patch

import media


class MediaTest(unittest.TestCase):
    def test_pins_exclude_other_films(self):
        with patch("media.fetch", return_value="""
            <section id="favourites"><div data-item-name="Movie (2001)"
              data-item-slug="movie"></div></section>
            <div data-item-name="Other" data-item-slug="other"></div>"""):
            self.assertEqual(media.pins(), [{"title": "Movie", "year": "2001", "cover": None, "href": "https://letterboxd.com/film/movie/"}])

    def test_diary_ignores_lists_and_keeps_half_stars(self):
        items = media.diary("""<rss xmlns:l="https://letterboxd.com"><channel>
          <item><title>List</title></item>
          <item><l:filmTitle>A &amp; B</l:filmTitle><l:memberRating>3.5</l:memberRating>
            <l:watchedDate>2026-01-02</l:watchedDate>
            <description><![CDATA[<img src="https://a.ltrbxd.com/poster.jpg"/>]]></description>
            <link>https://letterboxd.com/okaynils/film/a/</link></item></channel></rss>""")
        self.assertEqual(items[0]["cover"], "https://a.ltrbxd.com/poster.jpg")
        self.assertEqual([("A & B", 3.5)], [(i["title"], i["rating"]) for i in items])

    def test_private_export_only_includes_current_books(self):
        with tempfile.NamedTemporaryFile(mode="w") as file:
            file.write("Book Id,Title,Bookshelves,Exclusive Shelf,Date Read,My Rating,Private Notes\n"
                       "1,First,favorites,read,2025/06/01,5,secret\n"
                       "2,Second,,read,2026/01/02,3,secret\n"
                       "3,Third,,currently-reading,,0,secret\n")
            file.flush()
            books = media.import_books(file.name)
        self.assertEqual(books, {"current": [dict(media.book("3", "Third"), author=None)]})
        self.assertNotIn("secret", str(books))

    def test_goodreads_widget(self):
        html = """
          <div class="gr_custom_container_1"><a href="?shelf=currently-reading&amp;sort=date_read">Books</a>
          <div class="gr_custom_each_container_1">
            <img alt="A &amp; B" src="https://i.gr-assets.com/books/123._SY75_.jpg">
            <img src="gr_flat_red_star_active.png"><img src="gr_flat_red_star_inactive.png">
            <a href="/author/show/456">Author</a></div></div>"""
        with patch("media.fetch", return_value="var widget_code = '" + json.dumps(html)[1:-1] + "'"):
            self.assertEqual(media.currently_reading(), [
                dict(media.book("123", "A & B"), author="Author",
                     cover="https://i.gr-assets.com/books/123._SY75_.jpg")
            ])
        with patch("media.fetch", return_value="var widget_code = 'gr_custom_container_?shelf=read&amp;'"):
            with self.assertRaises(ValueError):
                media.currently_reading()

    def test_empty_shelf(self):
        with patch("media.fetch", return_value="""var widget_code = '<div class=gr_custom_container_1>?shelf=currently-reading&amp;</div>'"""):
            self.assertEqual(media.currently_reading(), [])
