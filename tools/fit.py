import json

# Dmax, IT6, IT7, es_f, es_g, ei_k, ei_m, ei_n, ei_p, ei_s
data = [
    [6, 8, 12, -10, -4, 1, 4, 8, 12, 19],
    [10, 9, 15, -13, -5, 1, 6, 10, 15, 23],
    [18, 11, 18, -16, -6, 1, 7, 12, 18, 28],
    [30, 13, 21, -20, -7, 2, 8, 15, 22, 35],
    [50, 16, 25, -25, -9, 2, 9, 17, 26, 43],
    [65, 19, 30, -30, -10, 2, 11, 20, 32, 53],
    [80, 19, 30, -30, -10, 2, 11, 20, 32, 59],
    [100, 22, 35, -36, -12, 3, 13, 23, 37, 71],
    [120, 22, 35, -36, -12, 3, 13, 23, 37, 79],
    [140, 25, 40, -43, -14, 3, 15, 27, 43, 92],
    [160, 25, 40, -43, -14, 3, 15, 27, 43, 100],
    [180, 25, 40, -43, -14, 3, 15, 27, 43, 108],
]


def pm(v):
    return ("+" if v > 0 else "") + str(v).replace("-", "−")


def chart():
    s = [
        '<svg width="100%" viewBox="0 0 660 190" xmlns="http://www.w3.org/2000/svg" style="display:block" role="img" aria-label="直径 30 毫米，H7 分别与 g6、m6、s6 组成的三类配合，统一纵向刻度"><rect width="660" height="190" fill="#f4f8fa"/>'
    ]

    def tx(x, y, text, size=13, c="#163654", wt=500):
        return f'<text x="{x}" y="{y}" text-anchor="middle" font-size="{size}" font-weight="{wt}" fill="{c}">{text}</text>'

    def line(x, y, x2, y2, c, w=1):
        return f'<path d="M{x} {y} L{x2} {y2}" stroke="{c}" stroke-width="{w}"/>'

    def y(v):
        return 108 - 1.6 * v

    for i, (code, low, high, name) in enumerate(
        [("g6", -20, -7, "间隙"), ("m6", 8, 21, "过渡"), ("s6", 35, 48, "过盈")]
    ):
        x = 220 * i
        if i:
            s.append(line(x, 10, x, 180, "#d2dde5"))
        s.append(line(x + 12, 108, x + 85, 108, "#567182"))
        s.append(line(x + 116, 108, x + 208, 108, "#567182"))
        s.append(tx(x + 22, 104, "0", 10))
        for start, lo, hi, color, label in [
            (x + 40, 0, 21, "#007C78", "H7"),
            (x + 128, low, high, "#BA4B22", code),
        ]:
            s.append(
                f'<rect x="{start}" y="{y(hi)}" width="43" height="{y(lo) - y(hi)}" fill="{color}" opacity=".16"/>'
            )
            for v in (lo, hi):
                s.append(line(start, y(v), start + 43, y(v), color, 2))
                s.append(tx(start + 60, y(v) + 4, pm(v), 12, color, 600))
            s.append(tx(start + 21, 101 if hi < 0 else y(hi) - 7, label, 13, color, 700))
        s.append(tx(x + 110, 174, f"{name}　[{pm(-high)}, {pm(21 - low)}] μm", 14, "#15304B", 700))
    return "".join(s) + "</svg>"


def supplement():
    a = """## 速查页　基孔制 H7 与八种 6 级轴

依据教材表 1.4、1.6、1.7（书页 18、22–25）。适用范围 3 ＜ D ≤ 180 mm，表内偏差与公差单位均为 μm。为便于查 s6，部分主尺寸段拆成了小段。

| D / mm | IT6 | IT7 | f · es | g · es | k · ei | m · ei | n · ei | p · ei | s · ei |
|:--|--:|--:|--:|--:|--:|--:|--:|--:|--:|
"""
    last = 3
    for row in data:
        a += (
            f"| ({last}, {row[0]}] | "
            + " | ".join(map(str, row[1:3]))
            + " | "
            + " | ".join(map(pm, row[3:]))
            + " |\n"
        )
        last = row[0]
    a += """
### 补齐两个端点，再做孔减轴

**孔 H7** 的区间为 [0, IT7]。**轴 f6、g6、h6** 用上偏差，区间为 [es − IT6, es]，其中 h6 的 es 恒为 0。**其余五种轴** 用下偏差，区间为 [ei, ei + IT6]。

**示例**　φ30 H7/m6 落在 (18, 30]。孔为 [0, +21]，轴为 [+8, +21]。差值最小为 0 − 21 = −21，最大为 21 − 8 = +13，跨度 34 = 21 + 13 μm。

### 固定 φ30 H7，观察更换轴后的结果

"""
    return (
        a
        + chart()
        + "\n\n上图各组的水平线均为零线。方括号是孔减轴的范围，负值表示过盈。蓝绿色为孔，橙色为轴。"
    )


def widget():
    return (
        """<dialog id="calc"><div class="popbar"><h2>孔轴配合计算</h2><button id="closecal" aria-label="关闭计算器">关闭 ×</button></div>
 <p>按表 1.4、1.6、1.7 选取基本偏差。公称尺寸须大于 3 mm 且不超过 180 mm。</p>
 <div class="fields"><label>公称尺寸 D / mm<input id="diam" type="number" value="30" min="3.000001" max="180" step="any"></label>
 <label>基准孔<input value="H7" disabled></label>
 <label>轴公差带<select id="shaft">"""
        + "".join(
            "<option " + ("selected" if x == "m" else "") + ">" + x + "6</option>"
            for x in "fghkmnps"
        )
        + """</select></label></div>
 <div id="fresult" aria-live="polite"></div>
 <p class="muted">表内均按左开右闭取值。试把 30 改为 30.1，比较两次结果。这里计算的是公差带极限组合，单件的装配结果还取决于实测尺寸。</p>
 </dialog><script>const rows="""
        + json.dumps(data)
        + """;</script>"""
    )
