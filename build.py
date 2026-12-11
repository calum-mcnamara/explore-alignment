#!/usr/bin/env python3
"""Minimal zero-dependency Jupyter-Book-style static site builder for Explore Alignment."""

from __future__ import annotations

import html
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).parent.resolve()
CONTENT_DIR = ROOT / "content"
MODULES_MD_DIR = CONTENT_DIR / "modules"
SRC_DIR = ROOT / "src"
OUT_DIR = ROOT / "docs"


def slugify(text: str) -> str:
    s = re.sub(r"<[^>]+>", "", text).lower().strip()
    s = re.sub(r"[^a-z0-9\s-]", "", s)
    return re.sub(r"[\s-]+", "-", s).strip("-") or "section"


def render_inline(text: str) -> str:
    stashed: list[str] = []

    def stash(v: str) -> str:
        stashed.append(v)
        return f"\x00P{len(stashed) - 1}\x00"

    text = re.sub(r"`([^`]+)`", lambda m: stash(f"<code>{html.escape(m.group(1))}</code>"), text)
    text = re.sub(r"\$\$(.+?)\$\$", lambda m: stash(f"$${html.escape(m.group(1))}$$"), text, flags=re.DOTALL)
    text = re.sub(r"(?<!\\)\$([^\$\n]+?)(?<!\\)\$", lambda m: stash(f"${html.escape(m.group(1))}$"), text)
    text = html.escape(text, quote=False)
    text = re.sub(
        r"\[([^\]]+)\]\(([^)]+)\)",
        lambda m: f'<a href="{html.escape(m.group(2), quote=True)}">{m.group(1)}</a>',
        text,
    )
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*]+?)\*(?!\*)", r"<em>\1</em>", text)
    for i, v in enumerate(stashed):
        text = text.replace(f"\x00P{i}\x00", v)
    return text


def render_markdown(md: str) -> tuple[str, list[tuple[int, str, str]]]:
    lines = md.splitlines()
    out: list[str] = []
    toc: list[tuple[int, str, str]] = []
    i, n = 0, len(lines)

    while i < n:
        s = lines[i].strip()
        if not s or s.startswith("<!--"):
            i += 1
            continue
        if wm := re.match(r"^\{\{widget:([a-z0-9-]+)\}\}$", s):
            out.append(f'<section class="lab-shell" data-widget="{wm.group(1)}"></section>')
            i += 1
            continue
        if rm := re.match(r"^:::refresher\s+(.+)$", s):
            title = render_inline(rm.group(1).strip())
            body_lines: list[str] = []
            i += 1
            while i < n and lines[i].strip() != ":::":
                body_lines.append(lines[i])
                i += 1
            if i < n and lines[i].strip() == ":::":
                i += 1
            inner, _ = render_markdown("\n".join(body_lines))
            out.append(
                f'<details class="refresher"><summary>{title}</summary><div class="refresher-body">{inner}</div></details>'
            )
            continue
        if hm := re.match(r"^(#{1,4})\s+(.+)$", s):
            lvl = len(hm.group(1))
            raw = hm.group(2).strip()
            hid = slugify(raw)
            if lvl in (2, 3):
                toc.append((lvl, hid, raw))
            out.append(f'<h{lvl} id="{hid}">{render_inline(raw)}</h{lvl}>')
            i += 1
            continue
        if s.startswith("$$"):
            if s.endswith("$$") and len(s) > 4:
                out.append(f'<div class="math-block">$${html.escape(s[2:-2].strip())}$$</div>')
                i += 1
                continue
            block = [s[2:]]
            i += 1
            while i < n and not lines[i].strip().endswith("$$"):
                block.append(lines[i])
                i += 1
            if i < n:
                block.append(lines[i].strip()[:-2])
                i += 1
            out.append(f'<div class="math-block">$${html.escape(chr(10).join(block).strip())}$$</div>')
            continue
        if re.match(r"^[-*]\s+", s):
            items = []
            while i < n and re.match(r"^[-*]\s+", lines[i].strip()):
                item_txt = re.sub(r"^[-*]\s+", "", lines[i].strip())
                items.append(f"<li>{render_inline(item_txt)}</li>")
                i += 1
            out.append(f'<ul>{"".join(items)}</ul>')
            continue
        if re.match(r"^\d+\.\s+", s):
            items = []
            while i < n and re.match(r"^\d+\.\s+", lines[i].strip()):
                item_txt = re.sub(r"^\d+\.\s+", "", lines[i].strip())
                items.append(f"<li>{render_inline(item_txt)}</li>")
                i += 1
            out.append(f'<ol>{"".join(items)}</ol>')
            continue
        para = []
        while i < n and lines[i].strip() and not re.match(r"^(#|<!--|\$\$|:::|[-*]\s+|\d+\.\s+|\{\{widget:)", lines[i].strip()):
            para.append(lines[i].strip())
            i += 1
        out.append(f'<p>{render_inline(" ".join(para))}</p>')

    return "\n".join(out), toc


