const { chromium, devices } = require("playwright"),
  fs = require("fs"),
  assert = require("assert");
(async () => {
  const b = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
  });
  try {
    const ctx = await b.newContext({
      ...devices["Pixel 5"],
      locale: "zh-CN",
      offline: true,
    });
    const p = await ctx.newPage(),
      u = "https://appassets.androidplatform.net/assets/index.html";
    let errors = [],
      extras = [];
    await ctx.route("**/*", (r) => {
      if (r.request().url() === u)
        return r.fulfill({
          status: 200,
          contentType: "text/html;charset=UTF-8",
          body: fs.readFileSync("dist/proof/apk.html"),
        });
      extras.push(r.request().url().slice(0, 50));
      return r.abort();
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(3500);
    await p.goto(u);
    await p.screenshot({ path: "dist/proof/android-mobile.png", scale: "css" });
    await p.locator(".hero button").tap();
    assert.equal(await p.evaluate(() => view[1]), 5);
    await p.evaluate(() => go("reader", 41));
    await p.locator("button.scrollcue").tap();
    assert(await p.locator(".zoom").isVisible());
    await p.evaluate(() => window.appBack());
    await p.locator('button[aria-label="收藏本页"]').tap();
    await p.reload();
    assert(await p.evaluate(() => ss.fav.includes(41)));
    const check = await p.evaluate(() => {
      let results = [];
      for (let i of all) {
        replace("reader", i);
        let r = document.querySelector(".reader");
        let title =
          {
            2: "从总复习页码找到对应的讲义和题解",
            3: "读题校核　哪些数值值得重算",
          }[i] || db[i].title;
        if (!r.innerText.includes(title) || r.textContent.includes("待合入"))
          results.push(i);
      }
      return [
        results,
        all.length,
        questions.length,
        document.body.scrollWidth,
        innerWidth,
      ];
    });
    console.log(
      "readers misses/count, questions, mobile widths",
      check,
      "errors",
      errors,
      "other requests",
      extras,
    );
    assert(!check[0].length && !errors.length && !extras.length);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
