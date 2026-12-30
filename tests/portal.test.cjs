"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const createPortalModel = require("../portal.js");

const catalog = {};
vm.runInNewContext(fs.readFileSync(require.resolve("../catalog.js"), "utf8"), { window: catalog });
const { tabs, validUrl, visibleToChildren, filterApps, parsePicks, readState } = createPortalModel(catalog);
const apps = catalog.MANABI_CATALOG;
const ids = rows => Array.from(rows, app => app.appId);

test("公開確認中は児童も開け、準備中・リンク確認中・無効なURLは誰も開けない", () => {
  for (const [releaseStatus, canOpen, child] of [
    ["live", true, true],
    ["external", true, true],
    ["lesson", true, true],
    ["configured", true, true],
    ["configured-lesson", true, true],
    ["pending", false, false],
    ["link-check", false, false],
  ]) {
    const app = { releaseStatus, url: "https://example.org/" };
    assert.equal(validUrl(app), canOpen, releaseStatus);
    assert.equal(visibleToChildren(app), child, releaseStatus);
  }
  for (const url of [null, "", "http://example.org/"]) {
    assert.equal(visibleToChildren({ releaseStatus: "live", url }), false);
  }
});

test("児童用は開ける48本、先生用は全55本を重複なく返す", () => {
  const children = apps.filter(app => ["live", "external", "lesson", "configured", "configured-lesson"].includes(app.releaseStatus));
  assert.equal(children.length, 48);
  assert.equal(apps.length, 55);
  assert.deepEqual(ids(filterApps()).sort(), ids(children).sort());
  assert.deepEqual(ids(filterApps({ teacher: true })).sort(), ids(apps).sort());
  assert.equal(new Set(ids(apps)).size, apps.length);
});

test("14教科を8タブにまとめ、副教科でも見つかり、同じタブ内では重複しない", () => {
  assert.deepEqual(tabs.map(t => [t.label, ...t.subjects]), [
    ["国語", "kokugo", "news"],
    ["算数", "math"],
    ["理科・からだ", "science", "body"],
    ["社会", "social"],
    ["英語・音楽・図工", "english", "music", "zuko"],
    ["体育", "taiiku"],
    ["総合・くらし", "sougou", "support"],
    ["プログラミング・タイピング", "prog", "typing"],
  ]);
  for (const teacher of [false, true]) {
    const all = filterApps({ teacher });
    for (const { id, subjects } of tabs) {
      const expected = all.filter(app => app.subjects.some(s => subjects.includes(s)));
      assert.deepEqual(ids(filterApps({ tab: id, teacher })).sort(), ids(expected).sort(), id);
    }
  }
});

test("学年・教科・検索は同時に効き、該当なしでも別の教科に切り替えない", () => {
  const science = { grade: 5, tab: "science", query: "復習" };
  assert.deepEqual(ids(filterApps(science)).sort(), ["science-RPG", "science_kahoot"]);
  assert.deepEqual(ids(filterApps({ ...science, grade: 3 })), ["science-RPG"]);
  assert.deepEqual(ids(filterApps({ grade: 1, tab: "social" })), []);
});

test("名前・プレビュー・説明・単元・教科・目的を検索し、全角英数と大小文字を区別しない", () => {
  for (const query of ["かんさつ", "葉", "観察ノート", "植物と成長", "理科", "調べる・発見する"]) {
    assert.ok(ids(filterApps({ query })).includes("kansatsu-garden"), query);
  }
  assert.deepEqual(ids(filterApps({ query: " ＫＡＨＯＯＴ " })), ["science_kahoot"]);
  for (const { appId, title } of apps) {
    assert.ok(ids(filterApps({ teacher: true, query: title })).includes(appId), title);
  }
  assert.deepEqual(ids(filterApps({ query: "星間通信局" })), ["english-station"]);
});

test("目的のタブでは既存の5つの目的で絞り込める", () => {
  for (const [purpose] of catalog.MANABI_PURPOSES) {
    const expected = filterApps().filter(app => app.purpose.includes(purpose));
    assert.deepEqual(ids(filterApps({ tab: "purpose", purpose })).sort(), ids(expected).sort(), purpose);
  }
  assert.deepEqual(ids(filterApps({ tab: "math", purpose: "life" })), ids(filterApps({ tab: "math" })));
});

test("pick は未知・対象外・重複のIDを除いてから指定順に6本まで", () => {
  const pick = "scratch,unknown,kazoekata,science-RPG,scratch,kanken,bosai-mission,,todofuken,news-classroom,enotane,blockseed,ninda-do";
  assert.deepEqual(ids(parsePicks(pick)), [
    "scratch", "kazoekata", "science-RPG", "kanken", "todofuken", "news-classroom",
  ]);
  assert.deepEqual(ids(parsePicks(null)), []);
});

test("旧版の recent を引き継ぎ、有効な履歴だけを新しい順に3本まで残す", () => {
  assert.deepEqual(readState(null), { grade: 0, recents: [] });
  assert.deepEqual(readState({ grade: 5, recent: "scratch" }), { grade: 5, recents: ["scratch"] });
  const recents = ["unknown", "enotane", "enotane", "bosai-mission", "scratch", "todofuken", "blockseed"];
  assert.deepEqual(readState({ grade: 7, recents }), { grade: 0, recents: ["enotane", "scratch", "todofuken"] });
});

test("からだ大探検は児童の理科・からだとNEWから公開版を開ける", () => {
  const id = "karada-daibouken";
  const app = apps.find(a => a.appId === id);
  assert.equal(app.releaseStatus, "live");
  assert.equal(app.url, "https://manabitane.jp/karada-daibouken/");
  assert.ok(ids(filterApps().filter(a => a.isNew).slice(0, 6)).includes(id));
  for (const grade of [3, 4, 5, 6]) {
    for (const query of ["からだ大探検", "血管", "３Ｄ", "消化管"]) {
      assert.ok(ids(filterApps({grade, tab: "science", query})).includes(id));
    }
  }
  assert.deepEqual(ids(parsePicks(id)), [id]);
});

test("ぴったり！わりあいラボは4〜6年の算数に表示する", () => {
  const id = "wariai-lab";
  const app = apps.find(a => a.appId === id);
  assert.equal(app.title, "ぴったり！わりあいラボ");
  assert.equal(app.url, "https://manabitane.jp/wariai-lab/");
  assert.equal(app.freeFeatures, "そそいで、のばして、わりあいを たしかめよう");
  for (const grade of [1, 2, 3, 4, 5, 6]) {
    assert.equal(ids(filterApps({ grade, tab: "math" })).includes(id), grade >= 4);
  }
});
