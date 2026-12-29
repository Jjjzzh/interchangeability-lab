"""Typeset the illustrated study guide and emit the logical page data for the reader."""

import html
import json
import re
from pathlib import Path

import markdown
from extra import arrange
from figs import figs
from fit import supplement, widget
from guide import guide

root = Path(__file__).resolve().parents[1]
src = root / "study"
base = root / "dist"
base.mkdir(exist_ok=True)
web = root / "web" / "print"


def read(p):
    return p.read_text(encoding="utf-8-sig")


t = "互换性与技术测量基础"
names = [
    "使用指南",
    "章节知识点",
    "期末冲刺与自测",
    "公式与公差查表",
    "课件例题与教材习题",
    "模拟试卷与评分",
]
labels = {
    "00": "使用指南",
    "01": names[1],
    "02": names[2],
    "03": names[3],
    "04": "总复习与各章课件题解",
    "04b": "教材补充 · 课后习题",
    "05": "模拟试卷",
    "05a": "参考答案与评分",
}
descs = [
    "",
    "从绪论到尺寸链，按总复习的顺序辨析概念，章课件补足例子。",
    "按题型回忆解题步骤，核对自测答案，集中订正易错点。",
    "查公差与基本偏差，核对边界和单位，附 H7 常用配合速查页。",
    "先解总复习和各章课件的题，再按题号检索教材 60 道习题。",
    "原创 100 分练习卷，建议用时 90 分钟。答案与分步评分另页列出。",
]


def slug(s):
    return re.sub(r"第\s*(\d)\s*章", r"第 \1 章", s)


def table(m):
    s = m[0]
    n = s.count("<th>") or s.count("<th ")
    c = "wide" if n >= 7 else "compact" if n >= 5 else ""
    return '<div class="scroll">' + s.replace("<table>", f'<table class="{c}">') + "</div>"


def mdrender(s):
    s = re.sub(
        r"@@drawing:([a-z]+)@@", lambda match: read(src / "figures" / (match[1] + ".svg")), s
    )
    mapping = {}

    def store(m):
        k = f"FIGURE{len(mapping)}"
        mapping[k] = m[0]
        return f'<div class="scroll">{k}</div>'

    s = re.sub(r"<svg\b.*?</svg>", store, s, flags=re.S)
    s = re.sub(r"^## .*", lambda m: slug(m[0].replace("｜", " · ")), s, flags=re.M)
    r = markdown.markdown(s, extensions=["tables", "sane_lists"])
    r = re.sub(r"<table>.*?</table>", table, r, flags=re.S)
    for k, v in mapping.items():
        r = r.replace(k, v)
    return r


def blocks(s):
    return [b.strip() for b in re.split(r"(?m)(?=^## )", s) if b.strip()]


sections = {}
oldsrc = src / "exercises"
book = {"04": blocks(read(oldsrc / "04.md"))}
chapter4 = arrange(oldsrc, book)
for key in ["01", "02", "03", "04", "04b", "05", "05a"]:
    if key == "04b":
        sections[key] = book["04"]
        continue
    f = src / (key + ".md")
    m = read(f).strip() if f.exists() else "## 待合入"
    if key == "03":
        m += "\n\n" + supplement()
    if key == "04":
        for suffix in ["more", "ch", "extra"]:
            n = src / ("04" + suffix + ".md")
            if n.exists():
                m += "\n\n" + read(n)
    sections[key] = blocks(figs(m))


