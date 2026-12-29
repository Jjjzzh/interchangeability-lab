const pw = require("playwright"),
  fs = require("fs"),
  url = require("url"),
  path = require("path");
(async () => {
  const c = await pw.chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
    args: ["--disable-gpu"],
  });
  try {
    const p = await c.newPage({ viewport: { width: 1460, height: 1024 } });
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    await p.emulateMedia({ media: "print" });
    const local = path.resolve("dist/book.html");
    await p.goto(url.pathToFileURL(local).href);
    await p.evaluate(() => document.fonts.ready);
    const result = await p.evaluate(() => {
      let rules = [],
        info = [];
      for (let a of document.querySelectorAll("article")) {
        let body = a.querySelector(".body");
        if (!body) {
          info.push({ id: a.id, space: a.clientHeight - a.scrollHeight });
          continue;
        }
        const h = (el) => el.getBoundingClientRect().height;
        function style(f) {
          let size = (14.0 + 3.55 * f).toFixed(2);
          return (
            "--fs:" +
            size +
            "px;--lh:" +
            (1.5 + 0.34 * f).toFixed(3) +
            ";--py:" +
            (0.22 + f * 0.27).toFixed(3) +
            "em;--gap:" +
            (0.38 + 0.4 * f).toFixed(3) +
            "em;--bh:" +
            (0.65 + f * 0.48).toFixed(3) +
            "em"
          );
        }
        const max =
          a.clientHeight -
          h(a.querySelector(".run")) -
          h(a.querySelector(".foot")) -
          parseFloat(getComputedStyle(a).paddingTop) -
          parseFloat(getComputedStyle(a).paddingBottom) -
          5;
        let lo = -0.16,
          hi = 1;
        for (let k = 0; k < 10; k++) {
          let f = 0.5 * (lo + hi);
          a.style.cssText = style(f);
          if (h(body) < max) lo = f;
          else hi = f;
        }
        let css = style(lo);
        a.style.cssText = css;
        rules.push("#" + a.id + "{" + css + "}");
        let errors = [];
        for (let e of a.querySelectorAll(
          "th,td,.scroll,svg,p,h2,h3,li,.body",
        )) {
          if (e.clientWidth && e.scrollWidth - e.clientWidth > 1)
            errors.push([
              e.tagName,
              e.scrollWidth - e.clientWidth,
              e.textContent.slice(0, 10),
            ]);
        }
        if (a.scrollHeight > a.clientHeight + 2)
          errors.push(["overflow", a.scrollHeight - a.clientHeight]);
        if (body.innerText.includes("**")) errors.push(["formatting"]);
        info.push({
          id: a.id,
          fs: getComputedStyle(body).fontSize,
          space: Math.floor(max - h(body)),
          errors: errors.length ? errors : undefined,
        });
      }
      return { css: "@media print{" + rules.join("\n") + "}", info };
    });
    console.log(
      result.info
        .map(
          (r) =>
            r.id.slice(5) +
            " " +
            (r.fs ?? "") +
            " " +
            r.space +
            (r.errors ? " " + JSON.stringify(r.errors) : ""),
        )
        .join("\n"),
    );
    let dest = path.resolve("dist/handbook.html");
    fs.writeFileSync(
      dest,
      fs.readFileSync(local, "utf-8").replace("/*PERPAGE*/", result.css),
    );
    fs.writeFileSync("dist/metrics.json", JSON.stringify(result.info, null, 1));
    await p.goto(url.pathToFileURL(dest).href);
    await p.evaluate(() => document.fonts.ready);
    await p.pdf({
      path: "dist/bundle.pdf",
      printBackground: true,
      preferCSSPageSize: true,
      format: "A4",
      tagged: false,
    });
    await p.emulateMedia({ media: "screen" });
    await p.waitForTimeout(100);
    await p.screenshot({ path: "dist/web.png" });
    let n = await p.locator(".answers:visible").count();
    if (n) throw Error("Answers already open");
    await p.click("#answerbtn");
    if (!(await p.locator(".answers:visible").count()))
      throw Error("Cannot open answers");
    await p.click("#answerbtn");
    await p.locator("#q").fill("配合公差");
    console.log("search", await p.locator("#matched").innerText());
    await p.locator("#q").fill("");
    await p.click("#opencal");
    await p.screenshot({ path: "dist/fit.png" });
    for (let [d, b, term] of [
      [30, "m6", "[−21, +13]"],
      [30, "s6", "[−48, −14]"],
      [50, "g6", "[+9, +50]"],
      [30.1, "m6", "[−25, +16]"],
      [3, "f6", "请输入"],
      [3.1, "p6", "[−20, 0]"],
      [180, "h6", "[0, +65]"],
      [181, "h6", "请输入"],
    ]) {
      await p.locator("#diam").fill(String(d));
      await p.locator("#shaft").selectOption({ label: b });
      let t = await p.locator("#fresult").innerText();
      if (!t.includes(term)) throw Error("calc " + d + " " + b + " :" + t);
    }
    await p.click("#closecal");
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(150);
    console.log(
      "mobile",
      await p.evaluate(() => [
        innerWidth,
        document.body.scrollWidth,
        [...document.querySelectorAll("article")]
          .filter((a) => a.scrollWidth > a.clientWidth + 1)
          .map((a) => a.id),
      ]),
    );
    await p.screenshot({ path: "dist/mobile.png" });
    await p.click("#toggle");
    await p.locator("#side a").nth(4).click();
    console.log("mobile nav", await p.evaluate(() => location.hash));
  } finally {
    await c.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
