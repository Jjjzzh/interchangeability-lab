function examTitle() {
  return !ss.exam ? "开始模拟" : ss.exam.over ? "查看评卷" : "继续考试";
}
function play() {
  const list = [
    [-1, "全章混合练习", "每章抽一道，覆盖八个主题", "Zap", 3],
    [-3, "完整题库", "32 道单选，随机排序", "ListChecks", 1],
    [
      -2,
      "错题重练",
      ss.errors.length
        ? "当前 " + ss.errors.length + " 道题，答对后移出"
        : "暂无错题，先做一组练习",
      "RotateCcw",
      2,
    ],
  ];
  return (
    title("练习", srch, false) +
    '<div class="width"><div class="card info"><div class="row"><span class="grow"><h2>期末模拟卷</h2><p class="small">90 分钟　·　100 分　·　19 题</p></span>' +
    icon("Timer") +
    '</div><div class="row wrap" style="margin-top:18px">' +
    btn("startExam()", examTitle(), "Play") +
    (ss.exam && ss.exam.over
      ? btn("askNew()", "再做一次", "RotateCcw", "pale")
      : "") +
    "</div></div>" +
    (ss.quiz
      ? sect("正在练习") +
        '<div class="card row"><span class="grow">' +
        ss.quiz.name +
        "　" +
        (ss.quiz.at + 1) +
        " / " +
        ss.quiz.list.length +
        "</span>" +
        btn("go('quiz')", "继续", "Play") +
        "</div>"
      : "") +
    sect(
      "随堂练习",
      "<small>已练 " + Object.keys(ss.all).length + " / 32 题</small>",
    ) +
    '<div class="list">' +
    list
      .map(
        ([k, t, d, i, c]) =>
          '<button class="rline" onclick="startQuiz(' +
          k +
          ')">' +
          badge(i, c, true) +
          '<span class="grow"><b>' +
          t +
          '</b><span class="desc">' +
          d +
          "</span></span>" +
          icon("ChevronRight") +
          "</button>",
      )
      .join("") +
    "</div>" +
    sect("按章练习") +
    '<div class="list">' +
    groups
      .map(
        (c) =>
          '<button class="rline" onclick="startQuiz(' +
          c +
          ')">' +
          badge(chaptersIcons[c], c, true) +
          '<span class="grow"><b>' +
          chapters[c] +
          '</b></span><small class="desc">4 题</small>' +
          icon("ChevronRight") +
          "</button>",
      )
      .join("") +
    "</div></div>"
  );
}
function mix(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    let t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}
function startQuiz(c, force = false) {
  if (ss.quiz && !force) {
    if (c === ss.quiz.c || (view[0] === "home" && c === -1)) {
      go("quiz");
      return;
    }
    if (c !== -2 || ss.errors.length) {
      ask(
        "换一组练习？",
        "当前练习还未结束。已答题目的记录和错题会保留。",
        "startQuiz(" + c + ",true)",
      );
      return;
    }
  }
  let ids = questions.map((q, i) => i),
    inCh = (k) => mix(ids.filter((i) => questions[i].c === k)),
    list =
      c === -3
        ? mix(ids)
        : c === -2
          ? mix(ss.errors.slice())
          : c >= 0
            ? inCh(c)
            : groups.map((k) => {
                const a = inCh(k),
                  i = a.find((x) => ss.all[x] === undefined);
                return i === undefined ? a[0] : i;
              });
  if (!list.length) {
    toast("目前没有需要重练的错题");
    return;
  }
  ss.quiz = {
    c,
    name:
      c === -3
        ? "完整题库"
        : c === -2
          ? "错题重练"
          : c === -1
            ? "全章混合练习"
            : chapters[c],
    list,
    at: 0,
    ans: [],
  };
  save();
  go("quiz");
}
function quiz() {
  const z = ss.quiz;
  if (!z) return play();
  let id = z.list[z.at],
    q = questions[id],
    a = z.ans[z.at],
    show = a !== undefined,
    correct = q.i === a;
  return (
    title(
      z.name,
      '<b class="clock">' + (z.at + 1) + " / " + z.list.length + "</b>",
    ) +
    '<div class="inset"><div class="card">' +
    progress(((z.at + (show ? 1 : 0)) * 100) / z.list.length) +
    '<div class="row" style="margin-top:24px">' +
    badge(chaptersIcons[q.c], q.c, true) +
    '<span class="grow"><b>' +
    chapters[q.c] +
    '</b><p class="small">单项选择</p></span>' +
    smallbtn("go('reader'," + pagesByCh[q.c][0] + ")", "BookOpen", "本章讲义") +
    '</div><h2 class="qt">' +
    esc(q.q) +
    "</h2>" +
    q.a
      .map(
        (s, i) =>
          '<button class="option ' +
          (show ? (i === q.i ? "ok" : i === a ? "bad" : "") : "") +
          '" onclick="answer(' +
          i +
          ')"><b>' +
          "ABCD"[i] +
          '</b><span class="grow">' +
          esc(s) +
          "</span>" +
          (show && i === q.i
            ? icon("CircleCheck")
            : show && i === a
              ? icon("X")
              : "") +
          "</button>",
      )
      .join("") +
    (show
      ? '<div class="tip"><h3 class="' +
        (correct ? "ok" : "bad") +
        '">' +
        (correct ? "回答正确" : "正确答案为 " + "ABCD"[q.i]) +
        "</h3>" +
        esc(q.why) +
        link(
          "go('reader'," + pagesByCh[q.c][0] + ")",
          esc(q.p) + " · 本章讲义",
        ) +
        '</div><div class="row" style="margin-top:20px">' +
        btn(
          "nextQ()",
          z.at + 1 === z.list.length ? "查看结果" : "下一题",
          "ArrowRight",
          "grow",
        ) +
        "</div>"
      : "") +
    "</div></div>"
  );
}
function answer(i) {
  const z = ss.quiz;
  if (z.ans[z.at] !== undefined) return;
  today();
  let id = z.list[z.at];
  z.ans[z.at] = i;
  ss.all[id] = i;
  if (!ss.today.includes(id)) ss.today.push(id);
  if (i === questions[id].i) ss.errors = ss.errors.filter((v) => v !== id);
  else if (!ss.errors.includes(id)) ss.errors.push(id);
  save();
  render(window.scrollY);
  document.querySelector(".tip").scrollIntoView({ block: "nearest" });
}
function nextQ() {
  let z = ss.quiz;
  z.at++;
  if (z.at === z.list.length) {
    let missed = z.list.filter((id, i) => z.ans[i] !== questions[id].i);
    ss.quiz = null;
    save();
    replace("report", missed, z.list.length);
  } else {
    save();
    render();
  }
}
function report(missed, n) {
  return (
    title("练习结果") +
    '<div class="inset"><div class="card"><h2>答对 ' +
    (n - missed.length) +
    " / " +
    n +
    ' 题</h2><p class="small" style="margin:12px 0 22px">' +
    (missed.length
      ? "本组错误已加入错题，重新答对后自动移出。"
      : "本组全部答对。") +
    '</p><div class="row">' +
    btn("root(2)", "返回练习", "ClipboardCheck", "pale") +
    (missed.length ? btn("startQuiz(-2)", "重做错题", "RotateCcw") : "") +
    "</div></div>" +
    missed
      .map(
        (j) =>
          '<div class="card" style="margin-top:14px"><b>' +
          esc(questions[j].q) +
          '</b><p class="tip">' +
          esc(questions[j].why) +
          "</p></div>",
      )
      .join("") +
    "</div>"
  );
}
function askNew() {
  ask(
    "另开一份模拟卷？",
    "重新计时，并清除上次模拟卷的草稿和自评分数。单选练习记录会保留。",
    "newExam()",
  );
}
function startExam() {
  if (!ss.exam)
    ask(
      "开始 90 分钟模拟卷？",
      "试卷分四页，可分页面记录答案或在纸上作答。离开页面仍会计时，到时自动交卷。交卷后按参考答案分步自评。",
      "newExam()",
    );
  else go("exam", ss.exam.pos);
}
function newExam() {
  ss.exam = {
    start: Date.now(),
    pos: 0,
    notes: ["", "", "", ""],
    over: false,
    score: ["", "", "", ""],
  };
  save();
  go("exam", 0);
}
function finishExam() {
  ss.exam.over = true;
  ss.exam.pos = 0;
  save();
  if (view[0] === "exam") replace("exam", 0);
  toast("已交卷，可对照答案逐页评分");
}
function tick() {
  let t = ss.exam;
  if (!t || t.over) return;
  let left = Math.ceil((t.start + 5400000 - Date.now()) / 1000);
  if (left <= 0) {
    finishExam();
    return;
  }
  const a = $("clock");
  if (a)
    a.textContent =
      Math.floor(left / 60) + "分 " + ("0" + (left % 60)).slice(-2) + "秒";
}
function jumpExam(i) {
  ss.exam.pos = i;
  save();
  replace("exam", i);
}
function setScore(i, v) {
  let max = [20, 24, 32, 24][i];
  if (v !== "" && (!isFinite(v) || +v < 0 || +v > max)) {
    toast("本页分数范围为 0～" + max);
    $("points").value = "";
    v = "";
  }
  ss.exam.score[i] = v;
  save();
  $("total").textContent = total();
}
function total() {
  let a = ss.exam.score;
  return a.every((v) => v !== "")
    ? "自评总分 " + a.reduce((t, v) => t + Number(v), 0) + " / 100"
    : "已评 " + a.filter((v) => v !== "").length + " / 4 页";
}
function exam(i = 0) {
  const t = ss.exam;
  if (!t) return play();
  i = t.pos;
  let end = t.over,
    mx = [20, 24, 32, 24][i];
  return (
    title(
      end ? "对照评卷" : "期末模拟卷",
      end
        ? '<b id="total" class="clock">' + total() + "</b>"
        : '<b id="clock" class="clock">90 分钟</b>' +
            btn("confirmExam()", "交卷"),
    ) +
    '<div class="width">' +
    tabs(["第 1 页", "第 2 页", "第 3 页", "第 4 页"], i, "jumpExam") +
    '<div class="reader">' +
    db[85 + i].html +
    '</div><div class="card note"><b>' +
    (end ? "我的作答" : "本页答题区") +
    '</b><p class="small">' +
    (end ? "本页 " + mx + " 分" : "草稿自动保存在此设备，作图可另用纸。") +
    '</p><textarea placeholder="按题号记录解答…" ' +
    (end
      ? "readonly"
      : 'oninput="ss.exam.notes[' + i + ']=this.value;save()"') +
    ">" +
    esc(t.notes[i]) +
    "</textarea></div>" +
    (end
      ? '<div class="reader note">' +
        db[89 + i].html +
        '</div><div class="card note"><label>本页自评得分（满分 ' +
        mx +
        '）<input type="number" id="points" min="0" max="' +
        mx +
        '" oninput="setScore(' +
        i +
        ',this.value)" value="' +
        t.score[i] +
        '"></label></div>'
      : "") +
    '<div class="row bottoms">' +
    (i > 0
      ? btn("jumpExam(" + (i - 1) + ")", "上一页", "ArrowLeft", "pale")
      : "<span></span>") +
    (i < 3
      ? btn("jumpExam(" + (i + 1) + ")", "下一页", "ArrowRight")
      : end
        ? btn("root(2)", "回到练习", "Check")
        : btn("confirmExam()", "交卷并评分", "Check")) +
    "</div></div>"
  );
}
function confirmExam() {
  ask("确认交卷？", "交卷后停止计时，已记录的答案将锁定。", "finishExam()");
}
function changeTool(i) {
  replace("tools", i);
}
const field = (t, id, val) =>
  "<label>" +
  t +
  '<input type="number" step="any" id="' +
  id +
  '" value="' +
  val +
  '"></label>';