def exercise_index():
    startpage = 5 + sum(len(sections[f"0{n}"]) for n in (1, 2, 3, 4))
    names = [
        "极限与配合",
        "技术测量基础",
        "几何公差",
        "表面粗糙度",
        "光滑极限量规",
        "常用接合件",
        "圆柱齿轮传动",
        "尺寸链",
    ]
    bookp = ["42–43", "61–62", "105–109", "125", "135", "155–156", "180", "191"]
    nums = [
        ["1.1–1.2、1.9", "1.3、1.4 图", "1.4 计算", "1.5", "1.6", "1.7–1.8"],
        ["2.1–2.6", "2.7–2.9", "2.10–2.11"],
        ["3.1–3.3", "3.3(3)、3.4、3.5(1)(3)", "3.5(2)(4)、3.6", "3.7", "3.8–3.9"],
        ["4.1–4.4、4.7(2)", "4.5–4.6、4.7(1)"],
        ["5.1、5.3、5.5", "5.2、5.4、5.6"],
        ["6.1–6.3、6.7(3)(4)", "6.4", "6.5–6.6、6.7 其余"],
        ["7.1–7.6", "7.7 选精度", "7.7 标图"],
        ["8.1–8.2", "8.3–8.4"],
    ]
    lines = [
        "## 教材补充　按 60 个题号找解法",
        "",
        "第 6 章仅作教材拓展。点击题号后的页码可跳转。个别综合题分两页讲，图样改错题需对照教材原图辨认箭头、框格和基准。书页指教材印刷页，解法页码沿用合订本编号。",
        "",
        "| 章节 | 书页 | 习题题号 → 解法页码 |",
        "|---|---|---|",
    ]
    for i, group in enumerate(nums):
        rng = chapter4[i + 1]
        ix = startpage + rng[0] - 1
        assert rng[-1] - rng[0] + 1 == len(group), (group, rng)
        pairs = [f"{n} → [{ix + j}](#page-{ix + j})" for j, n in enumerate(group)]
        result = "<br>".join("　　 ".join(pairs[j : j + 2]) for j in range(0, len(pairs), 2))
        lines.append(f"| {i + 1}　{names[i]} | {bookp[i]} | {result} |")
    lines += [
        "",
        "### 用三组练习检查解题步骤",
        "",
        "**1.5 → 1.6**　先把公差带代号换成偏差，再遮住原来的代号反查。两次查表都要写下尺寸段。若宽度正确但位置不对，回查基本偏差的符号和 Δ。",
        "",
        "**3.9**　先在草稿上画出允许区域，再核对各图的边界值。把孔换成轴，检查自己能否解释斜线方向为什么改变。",
        "",
        "**8.2**　只看图，分别把三个组成环增大一点，观察封闭环随之增大还是减小。再计算两个极限，逐端与设计要求比较。",
        "",
        "**作答说明**　解答按所给教材计算。设计题给出一组可行选取，图样为教学示意，文字标注方案需放回题图对应位置。",
    ]
    return "\n".join(lines)


sections["04b"].insert(0, exercise_index())
chapter4 = [tuple(j + 1 for j in r) for r in chapter4]
pages = {}
metas = []
reader_pages = {}


def link(pg, tag=None):
    return f'<a href="#page-{pg}">{tag or pg}</a>'


def add(k, h, b, css=""):
    i = len(metas) + 1
    metas.append(dict(key=k, title=h, num=i))
    pages[i] = f'<article id="page-{i}" class="{css}">{b}</article>'


def regular(key, title, content, idx, total, cl=""):
    i = len(metas) + 1
    reader_pages[i] = content
    sec = int(key[:2])
    isA = key == "05a"
    label = labels[key]
    inner = f'<div class="run"><b><i>{sec:02d}</i>{label}</b><span>{t}　/　课件版</span></div>'
    inner += '<div class="body">' + content + "</div>"
    inner += f'<div class="foot"><span>{label}　{idx:02d} / {total:02d}</span><span>互换性与技术测量基础　·　课件版</span><b>{i:02d}</b></div>'
    add(key, title, inner, "s" + str(sec) + (" answers" if isA else "") + " " + cl)


add("00", "封面与目录", "")
add("00", "章节与题解索引", "")
add("00", "读题校核与课件勘误", "")
for key, blocks in sections.items():
    for n, block in enumerate(blocks):
        title = slug(block.splitlines()[0].removeprefix("## ")).replace("｜", " · ")
        regular(key, title, mdrender(block), n + 1, len(blocks), "book" if key == "04b" else "")


def sel(key):
    return [m["num"] for m in metas if m["key"] == key]


def start(key):
    return min(sel(key))


def rng(p):
    return str(p[0]) if len(p) == 1 else f"{p[0]}–{p[-1]}"


def idxlink(key, a, b=None):
    p = start(key) + a - 1
    q = start(key) + (b or a) - 1
    return link(p, str(p)) + ("–" + link(q, str(q)) if p != q else "")


