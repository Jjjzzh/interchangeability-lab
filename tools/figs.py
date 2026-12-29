navy, teal, rust, grey = "#183854", "#007775", "#ab441f", "#778f9e"


def fg(h, alt, s):
    return f'<svg width="100%" viewBox="0 0 660 {h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{alt}"><rect width="660" height="{h}" fill="#f3f7fa"/>{s}</svg>'


def path(p, c=navy, w=1.6):
    return f'<path d="{p}" fill="none" stroke="{c}" stroke-width="{w}"/>'


def box(x, y, w, h, c):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" fill-opacity="0.13" stroke="{c}" stroke-width="1.6"/>'


def lab(x, y, s, c=navy, z=15):
    return f'<text x="{x}" y="{y}" font-size="{z}" fill="{c}" font-weight="600" text-anchor="middle">{s}</text>'


def arrow(a, b, y, cap, c=teal, below=False):
    sign = 1 if a < b else -1
    return path(f"M{a},{y}H{b}m{-9 * sign},-4.5l{9 * sign},4.5l{-9 * sign},4.5", c, 2.1) + lab(
        (a + b) / 2, y + (-8 if not below else 22), cap, c
    )


def gauge():
    s = path("M18 150H637 M60 18H464 M60 162H460", grey, 1)
    s += (
        box(103, 18, 110, 144, navy)
        + box(279, 29.2, 86, 14.4, teal)
        + box(279, 147.6, 86, 14.4, rust)
    )
    s += (
        lab(49, 23, "+33")
        + lab(33, 145, "0")
        + lab(49, 168, "−3")
        + lab(158, 91, "轴 φ80")
        + lab(158, 115, "36 μm", navy, 14)
    )
    s += path("M365 29.2h30l14 -7h55M365 43.6h33l12 9h54M365 147.6h30l16 -16h53", grey, 1.2)
    s += (
        lab(549, 27, "通规上端  +30.2", teal)
        + lab(549, 58, "通规下端  +26.6", teal)
        + lab(549, 137, "止规上端  +0.6", rust)
        + lab(549, 167, "止规下端  −3", rust)
    )
    s += lab(419, 93, "通规中心　+28.4 μm", teal, 16) + path("M322 44V87H335", teal)
    return fg(182, "以工件零线为基准的轴用工作量规公差带，单位微米", s)


def key():
    s = path("M36 22V100M188 20V145M442 59V100M620 65V148", grey, 1)
    s += (
        arrow(188, 36, 37, "A₁ / 2　减环", rust)
        + arrow(36, 442, 84, "A₂　增环")
        + arrow(442, 620, 84, "A₃ / 2　增环")
        + arrow(620, 188, 134, "A₄　封闭环", navy)
    )
    return fg(152, "回路沿 A₄ 向左、A₁ 的一半向左、A₂ 向右、A₃ 的一半向右，示意非等比", s)


def gear():
    s = path(
        "M25 17V97 M635 17V97 M121 57V101 M390 57V101 M474 57V101 M545 57V101", grey, 1
    ) + arrow(25, 635, 36, "A₁　增环")
    for x, y, v in [(25, 121, 2), (121, 390, 3), (390, 474, 0), (474, 545, 4), (545, 635, 5)]:
        s += arrow(y, x, 76, "A" + chr(8320 + v) if v else "A₀ 间隙", rust if v else navy, True)
    return fg(114, "轴向尺寸链，间隙示意放大，四个减环和间隙组成总长", s)


def plate():
    s = ""
    for x, t, y in [(0, "轴外表面", True), (334, "孔内壁", False)]:
        s += lab(x + 161, 24, t) + box(x + 49, 46, 32, 56, teal) + box(x + 236, 46, 32, 56, teal)
        if y:
            s += box(x + 81, 46, 155, 56, navy)
        else:
            s += box(x + 16, 46, 33, 56, navy) + box(x + 268, 46, 33, 56, navy)
        s += (
            lab(x + 65, 79, "t", teal)
            + lab(x + 252, 79, "t", teal)
            + lab(x + 158, 79, "实体" if y else "孔腔")
        )
        s += lab(
            x + 158, 132, "镀后轴径 = 镀前轴径 + 2t" if y else "镀后孔径 = 镀前孔径 − 2t", rust
        )
    return fg(
        150, "镀层位于轴外、孔内，直径变化为单边厚度的两倍", s + path("M329 14V137", "#bed3dc", 1)
    )


def figs(md):
    for f in [plate, gauge, gear, key, dynamic]:
        md = md.replace("@@" + f.__name__ + "@@", f())
    return md


def dynamic():
    s = ""
    for i, (t, l, r, a, b) in enumerate(
        [
            ("a　独立", "19.99", "20.03", 1, 1),
            ("b　包容", "19.99", "20.03", 0, 4),
            ("c　最大实体", "20.00", "20.05", 2, 7),
        ]
    ):
        x = 34 + i * 220
        y1 = 114 - 10 * a
        y2 = 114 - 10 * b
        s += lab(x + 77, 22, t) + path(f"M{x} 28V114H{x + 164}", grey)
        s += (
            f'<path d="M{x} 114V{y1}L{x + 144} {y2}V114Z" fill="{teal}" fill-opacity=".13"/>'
            + path(f"M{x} {y1}L{x + 144} {y2}", teal, 2.3)
        )
        s += (
            lab(x, 134, l, navy, 12)
            + lab(x + 144, 134, r, navy, 12)
            + lab(x + 1, y1 - 7, ("%g" % (a / 100)), teal, 13)
            + lab(x + 144, y2 - 7, "%g" % (b / 100), teal, 13)
        )
    return fg(146, "三幅直线度允许区域，横坐标为孔径，纵坐标为允许误差，单位毫米", s)
