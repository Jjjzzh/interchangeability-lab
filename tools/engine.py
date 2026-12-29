from math import cos, pi, sin


def pt(x, y):
    return "%.2f %.2f" % (x, y)


def ellipse(x, y, r, fill="none", color="none", wid=1):
    return f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * 0.55}" fill="{fill}" stroke="{color}" stroke-width="{wid}"/>'


def grad(k, cs):
    return (
        f'<linearGradient id="{k}">'
        + "".join(
            f'<stop offset="{round(i * 100 / (len(cs) - 1))}%" stop-color="{c}"/>'
            for i, c in enumerate(cs)
        )
        + "</linearGradient>"
    )


def hero():
    g = (
        '<svg aria-hidden="true" viewBox="0 0 370 276" xmlns="http://www.w3.org/2000/svg"><defs>'
        + grad("blue", "#0427a6 #168fff #8fffff #0675f3 #1114aa #15adff #031985".split())
        + grad("ceramic", "#8eb3ff #b7f9ff #f6ffff #a1edff".split())
        + grad("gold", "#ff5326 #ffbb16 #fff05a #ff7927 #fc3623 #ffbb15".split())
        + grad("sun", "#ffad00 #fff553 #ffbc00".split())
        + grad("inner", "#0369fc #0e1e88 #040869 #36daff".split())
        + """<pattern width="18" height="18" id="dotmap" patternUnits="userSpaceOnUse"><circle fill="#fff" opacity=".48" r="1.1" cx="6" cy="6"/></pattern></defs>
 <path d="M0 0H370V276H0Z" fill="url(#dotmap)" opacity=".5"/>
 <g stroke="#ccfcff" fill="none" opacity=".57" stroke-width="1"><ellipse cx="187" cy="146" rx="174" ry="100" stroke-dasharray="4 5"/>
 <path d="M12 252L364 48M12 48L364 252M187 0V274M35 178V45L83 17H131M310 222L344 202V88" stroke-dasharray="6 4"/>
 <path d="M67 208L67 233L160 274M288 197L343 229H368M60 104L24 81V47M245 61L294 32H350"/>
 <circle cx="294" cy="32" r="4" fill="#e4ff74"/><circle cx="67" cy="233" r="3" fill="#fff"/></g>
 <g transform="translate(187,147) rotate(-14)"><ellipse cy="53" rx="117" ry="61" fill="#15057b" opacity=".36"/>"""
    )
    points = []
    for j in range(14):
        for a, r in [
            (-0.50, 105),
            (-0.32, 105),
            (-0.215, 125),
            (-0.16, 129),
            (0.16, 129),
            (0.215, 125),
            (0.32, 105),
        ]:
            u = (j + a + 0.1) * pi / 7
            points.append((r * cos(u), 0.55 * r * sin(u)))
    path = "M" + "L".join(pt(x, y) for x, y in points) + "Z"
    for dy, fill in [(34, "#051891"), (30, "url(#blue)"), (14, "url(#blue)")]:
        g += f'<path transform="translate(0 {dy})" d="{path}" fill="{fill}" stroke="#1032c9" stroke-width="1.4"/>'
    for j, (x, y) in enumerate(points):
        xx, yy = points[(j + 1) % len(points)]
        if xx > x:
            continue
        c = ["#226fff", "#010694", "#109aff", "#4fcfff", "#1030b8", "#101399", "#3585ff"][j % 7]
        g += f'<path d="M{pt(x, y)}L{pt(xx, yy)}v33L{pt(x, y + 33)}Z" fill="url(#blue)" stroke="#1230ad" stroke-width=".6"/><path d="M{pt(x, y)}L{pt(xx, yy)}v33L{pt(x, y + 33)}Z" fill="{c}" opacity=".46"/>'
    g += f'<path d="{path}" fill="url(#ceramic)" stroke="white" stroke-width="2.4"/>'
    g += ellipse(0, 0, 97, "none", "#7196f8", 1.3) + ellipse(0, 0, 90, "none", "#67c9ff", 1.5)
    for i in range(8):
        u = (i + 0.3) * pi / 4
        x = 78 * cos(u)
        y = 78 * 0.55 * sin(u)
        g += ellipse(x, y, 10, "url(#inner)", "#feffff", 1.5)

    def ring(r, y, h, palette, top):
        return (
            f'<path d="M{-r} {y} v{h} a{r} {r * 0.55} 0 0 0 {2 * r} 0 v{-h}Z" fill="url(#{palette})"/>'
            + ellipse(0, y, r, "url(#" + top + ")", "#fff", 1.4)
        )

    g += (
        ring(60, -13, 14, "blue", "ceramic")
        + ring(51, -42, 30, "gold", "sun")
        + ring(45, -72, 30, "blue", "ceramic")
        + ellipse(0, -72, 30, "url(#inner)", "#fff", 2)
        + ellipse(0, -70, 26, "none", "#1387e5")
        + ellipse(0, -72, 39, "none", "#649eff")
    )
    return g + "</g></svg>"
