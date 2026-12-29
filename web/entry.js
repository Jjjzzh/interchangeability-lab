// Shareable routes on Pages. Study progress and drafts never enter a URL.
const hosted =
  /^https?:$/.test(location.protocol) &&
  location.hostname !== "appassets.androidplatform.net";
const project = "https://github.com/Jjjzzh/interchangeability-lab";
const toolNames = ["fit", "gauge", "measure", "coating"];

function routeName() {
  const [type, index] = view;
  if (type === "reader") return "page-" + index;
  if (type === "lib") return "library-" + index;
  if (type === "chapter") return "chapter-" + index;
  if (type === "tools") return toolNames[index];
  if (["play", "quiz", "exam", "report"].includes(type)) return "practice";
  if (type === "star") return "favorites";
  return "";
}

function syncLink() {
  if (!hosted) return;
  const name = routeName();
  const url = location.pathname + location.search + (name ? "#" + name : "");
  if (location.pathname + location.search + location.hash !== url) {
    try {
      history.replaceState(null, "", url);
    } catch (e) {
      /* Some embedded browsers only allow reading a hash. */
    }
  }
}
function fromLink() {
  let route = location.hash.slice(1),
    m;
  active = 0;
  stack = [];
  view = ["home"];
  if (toolNames.includes(route)) {
    active = 3;
    view = ["tools", toolNames.indexOf(route)];
  } else if (route === "practice") {
    active = 2;
    view = ["play"];
  } else if (route === "favorites") {
    active = 4;
    view = ["star"];
  } else if (
    (m = /^page-(\d{1,2})$/.exec(route)) &&
    Number(m[1]) >= 2 &&
    Number(m[1]) < db.length
  ) {
    active = 1;
    view = ["reader", Number(m[1])];
  } else if ((m = /^chapter-([01234578])$/.exec(route))) {
    active = 1;
    view = ["chapter", Number(m[1])];
  } else if ((m = /^library-([0-7])$/.exec(route))) {
    active = 1;
    view = ["lib", Number(m[1])];
  }
  render();
}
function downloads() {
  const links = [
    [
      "Android 安装包",
      "APK · Android 7 及以上",
      "StudyRoom-Android.apk",
      "Settings2",
    ],
    [
      "离线网页版",
      "HTML 单文件 · 下载后用浏览器打开",
      "StudyRoom-Web.html",
      "LayoutGrid",
    ],
    ["复习与解题指南", "PDF · 92 页合订本", "StudyRoom-Guide.pdf", "FileText"],
    [
      "分册打印包",
      "ZIP · 7 份 PDF，试卷与答案分开",
      "StudyRoom-Print.zip",
      "Layers3",
    ],
    ["项目主页", "源代码、版本说明与反馈", "", "BookOpen"],
  ];
  const items = links
    .map(([t, d, file, i], j) => {
      const url = file
        ? project + "/releases/latest/download/" + file
        : project;
      return (
        '<a class="rline" target="_blank" rel="noopener noreferrer" href="' +
        url +
        '">' +
        badge(i, [1, 3, 2, 4, 8][j], true) +
        '<span class="grow"><b>' +
        t +
        '</b><span class="desc">' +
        d +
        "</span></span>" +
        icon("ArrowUpRight") +
        "</a>"
      );
    })
    .join("");
  sheet(
    '<div class="over" role="dialog" aria-modal="true" aria-label="下载与项目"><div class="row"><h2 class="grow">下载与项目</h2>' +
      smallbtn("hide()", "X", "关闭") +
      '</div><div class="list" style="margin:18px 0">' +
      items +
      '</div><p class="small">文件由 GitHub 提供。不同设备和版本的学习记录分别保存在本地。</p></div>',
  );
}
window.addEventListener("hashchange", fromLink);
fromLink();
