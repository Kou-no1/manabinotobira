"use strict";

function createPortalModel({ MANABI_CATALOG: apps, MANABI_SUBJECTS: subjects, MANABI_PURPOSES: purposes }) {
  const tabs = [
    { id: "kokugo", label: "国語", subjects: ["kokugo", "news"] },
    { id: "math", label: "算数", subjects: ["math"] },
    { id: "science", label: "理科・からだ", subjects: ["science", "body"] },
    { id: "social", label: "社会", subjects: ["social"] },
    { id: "english", label: "英語・音楽・図工", subjects: ["english", "music", "zuko"] },
    { id: "taiiku", label: "体育", subjects: ["taiiku"] },
    { id: "sougou", label: "総合・くらし", subjects: ["sougou", "support"] },
    { id: "prog", label: "プログラミング・タイピング", subjects: ["prog", "typing"] },
  ];
  const byId = new Map(apps.map(app => [app.appId, app]));
  const bySubject = new Map(tabs.flatMap(tab => tab.subjects.map(id => [id, tab])));
  const normalize = text => text.normalize("NFKC").toLowerCase().trim();
  const labels = new Map([...subjects, ...purposes]);
  const searchText = new Map(apps.map(app => [app, normalize([
    app.title, app.preview, app.freeFeatures, ...app.units,
    ...app.subjects.map(id => labels.get(id)), ...app.purpose.map(id => labels.get(id)),
  ].join(" "))]));

  function validUrl(app) {
    return typeof app.url === "string" && app.url.startsWith("https://")
      && ["live", "external", "lesson", "configured", "configured-lesson"].includes(app.releaseStatus);
  }

  function visibleToChildren(app) {
    return validUrl(app) && !["configured", "configured-lesson"].includes(app.releaseStatus);
  }

  function filterApps({ grade = 0, tab = "all", purpose = "", query = "", teacher = false } = {}) {
    const term = normalize(query);
    return apps.filter(app =>
      (teacher || visibleToChildren(app))
      && (!grade || app.grades.includes(grade))
      && (tab === "all" || (tab === "purpose"
        ? !purpose || app.purpose.includes(purpose)
        : app.subjects.some(id => bySubject.get(id)?.id === tab)))
      && (!term || searchText.get(app).includes(term))
    );
  }

  function parsePicks(value) {
    const ids = new Set((value || "").split(",").map(id => id.trim()));
    return Array.from(ids, id => byId.get(id)).filter(app => app && visibleToChildren(app)).slice(0, 6);
  }

  function readState(stored) {
    const grade = stored?.grade;
    const ids = Array.isArray(stored?.recents) ? stored.recents : [stored?.recent];
    return {
      grade: Number.isInteger(grade) && grade >= 1 && grade <= 6 ? grade : 0,
      recents: [...new Set(ids)].filter(id => byId.has(id) && validUrl(byId.get(id))).slice(0, 3),
    };
  }

  return { tabs, byId, bySubject, validUrl, visibleToChildren, filterApps, parsePicks, readState };
}