def cover():
    hero = """<div class="hero"><div class="capline"><span>机械工程　/　课程复习手册</span><div class="rule"></div>课件版　/　104 页总复习</div>
 <h1>互换性与技术测量基础</h1><div class="tag">期末复习与解题指南　·　课件版</div>
 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 670 175" role="img" aria-label="直径 30 毫米 H7 与 m6 配合的轴套剖面、公差带和孔减轴差值区间">
 <defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8" stroke="#72c6c2" stroke-width="1.6"/></pattern></defs>
 <g stroke-linejoin="round" fill="none">
 <path d="M22 59H75V43H119V59H330L338 67V113L330 121H119V137H75V121H22L15 114V66Z" fill="#294b63" stroke="#fac29c" stroke-width="2"/>
 <path d="M75 59V121M119 59V121M22 59V121M330 59V121" stroke="#fac29c" stroke-width="1.5"/>
 <path d="M119 59V23H156V35H270V59ZM119 121V157H156V145H270V121Z" fill="url(#hatch)" stroke="#89e3d7" stroke-width="2"/>
 <path d="M156 35V59M156 145V121" stroke="#89e3d7" stroke-width="1.5"/>
 <path d="M3 90H394" stroke="#8caaba" stroke-width="1.1" stroke-dasharray="22 4 5 4"/>
 <path d="M334 59H382 M334 121H382 M370 59V121" stroke="#c0d6df"/>
 <path d="M370 59l-3 12h6zM370 121l-3 -12h6z" fill="#c0d6df"/>
 <path d="M410 17V158" stroke="#3b5c71"/>
 <path d="M433 125H666" stroke="#a6becb" stroke-dasharray="6 4"/><path d="M433 41H666" stroke="#52728a" stroke-dasharray="5 4"/>
 <path d="M476 41H533V125H476Z" fill="#246968" stroke="#8de4d7" stroke-width="1.8"/><path d="M578 41H635V93H578Z" fill="#925039" stroke="#fac29c" stroke-width="1.8"/>
 </g><g font-size="15" text-anchor="middle" font-weight="500" fill="#e1eff5">
 <text x="390" y="90" transform="rotate(-90 390 90)">φ30</text><text x="205" y="21" fill="#89e3d7">轴套</text>
 <text x="205" y="95" fill="#fac29c">轴</text>
 <text x="505" y="28" fill="#8de4d7">H7</text><text x="606" y="28" fill="#fac29c">m6</text>
 <text x="450" y="36">+21</text><text x="450" y="120">0</text><text x="651" y="98">+8</text>
 <text x="550" y="156" font-size="15.5">孔 − 轴　[−21, +13] μm</text></g></svg>
 <div class="hint"><span>φ30 H7/m6　·　过渡配合</span><span>偏差以 μm 计，结构为示意图</span></div></div>"""
    rows = ""
    for j in range(1, 6):
        num = sel(f"{j:02d}") + (sel("05a") if j == 5 else sel("04b") if j == 4 else [])
        rows += f'<a class="entry" href="#page-{num[0]}"><i>0{j}</i><div><b>{names[j]}</b><small>{descs[j]}</small></div><em>{rng(num)}</em></a>'
    return (
        hero
        + f"""<div class="index"><h2>目录<span>{link(2, "章节索引　02　→")}</span></h2>{rows}</div>
 <div class="pub"><strong>资料来源</strong>　总复习 104 页、七份章节课件及程玉兰、胡凤兰主编的第 3 版教材。<br>第 3 页集中核对题面、图样与计算结果有出入的地方。试卷题目与分值均为自拟。</div>"""
    )


pages[1] = '<article id="page-1" class="cover">' + cover() + "</article>"

for i, md in enumerate(guide(sections, chapter4, idxlink, sel), 2):
    reader_pages[i] = mdrender(md)
    inner = (
        '<div class="run"><b><i>00</i>使用指南</b><span>互换性与技术测量基础　/　课件版</span></div><div class="body">'
        + mdrender(md)
        + '</div><div class="foot"><span>使用指南</span><span>互换性与技术测量基础　·　课件版</span><b>0'
        + str(i)
        + "</b></div>"
    )
    pages[i] = f'<article id="page-{i}" class="xref">' + inner + "</article>"
side = ""
for k in labels:
    groupname = labels[k]
    side += f'<div class="group"><h3>{k[:2]}　{groupname}</h3>'
    for m in metas:
        if m["key"] != k:
            continue
        title = html.escape(m["title"])
        side += f'<a href="#page-{m["num"]}"><span>{m["num"]:02d}</span>{title}</a>'
    side += "</div>"
main = ""
for i, content in pages.items():
    if i == start("05a"):
        main += '<div class="answerbox"><p>答完试卷后，按步骤给自己评分。</p><button id="answerbtn">展开答案与评分</button></div>'
    main += content + "\n"
doc = f"""<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{t} · 课件版复习手册</title><style>{read(web / "book.css")}
/*PERPAGE*/</style></head><body>
<header class="bar"><button id="toggle" class="simple" aria-controls="side" aria-expanded="false">目录</button><a class="brand" href="#page-1">{t}</a><span class="tagline">课件版　/　复习手册</span><div class="grow"></div><button id="opencal">配合计算</button><button id="print" class="simple">打印全册</button></header>
<div id="veil"></div><nav id="side" aria-label="目录"><div class="query"><input type="search" id="q" placeholder="搜索标题、题号或正文" aria-label="搜索标题、题号或正文"><small id="matched"></small></div>{side}</nav>
<main id="panel">{main}</main>{widget()}<script>{read(web / "site.js")}</script></body></html>"""
(base / "book.html").write_text(doc, encoding="utf-8")
(base / "meta.json").write_text(json.dumps(metas, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(pages), len(doc), doc.count("<svg"), doc.count("<table"))

assert len(pages) == 92 and len(reader_pages) == 91
if any(
    bad in doc
    for bad in ("@@drawing:", "待合入", "<image ", "file://", "data:image/png", "***TODO")
):
    raise ValueError("Unexpected local dependency, image or unresolved drawing")
db = [None] + [dict(m, html=reader_pages.get(m["num"], "")) for m in metas]
(base / "pages.json").write_text(json.dumps(db, ensure_ascii=False), encoding="utf-8")
