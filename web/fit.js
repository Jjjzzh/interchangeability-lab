const byId = (id) => document.getElementById(id);
const pm = (x) => (x > 0 ? "+" : "") + String(x).replace("-", "−");

function solve() {
  const diameter = Number(byId("diam").value),
    shaft = byId("shaft").value;
  const res = byId("fresult");
  if (!(diameter > 3 && diameter <= 180)) {
    res.innerHTML = '<p class="warning">请输入大于 3 且不超过 180 的尺寸。</p>';
    return;
  }
  let index = rows.findIndex((row) => diameter <= row[0]);
  const [upper, width, hole, f, g, k, m, n, p, s] = rows[index];
  let lower = index ? rows[index - 1][0] : 3;
  const lo = { f: f - width, g: g - width, h: -width, k, m, n, p, s }[shaft[0]],
    hi = lo + width;
  let low = hi === 0 ? 0 : -hi,
    high = hole - lo,
    fit = low >= 0 ? "间隙配合" : high <= 0 ? "过盈配合" : "过渡配合";
  let y = (v) =>
    37 +
    ((Math.max(hi, hole) - v) / (Math.max(hi, hole) - Math.min(lo, 0))) * 144;
  let mm = (v) =>
    (diameter + v / 1000)
      .toFixed(6)
      .replace(/(\.\d{3})0+$/, "$1")
      .replace(/(\.\d{3}\d*?[1-9])0+$/, "$1");
  function band(x, lo, hi, c, title) {
    return (
      '<g fill="' +
      c +
      '"><rect x="' +
      x +
      '" y="' +
      y(hi) +
      '" width="80" height="' +
      (y(lo) - y(hi)) +
      '" fill-opacity=".15" stroke="' +
      c +
      '" stroke-width="1.5"/><text text-anchor="middle" x="' +
      (x + 40) +
      '" y="' +
      (y(hi) - 9) +
      '" font-weight="bold">' +
      title +
      '</text><text x="' +
      (x + 88) +
      '" y="' +
      (y(hi) + 5) +
      '">' +
      pm(hi) +
      '</text><text x="' +
      (x + 88) +
      '" y="' +
      (y(lo) + 5) +
      '">' +
      pm(lo) +
      "</text></g>"
    );
  }
  let svg =
    '<svg viewBox="0 0 452 211" role="img" aria-label="孔和轴的极限偏差示意图"><rect width="452" height="211" fill="#f1f6f8"/><path d="M19 ' +
    y(0) +
    ' H434" stroke="#466479" stroke-dasharray="5 3"/><text x="17" y="' +
    (y(0) - 5) +
    '">0</text><text x="405" y="22">μm</text>' +
    band(67, 0, hole, "#2457f5", "孔 H7") +
    band(260, lo, hi, "#f14722", "轴 " + shaft) +
    "</svg>";
  res.innerHTML =
    '<div class="result"><b>' +
    fit +
    "</b><span>孔 − 轴　[" +
    pm(low) +
    ", " +
    pm(high) +
    "] μm</span></div>" +
    svg +
    "<p>取速查页的 (" +
    lower +
    ", " +
    upper +
    "] mm 行。IT7 = " +
    hole +
    " μm，IT6 = " +
    width +
    " μm。</p>" +
    "<table><thead><tr><th>零件</th><th>偏差 / μm</th><th>极限尺寸 / mm</th></tr></thead><tbody><tr><td>孔 H7</td><td>0 ～ +" +
    hole +
    "</td><td>" +
    mm(0) +
    " ～ " +
    mm(hole) +
    "</td></tr><tr><td>轴 " +
    shaft +
    "</td><td>" +
    pm(lo) +
    " ～ " +
    pm(hi) +
    "</td><td>" +
    mm(lo) +
    " ～ " +
    mm(hi) +
    "</td></tr></tbody></table>" +
    "<p>最小差值 = 0 − (" +
    pm(hi) +
    ") = " +
    pm(low) +
    " μm<br>最大差值 = " +
    hole +
    " − (" +
    pm(lo) +
    ") = " +
    pm(high) +
    " μm<br>配合公差 = " +
    pm(high) +
    " − (" +
    pm(low) +
    ") = " +
    (high - low) +
    " μm</p>";
}
