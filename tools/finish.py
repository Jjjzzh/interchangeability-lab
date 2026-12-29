import json
import re
import zipfile
from pathlib import Path

import fitz

root = Path(__file__).resolve().parents[1] / "dist"
pdf = root / "release"
pdf.mkdir(exist_ok=True)
meta = json.loads((root / "meta.json").read_text(encoding="utf-8"))
metrics = json.loads((root / "metrics.json").read_text(encoding="utf-8"))
assert not any(m.get("errors") for m in metrics), [m for m in metrics if m.get("errors")]
original = fitz.open(root / "bundle.pdf")
assert len(meta) == len(original) == len(metrics)
assert all(
    len(p.get_text()) > 200
    and "\ufffd" not in p.get_text()
    and not re.search(r"待合入|DRAW1|\*\*|FIGURE\d", p.get_text())
    for p in original
)
titles = {
    "00": "使用指南",
    "01": "章节知识点",
    "02": "期末冲刺与自测",
    "03": "公式与公差查表",
    "04": "课件例题详解",
    "04b": "教材补充与课后习题详解",
    "05": "模拟试卷",
    "05a": "参考答案与评分",
}
fname = "StudyRoom-Guide"


def build(file, keys, allpages=False):
    d = fitz.open()
    toc = []
    mapping = {}
    offset = 0
    for key in keys:
        pages = [m for m in meta if m["key"] == key]
        start = pages[0]["num"] - 1
        d.insert_pdf(
            original,
            from_page=start,
            to_page=pages[-1]["num"] - 1,
            links=False,
            annots=True,
            final=int(key == keys[-1]),
        )
        if allpages:
            toc.append([1, key[:2] + "　" + titles[key], offset + 1])
        for sub, m in enumerate(pages):
            mapping[m["num"] - 1] = offset + sub
            toc.append([2 if allpages else 1, m["title"], offset + sub + 1])
        offset += len(pages)
    links = 0
    for src, dest in mapping.items():
        for item in original[src].get_links():
            end = item.get("page", -1)
            if end not in mapping:
                assert not allpages, (src, item)
                continue
            d[dest].insert_link(
                {
                    "kind": fitz.LINK_GOTO,
                    "page": mapping[end],
                    "from": item["from"],
                    "to": fitz.Point(0, 0),
                    "zoom": 0,
                }
            )
            links += 1
    d.set_toc(toc, collapse=1 if allpages else 0)
    d.set_metadata(
        {
            "title": "互换性与技术测量基础 · "
            + ("期末复习与解题指南" if allpages else titles[keys[0]]),
            "subject": "按总复习和七份章课件编排的学习资料",
            "author": "课程复习资料",
            "keywords": "互换性, 技术测量, 公差, 配合, 尺寸链",
        }
    )
    d.xref_set_key(d.pdf_catalog(), "PageMode", "/UseOutlines")
    d.xref_set_key(d.pdf_catalog(), "Lang", "(zh-CN)")
    d.save(file, garbage=4, deflate=True, deflate_fonts=True, deflate_images=True, use_objstms=1)
    d.close()
    with fitz.open(file) as v:
        assert len(v) == len(mapping)
        assert len(v.get_toc()) == len(toc)
        assert sum(len(p.get_links()) for p in v) == links
        for pp in v:
            for ann in pp.get_links():
                assert 0 <= ann["page"] < len(v)
        print(file.name, len(v), len(toc), "links", links, round(file.stat().st_size / 1024), "kB")


build(pdf / (fname + ".pdf"), list(titles), True)
packdir = root / "pack"
packdir.mkdir(exist_ok=True)
packfiles = []
for n in list(titles)[1:]:
    label = (
        "04A"
        if n == "04"
        else "04B"
        if n == "04b"
        else n
        if n not in ["05", "05a"]
        else "05A"
        if n == "05"
        else "05B"
    )
    file = packdir / (label + "_" + titles[n] + ".pdf")
    build(file, [n])
    packfiles.append(file)
zipfile_name = pdf / "StudyRoom-Print.zip"
with zipfile.ZipFile(zipfile_name, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=7) as z:
    for f in packfiles:
        z.write(f, arcname=f.name)
with zipfile.ZipFile(zipfile_name) as z:
    assert z.testzip() == None
    for f in z.namelist():
        doc = fitz.open(stream=z.read(f), filetype="pdf")
        if "05A" in f:
            assert len(doc) == sum(m["key"] == "05" for m in meta) and not any(
                "参考答案与评分" in p.get_text() for p in doc
            )
        if "05B" in f:
            assert len(doc) == sum(m["key"] == "05a" for m in meta)
print(zipfile_name, zipfile_name.stat().st_size)