def render_sidebar(data: dict, root_rel: str, active_slug: str) -> str:
    mods = sorted(data["modules"], key=lambda m: m["order"])
    parts_html = []
    for part in data["parts"]:
        part_mods = [m for m in mods if m["part"] == part["id"]]
        items = []
        for m in part_mods:
            is_active = " is-active" if m["slug"] == active_slug else ""
            href = f"{root_rel}modules/{m['slug']}/index.html"
            items.append(
                f'<li class="nav-item" data-search="{html.escape((m["title"] + " " + " ".join(m.get("tags", []))).lower(), quote=True)}">'
                f'<a class="nav-link{is_active}" href="{href}">{html.escape(m["title"])}</a></li>'
            )
        parts_html.append(
            f'<div class="nav-part">'
            f'<div class="nav-part-title">Part {html.escape(part["number"])} · {html.escape(part["title"].split(":")[0])}</div>'
            f'<ul class="nav-list">{"".join(items)}</ul>'
            f"</div>"
        )

    intro_active = " is-active" if active_slug == "__intro__" else ""
    return f"""<aside class="sidebar-primary" id="sidebar-primary" aria-label="Book navigation">
  <div class="sidebar-top">
    <a class="book-brand" href="{root_rel}index.html">
      <div class="book-emblem" aria-hidden="true">◇</div>
      <div class="book-brand-text">
        <div class="book-brand-title">{html.escape(data['site']['title'])}</div>
        <div class="book-brand-sub">Interactive Textbook</div>
      </div>
    </a>
    <div class="sidebar-search-wrap">
      <input type="search" id="sidebar-search" class="sidebar-search" placeholder="Search chapters..." aria-label="Search chapters" />
      <kbd class="search-kbd">/</kbd>
    </div>
  </div>
  <nav class="sidebar-nav">
    <div class="nav-root">
      <a class="nav-link nav-root-link{intro_active}" href="{root_rel}index.html">{html.escape(data['site']['title'])}</a>
    </div>
    {"".join(parts_html)}
  </nav>
</aside>"""


