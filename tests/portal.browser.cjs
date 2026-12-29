"use strict";

// Playwright と Chromium を用意し、node tests/portal.browser.cjs で実行。
const assert = require("node:assert/strict");
const { once } = require("node:events");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const files = {
  "index.html": "text/html",
  "catalog.js": "text/javascript",
  "portal.js": "text/javascript",
  "favicon.ico": "image/x-icon",
  "favicon.svg": "image/svg+xml",
  "apple-touch-icon.png": "image/png",
};
const server = http.createServer((req, res) => {
  const name = req.url.split("?")[0].slice(1) || "index.html";
  if (!Object.hasOwn(files, name)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": files[name] });
  fs.createReadStream(path.join(__dirname, "..", name)).pipe(res);
});

async function check(browser, url, width, height) {
  const reducedMotion = width === 390 || width === 1024 ? "reduce" : "no-preference";
  const page = await browser.newPage({ viewport: { width, height }, locale: "ja-JP", reducedMotion });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  const ids = (section = "#catalog-list") => page.locator(section + " .tile")
    .evaluateAll(tiles => tiles.map(tile => tile.dataset.appId));
  const inView = async selector => {
    const box = await page.locator(selector).first().boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= height, selector);
  };

  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  const heroSource = reducedMotion === "reduce" ? "dewdrop-earth.webp" : "dewdrop-earth-turn.webp";
  await page.waitForFunction(name => {
    const img = document.querySelector("#hero img");
    return img.currentSrc.endsWith(name) && img.complete && img.naturalWidth > 0;
  }, heroSource);
  const apps = await page.evaluate(() => window.MANABI_CATALOG);
  const children = apps.filter(a => ["live", "external", "lesson", "configured", "configured-lesson"].includes(a.releaseStatus));
  assert.deepEqual((await ids()).sort(), children.map(a => a.appId).sort());
  assert.equal(await page.locator("#catalog-list a[target='_blank']").count(), 47);
  assert.doesNotMatch(await page.locator("#catalog-list").innerText(), /準備中|リンク確認中|公開確認中/);
  assert.deepEqual(await ids("#new"), children.filter(a => a.isNew).slice(0, 6).map(a => a.appId));
  assert.doesNotMatch(await page.locator("#new").innerText(), /公開確認中/);
  const sections = await page.locator(".subject-section").evaluateAll(groups =>
    groups.map(g => [g.offsetTop, g.offsetHeight]));
  assert.equal(sections.length, 8);
  for (let i = 1; i < sections.length; i++) {
    assert.ok(sections[i][0] >= sections[i - 1][0] + sections[i - 1][1]);
  }
  await inView("#search");
  await inView("#new .tile");
  const layout = await page.evaluate(() => {
    const root = document.documentElement;
    const targets = [...document.querySelectorAll("#catalog-list .tile :is(a,button)")];
    return {
      hero: document.querySelector("#hero").offsetHeight,
      height: root.scrollHeight,
      overflow: root.scrollWidth - root.clientWidth,
      small: targets.filter(t => t.offsetWidth < 48 || t.offsetHeight < 48).map(t => t.outerHTML),
    };
  });
  assert.equal(layout.overflow, 0);
  assert.deepEqual(layout.small, []);
  if (width === 1280) {
    assert.ok(layout.hero <= 160);
    assert.ok(layout.height <= 4 * height, String(layout.height));
  }

  // ページの途中からでも固定タブが目的の選択肢や一覧に重ならない。
  await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
  await page.locator('#subjects button[data-tab="purpose"]').click();
  await page.waitForFunction(() => {
    const tabs = document.querySelector("#subjects").getBoundingClientRect();
    return document.querySelector("#purposes button").getBoundingClientRect().top >= tabs.bottom;
  });
  await page.locator("#purposes button").first().click();
  assert.equal((await ids()).length, children.filter(app => app.purpose.includes("practice")).length);
  await page.locator('#subjects button[data-tab="science"]').click();
  assert.equal((await ids()).length, 11);
  assert.match(await page.locator("#result-count").innerText(), /11\s*こ/);
  await inView("#result-count");
  await inView("#catalog-list .tile");
  for (const parent of ["#catalog-list", "#new"]) {
    const link = page.locator(parent + ' [data-app-id="karada-daibouken"] a');
    assert.equal(await link.getAttribute("href"), "https://manabitane.jp/karada-daibouken/");
  }
  const columns = await page.locator("#catalog-list .tile").evaluateAll(tiles =>
    tiles.filter(t => t.getBoundingClientRect().top === tiles[0].getBoundingClientRect().top).length);
  if (width === 1280) assert.equal(columns, 5);
  if (width === 768) assert.ok([3, 4].includes(columns));
  if (width === 390) assert.equal(columns, 2);
  await page.selectOption("#grade", "1");
  assert.deepEqual(await ids(), ["kansatsu-garden"]);
  await page.locator('#subjects button[data-tab="social"]').click();
  assert.deepEqual(await ids(), []);
  assert.match(await page.locator("#catalog-list").innerText(), /ぜんぶ/);
  await page.locator('#subjects button[data-tab="science"]').click();
  await page.selectOption("#grade", "5");
  await page.fill("#search", "単元クイズ");
  assert.deepEqual(await ids(), ["science_kahoot"]);
  await page.locator("#catalog-list .tile button").click();
  const details = page.locator("#details");
  assert.ok(await details.isVisible());
  const kahoot = apps.find(a => a.appId === "science_kahoot");
  const text = await details.innerText();
  assert.ok(text.includes(kahoot.freeFeatures) && text.includes(kahoot.note));
  await page.keyboard.press("Escape");
  await page.reload();
  assert.equal(await page.inputValue("#grade"), "5");

  const key = "manabinotobira.catalog.v2";
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ grade: 5, recent: "scratch" })), key);
  await page.goto(url + "?pick=missing,todofuken,kanken,bosai-mission,kazoekata,enotane");
  assert.deepEqual(await ids("#picks"), ["todofuken", "kanken", "kazoekata", "enotane"]);
  assert.doesNotMatch(await page.locator("#picks").innerText(), /公開確認中/);
  assert.match(await page.locator('#picks [data-app-id="kanken"]').innerText(), /先生と/);
  assert.deepEqual(await ids("#recents"), ["scratch"]);
  assert.ok((await page.locator("#picks").boundingBox()).y < (await page.locator("#recents").boundingBox()).y);
  // アプリ自体へ通信せず、タイルの端を押したときの新規タブと遷移先を確認。
  const destination = apps.find(a => a.appId === "todofuken").url;
  await page.context().route(destination, route => route.fulfill({ body: "OK" }));
  const [tab] = await Promise.all([
    page.waitForEvent("popup"),
    page.locator("#picks .tile").first().click({ position: { x: 10, y: 10 } }),
  ]);
  assert.equal(tab.url(), destination);
  await tab.close();
  await page.goto(url);
  assert.ok(await page.locator("#picks").isHidden());
  assert.deepEqual(await ids("#recents"), ["todofuken", "scratch"]);
  page.once("dialog", dialog => dialog.accept());
  await page.click("#clear-history");
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null);

  if (width === 1280) {
    await page.evaluate(k => localStorage.setItem(k, JSON.stringify({
      grade: 0, recents: ["scratch", "kanken", "todofuken"],
    })), key);
    await page.goto(url + "?pick=kanken,english-station,enotane,todofuken,kazoekata,scratch");
    await page.evaluate(() => document.fonts.ready);
    assert.equal((await ids()).length, 47);
    assert.equal((await ids("#picks")).length, 6);
    assert.equal((await ids("#recents")).length, 3);
    assert.equal((await ids("#new")).length, 6);
    assert.doesNotMatch(await page.locator("#quick").innerText(), /公開確認中/);
    const fullHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(fullHeight <= 4 * height, String(fullHeight));
    console.log("おすすめ・履歴・NEWあり", fullHeight);
    await page.evaluate(k => localStorage.removeItem(k), key);
  }
  await page.goto(url + "?view=teacher");
  assert.deepEqual((await ids()).sort(), apps.map(a => a.appId).sort());
  assert.equal(await page.locator("#catalog-list a[target='_blank']").count(), 47);
  assert.equal((await ids("#new")).length, 6);
  const teacher = await page.locator("#catalog-list").innerText();
  assert.equal(teacher.match(/準備中/g)?.length, 7);
  assert.equal(teacher.match(/公開確認中/g)?.length, 21);
  if (width === 1280) {
    for (const app of apps) {
      await page.fill("#search", app.title);
      assert.ok((await ids()).includes(app.appId), app.title);
    }
  }
  assert.deepEqual(errors, []);
  console.log(`${width}×${height} (${reducedMotion})`, layout, { columns });
  await page.close();
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const url = `http://127.0.0.1:${server.address().port}/`;
    for (const [width, height] of [[1280, 800], [1024, 768], [768, 1024], [390, 844]]) {
      await check(browser, url, width, height);
    }
  } finally {
    server.close();
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
