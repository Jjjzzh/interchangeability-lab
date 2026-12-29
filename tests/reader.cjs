const pw = require("playwright"),
  path = require("path"),
  url = require("url"),
  assert = require("assert");
(async () => {
  const c = await pw.chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
    args: ["--disable-gpu"],
  });
  try {
    require("fs").mkdirSync("dist/proof", { recursive: true });
    const p = await c.newPage({
      viewport: { width: 1400, height: 950 },
      locale: "zh-CN",
    });
    let err = [],
      net = [];
    p.on("pageerror", (e) => {
      err.push(e.message);
      console.log("ERROR", e.message);
    });
    p.on("request", (r) => {
      if (r.url().startsWith("http")) net.push(r.url());
    });
    p.setDefaultTimeout(3500);
    let run = (fn, ...args) => p.evaluate(fn, ...args),
      snap = async (name) =>
        p.screenshot({ path: "dist/proof/" + name + ".png" }),
      click = async (s) => p.locator(s).first().click();
    await p.goto(url.pathToFileURL(path.resolve("docs/index.html")).href);
    await snap("desk");
    await p.setViewportSize({ width: 390, height: 844 });
    await snap("phone");
    await click(".hero .act");
    await snap("read");
    await click(".head .icon:last-child");
    await click('button[aria-label="调整字号"]');
    await click('button[aria-label="返回"]');
    await click(".head .searchBtn");
    await p.locator("#find").fill("镀铬");
    await snap("search");
    await click("#found .rline");
    assert(await run(() => window.appBack()));
    assert.equal(await p.locator("#find").inputValue(), "镀铬");
    await click("#tabs .navbtn:nth-child(5)");
    assert.equal(await p.locator("main .rline").count(), 1);
    await click("#tabs .navbtn:nth-child(4)");
    await snap("calc");
    assert((await p.locator("#fresult").innerText()).includes("[−21, +13]"));
    await p.locator("#shaft").selectOption({ label: "k6" });
    await p.locator("#diam").fill("80");
    assert((await p.locator("#fresult").innerText()).includes("[−21, +28]"));
    for (let i = 2; i <= 4; i++) {
      await click(".tags button:nth-child(" + i + ")");
      const val = await p.locator("#fresult").innerText();
      console.log(val.slice(0, 64));
      assert(val.includes(["", "", "45.0164", "20.042", "24 ～ 49"][i]));
    }
    await click("#tabs .navbtn:nth-child(3)");
    await click("main .rline");
    await run(() => answer((questions[ss.quiz.list[0]].i + 1) % 4));
    await snap("quiz");
    await p.reload();
    await click(".mobile.rline");
    assert(await run(() => ss.quiz.ans.length === 1));
    for (let i = 0; i < 8; i++)
      await run(() => {
        if (!ss.quiz.ans.length || ss.quiz.at)
          answer(questions[ss.quiz.list[ss.quiz.at]].i);
        nextQ();
      });
    assert.equal(await run(() => ss.errors.length), 1);
    await run(() => {
      startQuiz(-2);
      answer(questions[ss.quiz.list[0]].i);
      nextQ();
    });
    assert.equal(await run(() => ss.errors.length), 0);
    await run(() => {
      root(2);
      startExam();
    });
    await click("#sheet .act:last-child");
    await p.locator(".note textarea").fill("1. 内互换性 外互换性");
    await click(".tags button:nth-child(3)");
    await snap("exam");
    await p.reload();
    await run(() => startExam());
    assert.equal(await run(() => ss.exam.pos), 2);
    await click(".head .act");
    await click("#sheet .act:last-child");
    assert.equal(
      await p.locator(".note textarea").inputValue(),
      "1. 内互换性 外互换性",
    );
    await run(() => {
      [20, 24, 32, 24].forEach((score, i) => {
        jumpExam(i);
        setScore(i, score);
      });
    });
    assert((await p.locator("#total").innerText()).includes("100 / 100"));
    await run(() => {
      newExam();
      ss.exam.start = Date.now() - 5500000;
      tick();
    });
    assert(await run(() => ss.exam.over));
    await run(() => go("reader", 41));
    await snap("drawing");
    await click(".reader svg");
    assert(await p.locator("#sheet .zoom").isVisible());
    await run(() => window.appBack());
    await run(() => go("reader", 18));
    assert.equal(await p.locator("details").count(), 1);
    await click("summary");
    assert(await run(() => document.querySelector("details").open));
    await run(() => go("reader", 58));
    await click(".reader a");
    assert.equal(await run(() => view[1]), 59);
    for (let w of [360, 390, 768, 1280]) {
      await p.setViewportSize({ width: w, height: 850 });
      let excess = await run(() => {
        let errs = [];
        function check(k) {
          let x = document.documentElement.scrollWidth - innerWidth;
          if (x > 1) errs.push([k, x]);
        }
        for (let i = 0; i < 5; i++) {
          root(i);
          check(i + " root");
        }
        for (let i = 0; i < 4; i++) {
          replace("tools", i);
          check(i + " tools");
        }
        for (let i = 0; i < 8; i++) {
          replace("lib", i);
          check(i + " lib");
        }
        for (let i of all) {
          replace("reader", i);
          check(i);
        }
        return errs;
      });
      console.log("width", w, excess);
    }
    assert(err.length === 0);
    assert(!net.length);
    console.log("PASS");
  } finally {
    await c.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