function startPortal() {
  const model = createPortalModel(window);
  const subjects = new Map(window.MANABI_SUBJECTS.map(row => [row[0], row]));
  const purposes = window.MANABI_PURPOSES;
  const params = new URLSearchParams(location.search);
  const teacher = params.get("view") === "teacher";
  const picks = model.parsePicks(params.get("pick"));
  const key = "manabinotobira.catalog.v2";
  const $ = id => document.getElementById(id);

  function load() {
    try {
      return model.readState(JSON.parse(localStorage.getItem(key)));
    } catch {
      return model.readState(null);
    }
  }

  const saved = load();
  const linkedTab = model.bySubject.get(location.hash.slice(1));
  const filters = {
    grade: teacher || linkedTab ? 0 : saved.grade,
    tab: linkedTab?.id || "all",
    purpose: "",
    query: "",
    teacher,
  };

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ ...saved, recent: saved.recents[0] || "" }));
    } catch {
      // 保存が許可されていない端末でも、この画面では選択を保持する。
    }
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function remember(app) {
    const fromRecent = $("recents").contains(document.activeElement);
    saved.recents = [app.appId, ...saved.recents.filter(id => id !== app.appId)].slice(0, 3);
    save();
    renderRecents();
    if (fromRecent) $("recents").querySelector("a").focus({ preventScroll: true });
  }

  function showDetails(app) {
    $("detail-title").textContent = app.title;
    $("detail-description").textContent = app.freeFeatures;
    $("detail-note").textContent = app.note;
    $("detail-note").hidden = !app.note;
    $("details").showModal();
  }

  function tile(app) {
    const card = node("article", "tile");
    card.dataset.appId = app.appId;
    card.style.setProperty("--accent", subjects.get(app.subjects[0])[4]);
    const canOpen = model.validUrl(app);
    const content = node(canOpen ? "a" : "div", "tile-content");
    if (canOpen) {
      content.href = app.url;
      content.target = "_blank";
      content.rel = "noopener noreferrer";
      content.addEventListener("click", () => remember(app));
    }

    const top = node("span", "tile-top");
    const icon = node("span", "tile-icon", app.icon);
    icon.setAttribute("aria-hidden", "true");
    top.append(icon);
    const status = app.releaseStatus;
    if (app.isNew) top.append(node("span", "badge new", "NEW"));
    if (["lesson", "configured-lesson"].includes(status)) top.append(node("span", "badge", "先生と"));
    if (status === "external") top.append(node("span", "badge", "外部サイト"));
    if (["configured", "configured-lesson"].includes(status)) top.append(node("span", "badge", "公開確認中"));
    if (!canOpen) top.append(node("span", "badge", status === "link-check" ? "リンク確認中" : "準備中"));

    content.append(top, node("strong", "tile-title", app.title), node("span", "preview", app.preview));
    if (canOpen) content.append(node("span", "sr-only", "（新しいタブで開く）"));
    const more = node("button", "more");
    more.type = "button";
    more.setAttribute("aria-label", app.title + "のくわしい説明");
    more.setAttribute("aria-haspopup", "dialog");
    more.append(node("span", "", "？"));
    more.addEventListener("click", () => showDetails(app));
    card.append(content, more);
    return card;
  }

  function renderRow(id, apps) {
    const section = $(id);
    section.hidden = !apps.length;
    section.querySelector(".row").replaceChildren(...apps.map(tile));
  }

  function renderRecents() {
    const recent = saved.recents.map(id => model.byId.get(id));
    renderRow("recents", recent.filter(app => teacher || model.visibleToChildren(app)));
  }

  function renderList(results) {
    const list = $("catalog-list");
    list.replaceChildren();
    if (!results.length) {
      const otherGrades = filters.grade && model.filterApps({ ...filters, grade: 0 }).length;
      list.append(node("p", "empty", otherGrades
        ? "この学年には まだないよ。『ぜんぶ』にすると見られるよ"
        : "見つからなかったよ。ことばや教科を変えてみよう。"));
      return;
    }
    if (filters.tab !== "all") {
      list.append(...results.map(tile));
      return;
    }

    // 複数教科の教材も、すべての一覧では先頭の教科に一度だけ並べる。
    const groups = new Map();
    for (const app of results) {
      const group = model.bySubject.get(app.subjects[0]);
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(app);
    }
    for (const [group, apps] of groups) {
      const [, , icon, , color] = subjects.get(group.id);
      const section = node("section", "subject-section");
      section.style.setProperty("--items", apps.length);
      section.style.setProperty("--accent", color);
      section.append(node("h3", "", icon + " " + group.label), ...apps.map(tile));
      list.append(section);
    }
  }

  const tabs = [
    { id: "all", label: "すべて" },
    ...model.tabs,
    { id: "purpose", label: "やりたいことで さがす" },
  ];

  function render() {
    $("grade").value = filters.grade;
    $("quick").hidden = !!filters.query.trim();
    $("purposes").hidden = filters.tab !== "purpose";
    for (const button of $("subjects").children) {
      button.setAttribute("aria-pressed", button.dataset.tab === filters.tab);
    }
    for (const button of $("purposes").children) {
      button.setAttribute("aria-pressed", button.dataset.purpose === filters.purpose);
    }
    const results = model.filterApps(filters);
    const label = purposes.find(([id]) => id === filters.purpose)?.[1]
      || tabs.find(tab => tab.id === filters.tab).label;
    $("result-heading").textContent = label;
    $("result-count").textContent = results.length + "こ";
    renderRow("new", results.filter(app => app.isNew).slice(0, 6));
    renderList(results);
  }

  function updateResults(typing = false) {
    render();
    const first = $("catalog-list").querySelector(".tile, .empty").getBoundingClientRect();
    const start = $(filters.tab === "purpose" ? "purposes" : "results-panel").getBoundingClientRect();
    const bar = $("subjects").getBoundingClientRect();
    if (start.top < bar.bottom - 1 || first.bottom > window.innerHeight) {
      // 入力中は検索欄を、目的の選択中は5つの選択肢を残す。
      const top = typing && filters.query.trim()
        ? $("search").getBoundingClientRect().top
        : start.top - bar.height;
      window.scrollBy({ top, behavior: "auto" });
    }
  }

  for (const { id, label } of tabs) {
    const button = node("button", "", label);
    button.type = "button";
    button.dataset.tab = id;
    button.addEventListener("click", () => {
      filters.tab = id;
      filters.purpose = "";
      updateResults();
    });
    $("subjects").append(button);
  }
  for (const [id, label, icon] of purposes) {
    const button = node("button", "", icon + " " + label);
    button.type = "button";
    button.dataset.purpose = id;
    button.addEventListener("click", () => {
      filters.purpose = filters.purpose === id ? "" : id;
      updateResults();
    });
    $("purposes").append(button);
  }
  $("search").addEventListener("input", event => {
    filters.query = event.target.value;
    updateResults(true);
  });
  $("grade").addEventListener("change", event => {
    filters.grade = Number(event.target.value);
    saved.grade = filters.grade;
    save();
    updateResults();
  });
  $("clear-history").addEventListener("click", () => {
    if (!window.confirm("この端末の学年と、さいきん開いたアプリの記録を消しますか？ 各アプリの学習記録は消えません。")) return;
    try { localStorage.removeItem(key); } catch {}
    saved.grade = 0;
    saved.recents = [];
    Object.assign(filters, { grade: 0, tab: "all", purpose: "", query: "" });
    $("search").value = "";
    renderRecents();
    render();
  });

  $("teacher-view").hidden = !teacher;
  renderRow("picks", picks);
  renderRecents();
  render();
  if (linkedTab) $("subjects").querySelector('[aria-pressed="true"]').scrollIntoView({ inline: "center" });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = createPortalModel;
} else {
  startPortal();
}
