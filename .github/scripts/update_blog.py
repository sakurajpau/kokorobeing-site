"""アメブロ「ことばの深呼吸」とnoteの新しい記事を、新しい順にまぜてトップページ(index.html)のブログ欄に入れる。
(アメブロとnoteを1日おきに書いているため、2026-12-08 から note も入れる)
GitHub Actions(.github/workflows/update-blog.yml)が毎日1回動かす。手元でも動かせる:
    python .github/scripts/update_blog.py
index.html の <!--BLOG:START--> と <!--BLOG:END--> の間だけを書きかえる。
"""
import html
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path

RSS = "https://rssblog.ameba.jp/sakura-vp/rss20.xml"
NOTE_RSS = "https://note.com/sakurajpau/rss"
COUNT = 6
ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "index.html"
START, END = "<!--BLOG:START-->", "<!--BLOG:END-->"
# 写真のすぐ下の「新着のお知らせ」。この目印の間を毎朝書きかえる。
# 講座の募集など手で入れるお知らせは、<!--NEWS:START--> より上に <li> を1行足す。
NEWS_START, NEWS_END = "<!--NEWS:START-->", "<!--NEWS:END-->"
NEWS_COUNT = 3


def fetch(url=RSS):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (blog list updater)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def items(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = []
    for it in root.iter("item"):
        link = (it.findtext("link") or "").strip()
        title = (it.findtext("title") or "").strip()
        # 広告(PR)記事やアメブロ以外へのリンクは入れない
        if not link.startswith("https://ameblo.jp/sakura-vp/entry-") or not title:
            continue
        desc = it.findtext("description") or ""
        m = re.search(r'<img[^>]+src="(https://stat\.ameba\.jp/[^"]+)"', desc)
        d, date = when(it)
        out.append({"link": link, "title": title, "img": (m.group(1) + "?caw=480") if m else "", "date": date, "at": d, "site": "アメブロ"})
        if len(out) >= COUNT:
            break
    return out


def when(it):
    try:
        d = parsedate_to_datetime(it.findtext("pubDate") or "")
        return d, f"{d.year}年{d.month}月{d.day}日"
    except Exception:
        return None, ""


def note_items(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = []
    for it in root.iter("item"):
        link = (it.findtext("link") or "").strip()
        title = (it.findtext("title") or "").strip()
        if not link.startswith("https://note.com/sakurajpau/n/") or not title:
            continue
        img = (it.findtext("{http://search.yahoo.com/mrss/}thumbnail") or "").strip()
        if not img.startswith("https://"):
            img = ""
        d, date = when(it)
        out.append({"link": link, "title": title, "img": img, "date": date, "at": d, "site": "note"})
        if len(out) >= COUNT:
            break
    return out


def render(posts):
    cards = []
    for p in posts:
        img = (f'<img src="{html.escape(p["img"])}" alt="" loading="lazy" style="width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; border-radius: 16px; background: #EEF5F0">'
               if p["img"] else
               '<span aria-hidden="true" style="display: block; width: 100%; aspect-ratio: 16 / 10; border-radius: 16px; background: #EEF5F0"></span>')
        cards.append(
            f'      <a href="{html.escape(p["link"])}" style="display: flex; flex-direction: column; gap: 10px; text-decoration: none; color: #1E2328">'
            f'{img}<span style="font-size: 13px; color: #5B6770">{html.escape(p["date"])}<span style="display: inline-block">・{p["site"]}</span></span>'
            f'<span style="font-weight: 700; font-size: 14px; line-height: 1.7">{html.escape(p["title"])}</span></a>')
    return (START + '\n    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(max(140px, calc(33.33% - 16px)), 1fr)); gap: 24px 16px">\n'
            + "\n".join(cards) + "\n    </div>\n    " + END)


def render_news(posts):
    rows = []
    for p in posts[:NEWS_COUNT]:
        rows.append(
            f'      <li><a href="{html.escape(p["link"])}">'
            f'<span style="font-size: 13px; color: #5B6770">{html.escape(p["date"])}</span>'
            f'<span style="font-size: 12px; padding: 2px 10px; border-radius: 999px; background: #EEF5F0; color: #3E6A5A; white-space: nowrap">ブログ({p["site"]})</span>'
            f'<span class="kb-news-t">{html.escape(p["title"])}</span></a></li>')
    return NEWS_START + "\n" + "\n".join(rows) + "\n" + NEWS_END


def replace_between(t, a_mark, b_mark, new):
    a, b = t.find(a_mark), t.find(b_mark)
    if a < 0 or b < 0:
        return t
    return t[:a] + new + t[b + len(b_mark):]


def main():
    posts = []
    for name, url, parse in (("アメブロ", RSS, items), ("note", NOTE_RSS, note_items)):
        try:
            posts += parse(fetch(url))
        except Exception as e:  # 片方が取れなくても、もう片方で更新する
            print(f"{name}の記事が取れませんでした: {e}")
    posts = [p for p in posts if p["at"]] + [p for p in posts if not p["at"]]
    posts.sort(key=lambda p: p["at"].timestamp() if p["at"] else 0, reverse=True)
    posts = posts[:COUNT]
    if not posts:
        sys.exit("記事が取れませんでした(ページは変えていません)")
    t = PAGE.read_text(encoding="utf-8")
    a, b = t.find(START), t.find(END)
    if a < 0 or b < 0:
        sys.exit("index.html にブログ欄の目印がありません")
    n = t[:a] + render(posts) + t[b + len(END):]
    n = replace_between(n, NEWS_START, NEWS_END, render_news(posts))
    if n != t:
        PAGE.write_text(n, encoding="utf-8", newline="")
        print(f"ブログ欄を更新しました({len(posts)}件)")
    else:
        print("新しい記事はありません")


if __name__ == "__main__":
    main()
