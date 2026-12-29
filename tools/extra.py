import re

from fit import pm


def bands1(t):
    colors = ["#007C78", "#BA4B22", "#15304B"]
    x13 = [
        (0, 32, 50, "孔 φ12"),
        (1, 53, 72, "轴 φ60"),
        (0, -62, -41, "孔 φ30"),
        (1, -34, 5, "轴 φ50"),
    ]
    x14 = [
        [(0, 39), (-64, -25), (25, 103)],
        [(-48, -27), (-13, 0), (-48, -14)],
        [(-41, 5), (-30, 0), (-41, 35)],
    ]
    s = (
        '<svg width="100%" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 178" role="img" aria-label="题 1.'
        + str(t)
        + ' 公差带图，偏差单位为微米"><rect width="660" height="178" fill="#f3f7f8"/>'
    )

    def label(x, y, txt, color="#15304B", font=13):
        return f'<text x="{x}" y="{y}" text-anchor="middle" font-size="{font}" font-weight="600" paint-order="stroke" stroke="#f3f7f8" stroke-width="2.4" fill="{color}">{txt}</text>'

    sc, zero = (0.94, 79) if t == 3 else (0.75, 94)
    s += f'<path d="M7 {zero} H653" stroke="#8497a4" stroke-dasharray="6 3"/>' + label(
        12, zero - 6, "0"
    )

    def band(x, w, i, l, h):
        y = zero - h * sc
        color = colors[i]
        return (
            f'<rect x="{x}" y="{y}" width="{w}" height="{(h - l) * sc}" fill="{color}" fill-opacity="0.18" stroke="{color}" stroke-width="1.8"/>'
            + label(x + w + 19, y + 4, pm(h), color, 12)
            + label(x + w + 19, zero - l * sc + 4, pm(l), color, 12)
        )

    if t == 3:
        for n, (k, l, h, tag) in enumerate(x13):
            x = 43 + n * 161
            s += band(x, 73, k, l, h) + label(x + 36, 166, tag, colors[k], 14)
    else:
        for n, g in enumerate(x14):
            x = n * 216 + 24
            for i, (l, h) in enumerate(g):
                s += band(x + i * 67, 27, i, l, h)
            s += label(x + 87, 168, ["φ50　间隙", "φ25　过盈", "φ80　过渡"][n], font=14)
            if n:
                s += f'<path d="M{x - 13} 8v162" stroke="#c2d2da"/>'
    return s + "</svg>"


def arrange(src, sections):
    sets = {}

    def add(file):
        if not (src / (file + ".md")).exists():
            return []
        entries = (src / (file + ".md")).read_text(encoding="utf-8-sig").strip()
        r = [b.strip() for b in re.split(r"(?m)(?=^## )", entries) if b.strip()]
        return r

    def ch(b):
        return int(re.search(r"第\s*(\d+)\s*章", b.splitlines()[0])[1])

    first = sections["04"]
    for k in range(1, 9):
        sets[k] = [e for e in first if ch(e) == k]
    a, b, c, d = add("extended")
    b = b.replace("DRAW13", bands1(3)).replace("DRAW14", bands1(4))
    sets[1] = [a, b, *sets[1]]
    sets[2].insert(0, c)
    sets[6].append(d)
    for k in (1, 2):
        sets[k][3 if k == 1 else 2 : 3 if k == 1 else 2] = [e for e in add("more12") if ch(e) == k]
    for k in (3, 4, 5):
        ex = [e for e in add("more345") if ch(e) == k]
        if k == 3 and ex:
            sets[k] = [ex[0], sets[k][0], *ex[1:], *sets[k][1:]]
        elif k == 5:
            sets[k] = ex + sets[k]
        else:
            sets[k].extend(ex)
    for k in (6, 7):
        ex = [e for e in add("more67") if ch(e) == k]
        sets[k][1:1] = ex
    sections["04"] = [b for k in sets for b in sets[k]]

    def r(k):
        start = sum(len(sets[x]) for x in range(1, k)) + 1
        stop = start + len(sets[k]) - 1
        return (start, stop) if stop != start else (start,)

    return [()] + [r(k) for k in range(1, 9)]
