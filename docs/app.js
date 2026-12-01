"use strict";

const params = new URLSearchParams(location.search);
if (params.get("view") === "stress") location.replace("stress.html");
let locale = params.get("lang") === "en" ? "en" : "zh-CN";

const node = selector => document.querySelector(selector);
const ui = {
  query: node("#query"), scope: node("#scope"), kind: node("#kind"), order: node("#order"),
  clear: node("#clear"), results: node("#results"), count: node("#count"), crumbs: node("#crumbs"),
  domainGrid: node("#domain-grid"), typeSection: node("#level-type"), typeRow: node("#type-row"),
  typeHint: node("#type-hint"), stats: node("#stats"), language: node("#language"),
  searchStress: node("#search-stress"), topicNav: node("#topic-nav"), topicSection: node("#topics"),
};

const staticLabels = new Map([...document.querySelectorAll("[data-i18n]")].map(el => [el, el.textContent]));
const translate = key => (locale === "en" ? english : chinese)[key] || key;
const pick = item => (locale === "en" ? item.en : item.zh);
const labelOf = (map, id) => (map.get(id) ? pick(map.get(id)) : id);

const domainById = new Map(hierarchy.map(domain => [domain.id, domain]));
const typeById = new Map(hierarchy.flatMap(domain =>
  domain.types.map(type => [type.id, { ...type, domain: domain.id }])));
const kindById = new Map(resourceKinds.map(kind => [kind.id, kind]));

// 选题专题：沿用 ?data= 的旧链接，作为跨领域的精编视图保留。
const topicTitles = {
  "single-cell": ["单细胞数据", "Single-cell data"],
  spatial: ["空间转录组数据", "Spatial transcriptomics"],
  "stress-multiomics": ["胁迫相关多组学", "Stress-related multi-omics"],
  atac: ["ATAC 数据", "ATAC data"],
  pangenome: ["泛基因组数据", "Pangenome data"],
  "stress-databases": ["植物胁迫数据库", "Plant stress databases"],
  modifications: ["蛋白与表观修饰", "Protein and chromatin modifications"],
};
const topicKey = params.get("data");
const topicGroups = topicKey && dataTopics[topicKey] ? dataTopics[topicKey] : null;
const topicRows = new Map();
if (topicGroups) {
  for (const row of catalog) {
    const group = topicGroups.findIndex(([, , includes]) => includes(row));
    if (group !== -1) topicRows.set(row, group);
  }
}

const state = {
  q: params.get("q") || "",
  domain: domainById.has(params.get("domain")) ? params.get("domain") : "",
  type: "",
  kind: kindById.has(params.get("kind")) ? params.get("kind") : "",
  crop: params.get("crop") || "",
  order: ["asc", "desc", "relevance"].includes(params.get("order")) ? params.get("order")
    : (params.get("q") ? "relevance" : "desc"),
};
if (typeById.has(params.get("type"))) {
  state.type = params.get("type");
  state.domain = typeById.get(state.type).domain;
}

const docs = new Map(catalog.map(row => [row, resourceSearch.documentFor({
  ids: [row.accession, row.related_accession],
  titles: [row.name, row.name_en],
  fields: [row.summary, row.summary_en, row.access, row.access_en, row.accession,
    row.related_accession, row.omics, row.category, row.theme, row.crop, row.domain,
    row.domain_en, row.datatype, row.datatype_en, row.kind_zh, row.kind_en,
    row.published, row.resource, row.paper, row.related_url, row.related_label, row.scope,
    english[row.category], english[row.crop], english[row.theme],
    ...row.omics.split("；").map(tech => english[tech])],
})]));

function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function externalLink(label, href) {
  const item = element("a", label);
  item.href = href;
  item.target = "_blank";
  item.rel = "noopener noreferrer";
  return item;
}

function localised(href) {
  const url = new URL(href, location.href);
  if (locale === "en") url.searchParams.set("lang", "en");
  return url.href;
}