def render_page(
    data: dict,
    *,
    root_rel: str,
    page_title: str,
    heading: str,
    subtitle: str,
    active_slug: str,
    body_html: str,
    toc: list[tuple[int, str, str]],
    prev_link: tuple[str, str] | None = None,
    next_link: tuple[str, str] | None = None,
    widgets: list[str] | None = None,
) -> str:
    sidebar_html = render_sidebar(data, root_rel, active_slug)

    toc_items = "".join(
        f'<li class="toc-item toc-lvl-{lvl}"><a href="#{hid}">{html.escape(title)}</a></li>'
        for lvl, hid, title in toc
    )
    toc_html = (
        f'<ul class="toc-list">{toc_items}</ul>'
        if toc_items
        else '<p class="toc-empty">No sections yet.</p>'
    )

    prev_html = (
        f'<a class="pager-card pager-prev" href="{prev_link[0]}"><span class="pager-dir">← Previous</span><span class="pager-title">{html.escape(prev_link[1])}</span></a>'
        if prev_link
        else "<div></div>"
    )
    next_html = (
        f'<a class="pager-card pager-next" href="{next_link[0]}"><span class="pager-dir">Next →</span><span class="pager-title">{html.escape(next_link[1])}</span></a>'
        if next_link
        else "<div></div>"
    )

    widget_scripts = "\n".join(
        f'<script src="{root_rel}assets/js/widgets/{w}.js"></script>' for w in (widgets or [])
    )
    sub_el = f'<p class="page-author">{html.escape(subtitle)}</p>' if subtitle else ""

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{html.escape(page_title)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" crossorigin="anonymous"
    onload="renderMathInElement(document.body, {{delimiters:[{{left:'$$',right:'$$',display:true}},{{left:'$',right:'$',display:false}}], throwOnError:false}});"></script>
  <link rel="stylesheet" href="{root_rel}assets/styles/main.css" />
  <script>
    (function(){{
      var t = localStorage.getItem('ea-theme');
      if (!t) t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', t);
    }})();
  </script>
</head>
<body>
<div class="book-shell">
  {sidebar_html}

  <div class="book-main-col">
    <header class="topbar">
      <button class="icon-btn" id="sidebar-toggle" aria-label="Toggle chapter sidebar" title="Toggle sidebar">☰</button>
      <div class="topbar-actions">
        <button class="icon-btn" id="theme-toggle" aria-label="Toggle color theme" title="Toggle light/dark mode">◐</button>
      </div>
    </header>

    <div class="content-wrap">
      <main class="article-main">
        <article class="book-article">
          <h1 class="page-title">{html.escape(heading)}</h1>
          {sub_el}
          {body_html}
        </article>

        <nav class="pager-nav" aria-label="Chapter navigation">
          {prev_html}
          {next_html}
        </nav>

        <footer class="book-footer">
          {html.escape(data['site']['title'])} · {html.escape(data['site']['author'])}
        </footer>
      </main>

      <aside class="sidebar-secondary" aria-label="On this page">
        <div class="toc-sticky">
          <div class="toc-heading">≡ Contents</div>
          {toc_html}
        </div>
      </aside>
    </div>
  </div>
</div>
<div class="sidebar-backdrop" id="sidebar-backdrop" hidden></div>
<script src="{root_rel}assets/js/book.js"></script>
{widget_scripts}
</body>
</html>"""


def main() -> None:
    data = json.loads((CONTENT_DIR / "modules.json").read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for child in OUT_DIR.iterdir():
        shutil.rmtree(child) if child.is_dir() else child.unlink()

    shutil.copytree(SRC_DIR / "styles", OUT_DIR / "assets" / "styles")
    shutil.copytree(SRC_DIR / "js", OUT_DIR / "assets" / "js")
    (OUT_DIR / ".nojekyll").write_text("", encoding="utf-8")

    mods = sorted(data["modules"], key=lambda m: m["order"])

    # Intro page (root index.html)
    intro_md = (CONTENT_DIR / "intro.md").read_text(encoding="utf-8")
    intro_body, intro_toc = render_markdown(intro_md)
    first_mod = mods[0] if mods else None
    (OUT_DIR / "index.html").write_text(
        render_page(
            data,
            root_rel="",
            page_title=data["site"]["title"],
            heading=data["site"]["title"],
            subtitle=data["site"]["author"],
            active_slug="__intro__",
            body_html=intro_body,
            toc=intro_toc,
            prev_link=None,
            next_link=(f"modules/{first_mod['slug']}/index.html", first_mod["title"]) if first_mod else None,
        ),
        encoding="utf-8",
    )

    # All chapters (stubbed cleanly if markdown file doesn't exist yet)
    for idx, m in enumerate(mods):
        md_file = MODULES_MD_DIR / f"{m['slug']}.md"
        if md_file.exists():
            body_html, toc = render_markdown(md_file.read_text(encoding="utf-8"))
        else:
            body_html, toc = '<p class="placeholder-note">Chapter not yet written.</p>', []

        prev_link = (
            ("../../index.html", data["site"]["title"])
            if idx == 0
            else (f"../{mods[idx - 1]['slug']}/index.html", mods[idx - 1]["title"])
        )
        next_link = (
            (f"../{mods[idx + 1]['slug']}/index.html", mods[idx + 1]["title"])
            if idx + 1 < len(mods)
            else None
        )

        mod_dir = OUT_DIR / "modules" / m["slug"]
        mod_dir.mkdir(parents=True, exist_ok=True)
        (mod_dir / "index.html").write_text(
            render_page(
                data,
                root_rel="../../",
                page_title=f"{m['title']} — {data['site']['title']}",
                heading=m["title"],
                subtitle=f"Chapter {m['order']} · {m['category']}",
                active_slug=m["slug"],
                body_html=body_html,
                toc=toc,
                prev_link=prev_link,
                next_link=next_link,
                widgets=m.get("widgets", []),
            ),
            encoding="utf-8",
        )

    print(f"Built book skeleton into {OUT_DIR} (intro + {len(mods)} chapter pages)")


if __name__ == "__main__":
    main()
