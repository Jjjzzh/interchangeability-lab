const $ = byId;
const icon = (name, cl = "") =>
  '<svg class="ic ' +
  cl +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  ico[name] +
  "</svg>";
const esc = (v) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const brand =
  '<button class="brand" onclick="root(0)"><span class="logo">' +
  icon("Cog") +
  "</span>互换性研习室</button>";
const navs = ["学习", "资料库", "练习", "工具箱", "收藏"],
  ni = ["House", "LibraryBig", "ClipboardCheck", "Calculator", "Bookmark"];
const color = [
  "#6a35ff",
  "#2158ff",
  "#ff631a",
  "#8a2eff",
  "#00a77c",
  "#086adc",
  "#eb356d",
  "#ff560b",
  "#00a2c2",
];
const pack = [
    "章节讲义",
    "冲刺自测",
    "公式速查",
    "课件例题",
    "教材习题",
    "模拟卷",
    "参考答案",
    "使用指南",
  ],
  keys = ["01", "02", "03", "04", "04b", "05", "05a", "00"];
const chapters = [
  "绪论",
  "极限与配合",
  "技术测量基础",
  "几何公差",
  "表面粗糙度",
  "光滑极限量规",
  "常用接合件",
  "圆柱齿轮传动",
  "尺寸链",
];
const desc = [
  "互换性分类与工程意义",
  "极限尺寸、偏差与基准制",
  "重复测量与验收极限",
  "公差框格、实体边界与检测",
  "参数选用与图样标注",
  "通规、止规与磨损极限",
  "教材补充 · 轴承、键与螺纹",
  "精度指标与齿侧间隙",
  "极值法、统计法与镀层",
];
const chaptersIcons = [
  "BookOpen",
  "Ruler",
  "ChartNoAxesCombined",
  "Crosshair",
  "Layers3",
  "Gauge",
  "Wrench",
  "Cog",
  "Waypoints",
];
const pagesByCh = [
  [4, 33],
  [5, 6, 22, 23, 32, 34, 35, 50, 51, 59, 60, 61, 62, 63, 64],
  [7, 8, 24, 25, 36, 37, 38, 52, 65, 66, 67],
  [9, 10, 11, 26, 27, 39, 40, 41, 53, 54, 55, 68, 69, 70, 71, 72],
  [12, 28, 42, 43, 56, 73, 74],
  [13, 29, 44, 45, 75, 76],
  [77, 78, 79],
  [14, 30, 46, 80, 81, 82],
  [15, 16, 31, 47, 48, 49, 57, 83, 84],
];
const groups = [0, 1, 2, 3, 4, 5, 7, 8],
  all = db.slice(2).map((x) => x.num);
const grp = (n) => keys.indexOf(db[n].key);
const label = (n) => pack[grp(n)];
const part = (c) => (c ? "第 " + c + " 章" : "绪论");
const ch = (n) => pagesByCh.findIndex((a) => a.includes(n));
const clean = (n) =>
  db[n].title.replace(/^(第 \d 章|绪论|模拟卷|参考答案|章课件补充 \d)　/, "");
const storage = "hxstudy-1.0";
let ss = {
    read: [],
    fav: [],
    errors: [],
    all: {},
    day: "",
    today: [],
    last: 0,
    fs: 16,
    tests: [],
    notes: {},
    quiz: null,
    exam: null,
  },
  persist = true;
try {
  Object.assign(ss, JSON.parse(localStorage.getItem(storage) || "{}"));
} catch (e) {
  persist = false;
}
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(ss));
  } catch (e) {
    persist = false;
  }
}
function today() {
  const now = new Date(),
    stamp = now.getFullYear() + "-" + now.getMonth() + "-" + now.getDate();
  if (ss.day !== stamp) {
    ss.day = stamp;
    ss.today = [];
    save();
  }
}
today();
let view = ["home"],
  stack = [],
  active = 0,
  toastID,
  clockID;
function toast(m) {
  $("toast").textContent = m;
  $("toast").style.opacity = 1;
  clearTimeout(toastID);
  toastID = setTimeout(() => ($("toast").style.opacity = 0), 1950);
}
function swap(a, v) {
  const i = a.indexOf(v);
  if (i < 0) a.push(v);
  else a.splice(i, 1);
  save();
  return i < 0;
}
const count = (arr, a = ss.read) => arr.filter((x) => a.includes(x)).length;
const btn = (fn, t, i = "", cl = "") =>
  '<button class="act ' +
  cl +
  '" onclick="' +
  fn +
  '">' +
  (i ? icon(i) : "") +
  t +
  "</button>";