function currentRows() {
  const terms = resourceSearch.compile(state.q);
  const searched = catalog.filter(row => resourceSearch.score(docs.get(row), terms, state.q) >= 0);
  const byCrop = row => !state.crop || row.crop === state.crop;
  const byKind = row => !state.kind || row.kind === state.kind;
  const byLevel = row => (!state.domain || row.domain === domainById.get(state.domain).zh)
    && (!state.type || row.datatype === typeById.get(state.type).zh);
  const scoped = searched.filter(row => byCrop(row) && byKind(row));
  return {
    scoped,
    pooled: scoped.filter(byLevel),
    cropPool: searched.filter(row => byKind(row) && byLevel(row)),
    kindPool: searched.filter(row => byCrop(row) && byLevel(row)),
  };
}

function updateFacetLabels({ cropPool, kindPool }) {
  const tally = (rows, key) => rows.reduce((map, row) => map.set(row[key], (map.get(row[key]) || 0) + 1), new Map());
  const crops = tally(cropPool, "crop");
  const kinds = tally(kindPool, "kind");
  for (const option of ui.scope.options) {
    const base = option.dataset.base || option.textContent;
    option.dataset.base = base;
    option.textContent = `${base} (${option.value ? crops.get(option.value) || 0 : cropPool.length})`;
  }
  for (const option of ui.kind.options) {
    const base = option.dataset.base || option.textContent;
    option.dataset.base = base;
    option.textContent = `${base} (${option.value ? kinds.get(option.value) || 0 : kindPool.length})`;
  }
}

function sortRows(rows) {
  return [...rows].sort((left, right) => {
    if (state.order === "relevance") {
      const terms = resourceSearch.compile(state.q);
      const delta = resourceSearch.score(docs.get(right), terms, state.q)
        - resourceSearch.score(docs.get(left), terms, state.q);
      if (delta) return delta;
    }
    if (Boolean(left.published) !== Boolean(right.published)) return left.published ? -1 : 1;
    const direction = state.order === "asc" ? 1 : -1;
    return direction * left.published.localeCompare(right.published)
      || (locale === "en" ? left.name_en.localeCompare(right.name_en, "en") : left.name.localeCompare(right.name, "zh-CN"));
  });
}

function card(row) {
  const item = element("article");
  const badge = element("span", locale === "en" ? row.kind_en : row.kind_zh, "kind");
  badge.dataset.kind = row.kind;
  const meta = element("div", [
    row.published || translate("dateUnknown"),
    translate(row.crop),
    locale === "en" ? row.datatype_en : row.datatype,
    [row.accession, row.related_accession].filter(Boolean).join(" / "),
  ].filter(Boolean).join(" · "), "meta");
  item.append(badge, meta, element("h3", locale === "en" ? row.name_en : row.name),
    element("p", locale === "en" ? row.summary_en : row.summary),
    element("p", locale === "en" ? row.access_en : row.access, "access"));
  const links = element("div", "", "links");
  links.append(externalLink(translate("open"), row.resource), externalLink(translate("paper"), row.paper));
  if (row.related_url) links.append(externalLink(`${row.related_label} ↗`, row.related_url));
  item.append(links);
  return item;
}

function renderStats() {
  const crops = new Set(catalog.map(row => row.crop));
  const types = hierarchy.reduce((sum, domain) => sum + domain.types.length, 0);
  const entries = [
    [catalog.length, locale === "en" ? "resources" : "条资源"],
    [hierarchy.length, locale === "en" ? "domains" : "个领域"],
    [types, locale === "en" ? "data types" : "个数据类型"],
    [crops.size, locale === "en" ? "crops" : "种作物"],
  ];
  ui.stats.replaceChildren(...entries.map(([value, name]) => {
    const wrapper = element("div");
    wrapper.append(element("dd", String(value)), element("dt", name));
    return wrapper;
  }));
}