function tools(i = 0) {
  let forms = [
    field("公称尺寸 D / mm", "diam", 30) +
      '<label>基准孔<input value="H7" disabled></label><label>轴公差带<select id="shaft">' +
      Array.from("fghkmnps")
        .map(
          (x) =>
            "<option " + (x === "m" ? "selected" : "") + ">" + x + "6</option>",
        )
        .join("") +
      "</select></label>",
    '<label>工件<select id="type"><option>轴</option><option>孔</option></select></label>' +
      field("公称尺寸 / mm", "d", 45) +
      field("下偏差 / μm", "lo", 2) +
      field("上偏差 / μm", "hi", 18) +
      field("制造公差 T / μm", "t", 2.4) +
      field("中心内移 Z / μm", "z", 2.8),
    '<label class="grow">测量列 / mm<textarea id="readings" rows="3">20.042 20.043 20.040 20.043 20.042 20.043 20.040 20.042 20.043 20.042</textarea></label>',
    field("单边厚度 / μm", "t", 10) +
      field("厚度偏差 ± / μm", "w", 2) +
      field("镀后孔下偏差 / μm", "dl", 0) +
      field("镀后孔上偏差 / μm", "dh", 33) +
      field("镀后轴下偏差 / μm", "sl", -41) +
      field("镀后轴上偏差 / μm", "sh", -20),
  ];
  let name = ["孔轴配合", "工作量规", "重复测量", "镀铬反算"];
  return (
    title("工具箱", srch, false) +
    '<div class="inset">' +
    tabs(name, i, "changeTool") +
    '<div class="card"><h2>' +
    name[i] +
    '</h2><p class="small" style="margin-top:9px">' +
    [
      "H7 孔搭配八种 6 级轴。输入范围为 3 ＜ D ≤ 180 mm。",
      "按工件的极限偏差计算通端、止端和磨损极限。",
      "输入至少两次等精度读数，用空格、逗号或换行分隔。",
      "按完全互换法反算。镀层厚度按单边计，偏差都以公称直径为基准。",
    ][i] +
    '</p><div class="' +
    (i === 2 ? "row" : "fields") +
    '" style="margin-top:16px" oninput="compute(' +
    i +
    ')" onchange="compute(' +
    i +
    ')">' +
    forms[i] +
    '</div><div id="fresult" aria-live="polite"></div>' +
    link("go('reader'," + [32, 29, 24, 49][i] + ")", "查看公式与例题") +
    "</div></div>"
  );
}
function compute(i) {
  const val = (id) => ($(id).value.trim() === "" ? NaN : Number($(id).value)),
    out = $("fresult"),
    warn = (s) => (out.innerHTML = '<p class="warning">' + s + "</p>"),
    fmt = (v, n = 5) => String(Number(v.toFixed(n))),
    pair = (l, h) => fmt(l) + " ～ " + fmt(h);
  if (i === 0) {
    solve();
    return;
  }
  if (
    [].some.call(
      document.querySelectorAll(".fields input"),
      (e) => !Number.isFinite(val(e.id)),
    )
  )
    return warn("请填全数值。");
  if (i === 1) {
    const hole = $("type").value === "孔",
      d = val("d"),
      l = val("lo"),
      h = val("hi"),
      z = val("z"),
      t = val("t");
    if (
      d <= 0 ||
      l >= h ||
      d + l / 1000 <= 0 ||
      t <= 0 ||
      z < t / 2 ||
      z + t / 2 > h - l
    )
      return warn("请核对工件上下限、T 和 Z，量规制造带需落在工件公差带内。");
    let mid = hole ? l + z : h - z,
      m = (v) => d + v / 1000;
    out.innerHTML =
      '<div class="res">' +
      (hole ? "孔用塞规" : "轴用卡规") +
      " · 通规尺寸 / mm<b>" +
      pair(m(mid - t / 2), m(mid + t / 2)) +
      "</b>止规尺寸 / mm<b>" +
      pair(m(hole ? h - t : l), m(hole ? h : l + t)) +
      "</b>通规磨损极限 / mm<b>" +
      fmt(m(hole ? l : h)) +
      "</b></div><p>通规中心偏差为 " +
      fmt(mid) +
      " μm，向两边各取 " +
      fmt(t / 2) +
      " μm。止规紧贴工件" +
      (hole ? "上限" : "下限") +
      "。</p>";
  }
  if (i === 2) {
    let a = $("readings")
      .value.trim()
      .split(/[\s,，、;；]+/)
      .map(Number);
    if (a.length < 2 || a.some((v) => !isFinite(v)))
      return warn("请至少输入两个有效读数。");
    let n = a.length,
      m = a.reduce((x, y) => x + y) / n,
      dev = a.map((v) => v - m),
      ssq = dev.reduce((p, x) => p + x * x, 0),
      sd = Math.sqrt(ssq / (n - 1)),
      sm = sd / Math.sqrt(n),
      k = dev.filter((v) => Math.abs(v) > 3 * sd + 1e-12).length;
    out.innerHTML =
      '<div class="res">均值及其极限误差 / mm<b>' +
      fmt(m, 7) +
      " ± " +
      fmt(3 * sm, 7) +
      "</b>样本数 " +
      n +
      "　·　残差平方和 " +
      fmt(ssq * 1e6, 5) +
      " μm²</div><p>单次标准偏差 s = " +
      fmt(sd * 1000) +
      " μm<br>均值标准偏差 s / √n = " +
      fmt(sm * 1000) +
      " μm<br>单次极限误差 ±3s = ±" +
      fmt(sd * 3000) +
      " μm</p><p>" +
      (k
        ? "有 " + k + " 个读数超过 3s，需核查，未自动剔除。"
        : "没有读数超出 ±3s。") +
      "假设各次独立且无系统误差。</p>";
  }
  if (i === 3) {
    let t = val("t"),
      w = val("w"),
      a = 2 * (t - w),
      b = 2 * (t + w),
      l = val("dl") + b,
      h = val("dh") + a,
      u = val("sl") - a,
      v = val("sh") - b;
    if (w < 0 || t < w || val("dl") > val("dh") || val("sl") > val("sh"))
      return warn("请核对厚度、偏差和各尺寸上下限。");
    if (l > h || u > v)
      return warn("镀层波动超过了成品允许的公差，无法保证完全互换。");
    out.innerHTML =
      '<div class="res">镀前孔偏差 / μm<b>' +
      pair(l, h) +
      "</b>镀前轴偏差 / μm<b>" +
      pair(u, v) +
      "</b></div><p>直径变化量为 " +
      pair(a, b) +
      " μm。孔下限加最大变化量，上限加最小变化量。轴下限减最小变化量，上限减最大变化量。</p>";
  }
}