const smallbtn = (fn, i, t, on = false) =>
  '<button aria-label="' +
  t +
  '" title="' +
  t +
  '" class="icon ' +
  (on ? "on" : "") +
  '" onclick="' +
  fn +
  '">' +
  icon(i, on ? "fill" : "") +
  "</button>";
const link = (fn, t) =>
  '<button class="link" onclick="' +
  fn +
  '">' +
  t +
  icon("ChevronRight") +
  "</button>";
const badge = (i, k, soft = false) =>
  '<span class="badge ' +
  (soft ? "soft" : "") +
  '" style="--c:' +
  color[k] +
  ";--t:" +
  color[k] +
  '12">' +
  icon(i) +
  "</span>";
const sect = (t, tail = "") =>
  '<div class="sect"><span>' + t + "</span>" + tail + "</div>";
const progress = (p) =>
  '<div class="track"><div style="width:' +
  Math.min(100, p) +
  '%"></div></div>';
const title = (t, b = "", back = true) =>
  '<div class="head">' +
  (back
    ? smallbtn("back()", "ChevronLeft", "返回")
    : view[0] === "home"
      ? brand
      : "") +
  "<h1>" +
  t +
  "</h1>" +
  b +
  "</div>";
const srch =
  '<button class="row searchBtn" onclick="go(\'search\')" aria-label="搜索资料">' +
  icon("Search") +
  "<span>搜索知识点、题号、公式</span></button>";