function renderDomains(pooled) {
  ui.domainGrid.replaceChildren(...hierarchy.map(domain => {
    const count = pooled.filter(row => row.domain === domain.zh).length;
    const button = element("button", "", "domain-card");
    button.type = "button";
    button.dataset.domain = domain.id;
    button.setAttribute("aria-pressed", String(state.domain === domain.id));
    if (!count) button.classList.add("is-zero");
    const top = element("span", "", "dc-top");
    top.append(element("span", locale === "en" ? domain.en : domain.zh, "dc-name"), element("span", `${count}`, "dc-count"));
    button.append(element("span", "", "dc-bar"), top);
    button.append(element("span", locale === "en" ? domain.zh : domain.en, "dc-en"));
    button.addEventListener("click", () => {
      const select = state.domain !== domain.id;
      state.domain = select ? domain.id : "";
      state.type = "";
      syncUrl();
      render();
      if (select) node("#level-type").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    return button;
  }));
}

function renderTypes(pooled) {
  ui.typeSection.hidden = !state.domain;
  if (!state.domain) return;
  const domain = domainById.get(state.domain);
  const rows = pooled.filter(row => row.domain === domain.zh);
  ui.typeHint.textContent = locale === "en"
    ? `${domain.en} · ${rows.length} resources in ${domain.types.length} data types`
    : `${domain.zh} · ${rows.length} 条资源，共 ${domain.types.length} 个数据类型`;
  const chips = [{ id: "", zh: locale === "en" ? "All data types" : "全部数据类型", en: "", count: rows.length }];
  for (const type of domain.types) {
    chips.push({ id: type.id, zh: type.zh, en: type.en,
      count: rows.filter(row => row.datatype === type.zh).length });
  }
  ui.typeRow.replaceChildren(...chips.map(type => {
    const chip = element("button", "", "type-chip");
    chip.type = "button";
    if (!type.count) chip.classList.add("is-zero");
    chip.setAttribute("aria-pressed", String(state.type === type.id));
    chip.append(element("span", locale === "en" && type.en ? type.en : type.zh), element("span", String(type.count), "n"));
    chip.addEventListener("click", () => {
      state.type = type.id;
      syncUrl();
      render();
    });
    return chip;
  }));
}

function renderCrumbs() {
  const parts = [];
  const home = element("a", locale === "en" ? "All resources" : "全部资源");
  home.href = localised("./");
  home.addEventListener("click", event => {
    event.preventDefault();
    state.domain = state.type = "";
    syncUrl();
    render();
  });
  parts.push(home);
  if (topicGroups) {
    parts.push(element("span", "›", "sep"), element("span", pick({ zh: topicTitles[topicKey][0], en: topicTitles[topicKey][1] }), "current"));
  } else if (state.domain) {
    parts.push(element("span", "›", "sep"));
    const domain = domainById.get(state.domain);
    parts.push(element("span", pick(domain), state.type ? "" : "current"));
    if (state.type) {
      parts.push(element("span", "›", "sep"), element("span", pick(typeById.get(state.type)), "current"));
    }
  } else {
    parts.push(element("span", "›", "sep"), element("span", locale === "en" ? "All domains" : "全部领域", "current"));
  }
  ui.crumbs.replaceChildren(...parts);
}

function render() {
  const { scoped, pooled, cropPool, kindPool } = currentRows();
  updateFacetLabels({ cropPool, kindPool });
  renderStats();
  renderDomains(scoped);
  renderTypes(scoped);
  renderCrumbs();

  const visible = topicGroups ? pooled.filter(row => topicRows.has(row)) : pooled;
  const rows = sortRows(visible);

  const units = locale === "en" ? ["resources", "shown"] : ["条资源", "显示"];
  ui.count.textContent = topicGroups
    ? `${rows.length}${locale === "en" ? " resources" : " 条资源"}`
    : `${units[1]} ${rows.length} / ${catalog.length} ${units[0]}`;

  const fragment = document.createDocumentFragment();
  if (topicGroups) {
    for (const [index, group] of topicGroups.entries()) {
      const groupRows = rows.filter(row => topicRows.get(row) === index);
      if (!groupRows.length) continue;
      const section = element("section", "", "topic-group");
      const heading = element("h3", locale === "en" ? group[1] : group[0]);
      heading.id = `topic-group-${index}`;
      section.setAttribute("aria-labelledby", heading.id);
      const grid = element("div", "", "topic-cards");
      for (const row of groupRows) grid.append(card(row));
      section.append(heading, grid);
      fragment.append(section);
    }
  } else {
    for (const row of rows) fragment.append(card(row));
  }
  if (!rows.length) fragment.append(element("p", translate("empty")));
  ui.results.replaceChildren(fragment);

  ui.searchStress.hidden = !state.q.trim();
  ui.searchStress.href = resourceSearch.updateUrl(new URL("stress.html", location.href),
    { q: state.q.trim(), lang: locale === "en" ? "en" : "" });
}

function syncUrl() {
  const url = new URL(location.href);
  const fields = {
    q: state.q.trim(), domain: state.domain, type: state.type, kind: state.kind,
    crop: state.crop, data: topicGroups ? topicKey : "",
    order: state.order === (state.q.trim() ? "relevance" : "desc") ? "" : state.order,
  };
  resourceSearch.updateUrl(url, fields);
  history.replaceState(null, "", url);
}

function renderTopics() {
  ui.topicNav.replaceChildren(...Object.entries(topicTitles).map(([key, [zh, en]]) => {
    const link = element("a", locale === "en" ? en : zh);
    link.href = localised(`?data=${key}`);
    return link;
  }));
}

function fillSelects() {
  const crops = [...new Set(catalog.map(row => row.crop))];
  const cropLabel = locale === "en" ? "All crops" : "全部作物";
  ui.scope.replaceChildren(element("option", cropLabel), ...crops.map(crop => {
    const option = element("option", translate(crop));
    option.value = crop;
    return option;
  }));
  ui.scope.firstChild.value = "";
  ui.scope.value = crops.includes(state.crop) ? state.crop : "";

  const kindLabel = locale === "en" ? "All types" : "全部类型";
  ui.kind.replaceChildren(element("option", kindLabel), ...resourceKinds.map(kind => {
    const option = element("option", pick(kind));
    option.value = kind.id;
    return option;
  }));
  ui.kind.firstChild.value = "";
  ui.kind.value = state.kind;
}

function updateLanguage() {
  const useEnglish = locale === "en";
  document.documentElement.lang = locale;
  document.title = topicGroups
    ? `${topicTitles[topicKey][useEnglish ? 1 : 0]} · ${translate("heading")}`
    : translate("heading");
  ui.language.textContent = useEnglish ? "中文" : "English";
  ui.language.lang = useEnglish ? "zh-CN" : "en";
  for (const [el, text] of staticLabels) el.textContent = useEnglish ? translate(el.dataset.i18n) : text;
  ui.query.placeholder = translate("placeholder");
  fillSelects();
  renderTopics();
  render();
}

ui.query.value = state.q;
ui.order.value = state.order;
ui.query.addEventListener("input", () => {
  state.q = ui.query.value;
  if (state.q.trim() && state.order === "desc") { state.order = "relevance"; ui.order.value = "relevance"; }
  if (!state.q.trim() && state.order === "relevance") { state.order = "desc"; ui.order.value = "desc"; }
  syncUrl();
  render();
});
ui.scope.addEventListener("change", () => { state.crop = ui.scope.value; syncUrl(); render(); });
ui.kind.addEventListener("change", () => { state.kind = ui.kind.value; syncUrl(); render(); });
ui.order.addEventListener("change", () => { state.order = ui.order.value; syncUrl(); render(); });
ui.clear.addEventListener("click", () => {
  Object.assign(state, { q: "", domain: "", type: "", kind: "", crop: "", order: "desc" });
  ui.query.value = "";
  ui.order.value = "desc";
  ui.scope.value = "";
  ui.kind.value = "";
  syncUrl();
  render();
  ui.query.focus();
});

// 查询中若带有 ?data= 专题，需要隐藏层级导航，避免与专题分组重复。
if (topicGroups) {
  node("#level-domain").hidden = true;
  ui.typeSection.hidden = true;
}

const examples = { flood: ["水稻耐淹", "rice flooding"], glyco: ["糖基化", "glycosylation"], accession: ["GSE232863", "GSE232863"] };
for (const button of document.querySelectorAll("[data-example]")) {
  button.addEventListener("click", () => {
    state.q = examples[button.dataset.example][Number(locale === "en")];
    state.domain = state.type = "";
    state.order = "relevance";
    ui.query.value = state.q;
    ui.order.value = "relevance";
    syncUrl();
    render();
    ui.query.focus();
  });
}

ui.language.addEventListener("click", () => {
  locale = locale === "en" ? "zh-CN" : "en";
  const url = new URL(location.href);
  if (locale === "en") url.searchParams.set("lang", "en");
  else url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  updateLanguage();
});

updateLanguage();
