"""Generate a single self-contained HTML file for Pages, local use and Android."""

import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import quote

from engine import hero
from fit import data as tolerances

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
DIST = ROOT / "dist"
PAGES = ROOT / "docs"


def read(path):
    return path.read_text(encoding="utf-8-sig")


def js(value):
    """Encode JSON for embedding into the inline script, including HTML snippets."""
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def build():
    subprocess.run([sys.executable, str(ROOT / "tools/book.py")], cwd=ROOT, check=True)
    pages = json.loads(read(DIST / "pages.json"))
    for page in pages[2:]:
        content = page["html"].replace('<div class="work"></div>', "")
        if page["num"] in (18, 19, 20, 21):
            assert "<h3>核对" in content
            content = (
                content.replace("<h3>核对", "<details><summary>点击核对答案</summary><h3>核对")
                + "</details>"
            )
        page["html"] = content
    questions = json.loads(read(ROOT / "study/quiz.json"))
    assert Counter(q["c"] for q in questions) == {s: 4 for s in [0, 1, 2, 3, 4, 5, 7, 8]}
    assert all(len(set(q["a"])) == 4 and q["i"] in range(4) and q["why"] for q in questions)
    icons = json.loads(read(WEB / "icons.json"))
    # The small SVG favicon is embedded, so no request is needed on first launch.
    logo = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#443af9"/><g fill="none" stroke="#fff" stroke-width="2" transform="translate(4 4)">'
        + icons["Cog"]
        + '</g><circle cx="27" cy="5" r="4" fill="#ff8716"/></svg>'
    )
    body = "\n".join(read(WEB / f) for f in ("fit.js", "app.js", "play.js", "entry.js"))
    title = "互换性研习室 · 互换性与技术测量基础"
    html = f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f5f7ff">
<meta name="referrer" content="no-referrer">
<meta name="description" content="学习互换性与技术测量基础。查阅例题与公式，计算孔轴配合、量规和测量误差，按章节刷题或进行 90 分钟模拟考试。">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,{quote(logo)}">
<title>{title}</title>
<!-- Icons: Lucide
{read(WEB / "lucide-license.txt")}
-->
<style>{read(WEB / "app.css")}</style>
</head>
<body>
<noscript>请在浏览器中启用 JavaScript，以查看讲义和使用计算器。</noscript>
<aside id="rail" aria-label="主导航"></aside>
<main id="main"></main>
<nav id="tabs" aria-label="底部导航"></nav>
<div id="toast" role="status"></div><div id="sheet" hidden></div>
<template id="machine">{hero()}</template>
<script>
const db={js(pages)}, questions={js(questions)}, ico={js(icons)}, rows={js(tolerances)};
{body}
</script></body></html>"""
    if len(re.findall(r"</script>", html, re.I)) != 1:
        raise ValueError("Unescaped script tag")
    if any(
        k in html
        for k in ("file://", "data:image/png;", "<image ", "/Users/", "@@drawing:", "待合入")
    ):
        raise ValueError("Unresolved or private asset in the page")
    data = html.encode("utf-8")
    PAGES.mkdir(exist_ok=True)
    (PAGES / ".nojekyll").touch()
    (PAGES / "index.html").write_bytes(data)
    (DIST / "release").mkdir(exist_ok=True)
    (DIST / "release" / "StudyRoom-Web.html").write_bytes(data)
    print(
        f"Built docs/index.html ({len(data):,} bytes, {len(questions)} quizzes, {len(pages) - 2} content pages)"
    )


if __name__ == "__main__":
    build()