function tabs(items, sel, fn) {
  return (
    '<div class="tags">' +
    items
      .map(
        (v, i) =>
          '<button onclick="' +
          fn +
          "(" +
          i +
          ')" class="chip ' +
          (sel === i ? "on" : "") +
          '">' +
          v +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function render(ys = 0) {
  clearInterval(clockID);
  hide();
  today();
  syncLink();
  const [v, a, b] = view;
  let nav = navs
    .map(
      (t, i) =>
        '<button class="navbtn ' +
        (active === i ? "on" : "") +
        '" onclick="root(' +
        i +
        ')">' +
        icon(ni[i]) +
        t +
        "</button>",
    )
    .join("");
  $("tabs").innerHTML = nav;
  $("rail").innerHTML =
    brand +
    nav +
    '<div class="railbot"><b>互换性与技术测量基础</b><small>课件版　·　离线可用</small></div>';
  let body = {
    home,
    lib,
    chapter,
    reader,
    search,
    star,
    play,
    quiz,
    tools,
    exam,
    report,
  }[v](a, b);
  $("main").innerHTML = '<div class="page">' + body + "</div>";
  const tg = document.querySelector(".chip.on");
  if (tg)
    tg.parentNode.scrollLeft = Math.max(
      0,
      tg.offsetLeft - tg.parentNode.offsetLeft - $("main").clientWidth * 0.28,
    );
  if (v === "tools") compute(a);
  document.querySelectorAll(".reader .scroll").forEach((el) => {
    const pic = el.querySelector("svg");
    if (pic)
      el.insertAdjacentHTML(
        "afterend",
        '<button class="scrollcue" onclick="zoomPic(this.previousElementSibling.querySelector(\'svg\'))">' +
          icon("Maximize2") +
          "放大图纸</button>",
      );
    else if (el.scrollWidth > el.clientWidth + 2)
      el.insertAdjacentHTML(
        "afterend",
        '<div class="scrollcue">' +
          icon("MoveRight") +
          "左右滑动查看全表</div>",
      );
  });
  if (v === "search") {
    filterSearch(a || "");
    if (!a) $("find").focus();
  }
  if (ss.exam && !ss.exam.over) {
    tick();
    clockID = setInterval(tick, 1000);
  }
  window.scrollTo(0, ys);
}
function root(i) {
  active = i;
  stack = [];
  view = [["home"], ["lib", 0], ["play"], ["tools", 0], ["star"]][i];
  render();
}
function go(...args) {
  stack.push([view, window.scrollY, active]);
  view = args;
  render();
}
function replace(...args) {
  view = args;
  render();
}
function back() {
  if (!$("sheet").hidden) {
    hide();
    return true;
  }
  if (stack.length) {
    let r = stack.pop();
    view = r[0];
    active = r[2];
    render(r[1]);
    return true;
  }
  if (view[0] !== "home") {
    root(0);
    return true;
  }
  return false;
}
window.appBack = back;
function hide() {
  $("sheet").hidden = true;
  $("sheet").innerHTML = "";
  document.body.style.overflow = "";
}
function sheet(s) {
  $("sheet").innerHTML = s;
  $("sheet").hidden = false;
  document.body.style.overflow = "hidden";
}
$("sheet").onclick = (e) => {
  if (e.target === $("sheet")) hide();
};
function ask(t, d, fn) {
  sheet(
    '<div class="over"><h3>' +
      t +
      '</h3><p class="small" style="margin:14px 0 22px">' +
      d +
      '</p><div class="row">' +
      btn("hide()", "取消", "", "pale grow") +
      btn(fn, "确认", "", "grow") +
      "</div></div>",
  );
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") back();
});
document.addEventListener("click", (e) => {
  const jump = e.target.closest('a[href^="#page-"]');
  if (jump) {
    e.preventDefault();
    const n = Number(jump.hash.slice(6));
    if (n === 1) root(0);
    else go("reader", n);
    return;
  }
  const svg = e.target.closest(".reader .scroll svg");
  if (svg) zoomPic(svg);
});
function zoomPic(svg) {
  sheet(
    smallbtn("hide()", "X", "关闭大图") +
      '<div class="zoom">' +
      svg.outerHTML +
      "</div>",
  );
}
function chapterRow(c) {
  let a = pagesByCh[c],
    done = count(a);
  return (
    '<button class="rline" onclick="go(\'chapter\',' +
    c +
    ')">' +
    badge(chaptersIcons[c], c, true) +
    '<span class="grow"><b>' +
    (c ? "第 " + c + " 章　" : "") +
    chapters[c] +
    '</b><span class="desc">' +
    desc[c] +
    "</span></span>" +
    (done === a.length
      ? '<span class="done">' + icon("CheckCheck") + "</span>"
      : done
        ? '<small class="desc">' + done + "/" + a.length + "</small>"
        : "") +
    icon("ChevronRight") +
    "</button>"
  );
}
function home() {
  let n = ss.last || 5,
    idx = ch(n),
    name = idx >= 0 ? chapters[idx] : label(n),
    prog = Math.min(8, ss.today.length),
    total = count(all);
  let banner =
    '<div class="hero">' +
    $("machine").innerHTML +
    '<div class="herotext"><span class="tag">' +
    icon("Zap") +
    (ss.last ? "继续学习" : "第 1 章　·　章节讲义") +
    "</span><h2>" +
    name +
    "</h2><p>" +
    (ss.last ? label(n) + "　/　第 " + n + " 页" : "孔轴公差与配合选择") +
    '</p><button class="act lime" onclick="go(\'reader\',' +
    n +
    ')">' +
    (ss.last ? "回到上次进度" : "开始学习") +
    icon("ArrowRight") +
    "</button></div></div>";
  let daily =
    '<div class="daily card">' +
    sect("每日练习", icon("Target")) +
    '<div class="row"><div class="ring" style="--progress:' +
    prog * 12.5 +
    '%"><span>' +
    prog +
    '/8</span></div><div class="grow"><b>' +
    (prog === 8 ? "今日目标已达成" : "全章混合练习") +
    '</b><p class="small">每次 8 题，答后看解析</p></div></div>' +
    btn("startQuiz(-1)", ss.quiz ? "继续答题" : "开始答题", "Play") +
    "</div>";
  let shortcuts = [
    ["BookOpen", 1, "章节讲义", "13 页知识梳理", 0],
    ["Sigma", 3, "公式速查", "公式与查表", 2],
    ["PencilLine", 2, "例题详解", "25 页课件题", 3],
    ["Zap", 4, "冲刺自测", "5 页限时练习", 1],
  ]
    .map(
      ([i, c, t, d, k]) =>
        '<button class="shortcut" onclick="openLib(' +
        k +
        ')">' +
        badge(i, c) +
        "<span><b>" +
        t +
        "</b><small>" +
        d +
        "</small></span></button>",
    )
    .join("");
  let stats =
    '<div class="column"><div class="card"><h2>学习进度</h2><div class="stat"><div><b>' +
    total +
    "</b>已读页数</div><div><b>" +
    Object.keys(ss.all).length +
    "</b>已练题数</div><div><b>" +
    ss.errors.length +
    "</b>错题</div></div>" +
    progress((total * 100) / all.length) +
    btn("startQuiz(-2)", "复习错题", "RotateCcw", "pale") +
    '</div><div class="info card"><h2>期末模拟卷</h2><p class="small">19 小题　·　100 分　·　90 分钟</p>' +
    btn("startExam()", examTitle(), "Timer") +
    '</div><div class="card"><h2>课件核对</h2><p class="small" style="margin:12px 0">配合代号、单位和镀铬尺寸等易混数据集中说明。</p>' +
    link("go('reader',3)", "查看勘误") +
    "</div></div>";
  let mobile =
    '<button class="mobile rline card" style="margin:22px 0 0" onclick="startQuiz(-1)">' +
    badge("Target", 1, true) +
    '<span class="grow"><b>每日练习</b><span class="desc">今日已练 ' +
    ss.today.length +
    ' 题，目标 8 题</span></span><span class="link">' +
    (ss.quiz ? "继续答题" : "开始答题") +
    icon("ChevronRight") +
    "</span></button>";
  return (
    title(
      "学习首页",
      srch +
        (hosted
          ? '<button class="dlopen" onclick="downloads()" aria-label="下载与项目"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>下载</button>'
          : smallbtn("root(4)", "Bookmark", "我的收藏")),
      false,
    ) +
    '<div class="split">' +
    banner +
    daily +
    '</div><div class="shortcuts">' +
    shortcuts +
    "</div>" +
    mobile +
    '<div class="split"><div>' +
    sect("章节目录", link("root(1)", "全部资料")) +
    '<div class="list">' +
    groups.map(chapterRow).join("") +
    "</div></div>" +
    stats +
    "</div>" +
    (persist
      ? ""
      : '<p class="warning">当前环境无法持久保存进度，请允许本地存储。</p>')
  );
}
function openLib(k) {
  stack.push([view, window.scrollY, active]);
  view = ["lib", k];
  active = 1;
  render();
}
function line(n) {
  let c = ch(n);
  return (
    '<button class="rline" onclick="go(\'reader\',' +
    n +
    ')"><span class="num">' +
    String(n).padStart(2, "0") +
    '</span><span class="grow"><b>' +
    esc(clean(n)) +
    '</b><span class="desc">' +
    (c >= 0 ? part(c) + "　·　" : "") +
    label(n) +
    "</span></span>" +
    (ss.read.includes(n)
      ? '<span class="done">' + icon("CircleCheck") + "</span>"
      : "") +
    icon("ChevronRight") +
    "</button>"
  );
}
function listing(a) {
  return '<div class="list">' + a.map(line).join("") + "</div>";
}
function changeLib(i) {
  replace("lib", i);
}
function lib(i = 0) {
  let a = all.filter((n) => grp(n) === i);
  return (
    title("资料库", srch, stack.length > 0) +
    '<div class="width">' +
    tabs(pack, i, "changeLib") +
    sect(pack[i], "<small>共 " + a.length + " 页</small>") +
    (i === 5
      ? '<div class="row card" style="margin-bottom:18px"><span class="grow">90 分钟　·　100 分</span>' +
        btn("startExam()", examTitle(), "Timer") +
        "</div>"
      : "") +
    listing(a) +
    "</div>"
  );
}
function chapter(c) {
  let arr = pagesByCh[c],
    done = count(arr);
  return (
    title(c ? part(c) : "绪论", srch) +
    '<div class="width"><section class="card"><div class="row">' +
    badge(chaptersIcons[c], c) +
    '<div class="grow"><h2>' +
    chapters[c] +
    '</h2><p class="small">' +
    desc[c] +
    '</p></div></div><p class="small" style="margin:20px 0 8px">已读 ' +
    done +
    " / " +
    arr.length +
    " 页</p>" +
    progress((done * 100) / arr.length) +
    '<div class="row" style="margin-top:22px">' +
    btn(
      "go('reader'," + (arr.find((n) => !ss.read.includes(n)) || arr[0]) + ")",
      done ? "继续学习" : "开始学习",
      "BookOpen",
      "grow",
    ) +
    btn("startQuiz(" + c + ")", "练习 4 题", "Zap", "pale grow") +
    "</div></section>" +
    [0, 2, 3, 4]
      .map((g) => {
        let sel = arr.filter((n) => grp(n) === g);
        return sel.length ? sect(pack[g]) + listing(sel) : "";
      })
      .join("") +
    "</div>"
  );
}
function reader(n) {
  if (!ss.read.includes(n)) ss.read.push(n);
  ss.last = n;
  save();
  const fav = ss.fav.includes(n),
    obj = db[n];
  let a = all,
    prev = stack[stack.length - 1];
  if (prev && prev[0][0] === "chapter") a = pagesByCh[prev[0][1]];
  let i = a.indexOf(n);
  let next =
    i < a.length - 1
      ? btn(
          "replace('reader'," + a[i + 1] + ")",
          n === 88 ? "看答案" : "下一页",
          "ArrowRight",
        )
      : btn("back()", "返回", "ListChecks");
  return (
    title(
      label(n) + " · " + n,
      '<button class="icon" aria-label="调整字号" onclick="font()">Aa</button>' +
        smallbtn(
          "fav(" + n + ")",
          "Bookmark",
          fav ? "取消收藏" : "收藏本页",
          fav,
        ),
    ) +
    '<div class="width"><div class="reader" style="font-size:' +
    ss.fs +
    'px">' +
    obj.html +
    '</div><div class="row bottoms">' +
    (i > 0
      ? btn("replace('reader'," + a[i - 1] + ")", "上一页", "ArrowLeft", "pale")
      : "") +
    link("openLib(" + grp(n) + ")", "本册目录") +
    next +
    "</div></div>"
  );
}
function fav(n) {
  let status = swap(ss.fav, n);
  let b = document.querySelector(".head .icon:last-child");
  b.classList.toggle("on", status);
  b.setAttribute("aria-label", status ? "取消收藏" : "收藏本页");
  b.title = status ? "取消收藏" : "收藏本页";
  b.innerHTML = icon("Bookmark", status ? "fill" : "");
  toast(status ? "已加入收藏" : "已取消收藏");
}
function font() {
  ss.fs = ss.fs === 16 ? 18 : ss.fs === 18 ? 20 : 16;
  save();
  document.querySelector(".reader").style.fontSize = ss.fs + "px";
  toast("正文字号 " + ss.fs);
}
function star() {
  return (
    title("我的收藏", srch, false) +
    '<div class="width">' +
    (ss.fav.length
      ? listing(ss.fav.slice().reverse())
      : '<div class="card"><h2>还没有收藏</h2><p class="small" style="margin:12px 0 22px">阅读时点击右上角书签，把常查的公式或错题解析留在这里。</p>' +
        btn("root(1)", "浏览资料", "LibraryBig") +
        "</div>") +
    sect("错题回顾", "<small>" + ss.errors.length + " 题</small>") +
    (ss.errors.length
      ? btn("startQuiz(-2)", "重做错题", "RefreshCw")
      : '<p class="small">答错的单选题会自动收录，重新答对后移出。</p>') +
    "</div>"
  );
}
let texts;
function search(q = "") {
  return (
    title("搜索资料") +
    '<div class="width"><input type="search" id="find" autocomplete="off" placeholder="输入题号、公式、关键词或页码" oninput="filterSearch(this.value)" value="' +
    esc(q) +
    '"><div id="found"></div></div>'
  );
}
const norm = (s) => s.replace(/[\s　]/g, "").toLowerCase();
function filterSearch(q) {
  if (!texts) texts = all.map((n) => norm(db[n].html.replace(/<[^>]*>/g, "")));
  view[1] = q;
  let sel = all.filter((n, i) => n === +q || texts[i].includes(norm(q)));
  if (!q) {
    $("found").innerHTML =
      sect("常用关键词") +
      '<div class="row wrap">' +
      ["H7", "泰勒原则", "包容要求", "3.9", "尺寸链", "镀铬", "粗糙度"]
        .map(
          (x) =>
            "<button class=\"chip\" onclick=\"replace('search','" +
            x +
            "')\">" +
            x +
            "</button>",
        )
        .join("") +
      "</div>";
    return;
  }
  $("found").innerHTML = sect("找到 " + sel.length + " 页") + listing(sel);
}
