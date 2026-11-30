"use strict";

const query = document.querySelector("#query");
const category = document.querySelector("#category");
const scope = document.querySelector("#scope");
const order = document.querySelector("#order");
const results = document.querySelector("#results");
const count = document.querySelector("#count");
const quick = document.querySelector("#quick");
const language = document.querySelector("#language");
const staticLabels = new Map([...document.querySelectorAll("[data-i18n]")]
  .map(node => [node, node.textContent]));
let locale = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh-CN";
const topicLinks = [...document.querySelectorAll("[data-topic]")];
const requestedTopic = new URLSearchParams(location.search).get("data");
const topicLink = topicLinks.find(node => node.dataset.topic === requestedTopic);
const topicGroups = topicLink ? dataTopics[requestedTopic] : [];
const topicRows = new Map();
if (topicLink) {
  topicLink.setAttribute("aria-current", "page");
  document.querySelector("#topic-heading").hidden = false;
  document.querySelector("#catalog-download").hidden = true;
  quick.hidden = true;
  for (const row of catalog) {
    const group = topicGroups.findIndex(([, , includes]) => includes(row));
    if (group !== -1) topicRows.set(row, group);
  }
}
const visibleCatalog = topicLink ? [...topicRows.keys()] : catalog;
const translate = key => (locale === "en" ? english : chinese)[key] || key;

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function link(label, href) {
  const node = element("a", label);
  node.href = href;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}

const categoryValues = topicLink
  ? topicGroups.map(([label], index) => [label, String(index)]).filter(([, index]) => [...topicRows.values()].includes(Number(index)))
  : [...new Set(catalog.flatMap(row => [row.category, row.theme]))].map(label => [label, label]);
for (const [group, value] of categoryValues) {
  const option = element("option", group);
  option.value = value;
  category.append(option);
}

for (const crop of new Set(visibleCatalog.map(row => row.crop))) {
  const option = element("option", crop);
  option.value = crop;
  scope.append(option);
}

const shortcuts = [
  ["all", ""],
  ["omics", "omics"],
  ["modifications", "modifications"],
  ["NCBI", "ncbi"],
  ["EMBL-EBI", "ebi"],
  ["水稻耐淹与低氧", "水稻耐淹与低氧"],
  ["非生物胁迫", "非生物胁迫"],
  ["复合胁迫", "复合胁迫"],
  ["病虫害抗性", "病虫害抗性"],
  ["高产稳产与品质", "高产稳产与品质"],
  ["singleCell", "单细胞数据"],
  ["空间转录组", "空间转录组"],
  ["platforms", "育种平台与标准"],
  ["组学分析工具", "组学分析工具"],
];
const omicsDataCategories = new Set([
  "单细胞数据", "空间转录组", "转录组", "表观与调控",
  "蛋白质组", "代谢组", "多组学研究数据", "水稻耐淹与低氧",
]);
const modificationCategories = new Set(["DNA 甲基化", "组蛋白修饰", "RNA 修饰", "蛋白质翻译后修饰", "N-糖基化", "O-糖基化", "赖氨酸酰化"]);
const presets = {
  omics: new Set([...omicsDataCategories, ...modificationCategories]),
  modifications: modificationCategories,
};
let preset = "";

for (const [label, value] of shortcuts) {
  const button = element("button", label);
  button.type = "button";
  button.dataset.value = value;
  button.dataset.label = label;
  button.addEventListener("click", () => {
    preset = presets[value] || value === "ncbi" || value === "ebi" ? value : "";
    category.value = preset ? "" : value;
    render();
  });
  quick.append(button);
}

function card(row) {
  const node = element("article", "");
  const labels = [row.published || translate("dateUnknown"), translate(row.crop), translate(row.category), [row.accession, row.related_accession].filter(Boolean).join(" / "),
    row.omics.split("；").map(translate).join(locale === "en" ? "; " : "；")].filter(Boolean);
  node.append(element("div", labels.join(" · "), "meta"));
  node.append(element("h3", locale === "en" ? row.name_en : row.name));
  node.append(element("p", locale === "en" ? row.summary_en : row.summary));
  node.append(element("p", locale === "en" ? row.access_en : row.access, "access"));
  const links = element("div", "", "links");
  links.append(link(translate("open"), row.resource), link(translate("paper"), row.paper));
  if (row.related_url) links.append(link(`${row.related_label} ↗`, row.related_url));
  node.append(links);
  return node;
}

function render() {
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = visibleCatalog.filter(row => {
    if (presets[preset] && !presets[preset].has(row.category)) return false;
    if ((preset === "ncbi" || preset === "ebi") && !row[preset]) return false;
    if (category.value) {
      const matchingCategory = topicLink ? String(topicRows.get(row)) === category.value
        : [row.category, row.theme].includes(category.value);
      if (!matchingCategory) return false;
    }
    if (scope.value && scope.value !== row.crop) return false;
    const text = [...Object.values(row), english[row.category], english[row.crop], ...row.omics.split("；").map(tech => english[tech])].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  matches.sort((left, right) => {
    if (Boolean(left.published) !== Boolean(right.published)) return left.published ? -1 : 1;
    const direction = order.value === "asc" ? 1 : -1;
    return direction * left.published.localeCompare(right.published) || (locale === "en" ? left.name_en.localeCompare(right.name_en, "en") : left.name.localeCompare(right.name, "zh-CN"));
  });
  const active = preset || category.value;
  for (const button of quick.children) {
    button.setAttribute("aria-pressed", String(button.dataset.value === active));
  }
  count.textContent = `${matches.length} / ${visibleCatalog.length}${locale === "en" ? " resources" : " 条资源"}`;
  const fragment = document.createDocumentFragment();
  if (topicLink) {
    for (const [index, [zh, en]] of topicGroups.entries()) {
      const groupRows = matches.filter(row => topicRows.get(row) === index);
      if (!groupRows.length) continue;
      const section = element("section", "", "topic-group");
      const heading = element("h3", locale === "en" ? en : zh);
      heading.id = `topic-group-${index}`;
      section.setAttribute("aria-labelledby", heading.id);
      const cards = element("div", "", "topic-cards");
      for (const row of groupRows) cards.append(card(row));
      section.append(heading, cards);
      fragment.append(section);
    }
  } else {
    for (const row of matches) fragment.append(card(row));
  }
  if (!matches.length) fragment.append(element("p", translate("empty")));
  results.replaceChildren(fragment);
}

query.addEventListener("input", () => {
  if (query.value.trim() && preset !== "ncbi" && preset !== "ebi") preset = "";
  render();
});
scope.addEventListener("change", render);
order.addEventListener("change", render);
category.addEventListener("change", () => {
  preset = "";
  render();
});
document.querySelector("#clear").addEventListener("click", () => {
  query.value = category.value = scope.value = "";
  preset = "";
  order.value = "desc";
  render();
});
const tabs = [...document.querySelectorAll(".view-tabs [role=tab]")];
const stressPanel = document.querySelector("#stress-panel");
let stressFrame;
let stressResizeObserver;

function syncStressLanguage() {
  if (!stressFrame) return;
  stressFrame.title = document.querySelector("#stress-tab").textContent;
  stressFrame.contentWindow?.postMessage({ stressLanguage: locale }, location.origin);
}

function selectTab(tab, updateUrl = false) {
  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute("aria-selected", selected);
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
  }
  const showStress = tab.id === "stress-tab";
  if (showStress && !stressFrame) {
    stressFrame = document.createElement("iframe");
    stressFrame.title = tab.textContent;
    stressFrame.src = locale === "en" ? "stress.html?embedded=1&lang=en" : "stress.html?embedded=1";
    stressFrame.addEventListener("load", () => {
      syncStressLanguage();
      stressResizeObserver?.disconnect();
      const body = stressFrame.contentDocument.body;
      stressResizeObserver = new ResizeObserver(() => {
        if (!stressPanel.hidden) stressFrame.style.height = Math.ceil(body.getBoundingClientRect().height) + "px";
      });
      stressResizeObserver.observe(body);
    });
    stressPanel.append(stressFrame);
  }
  if (updateUrl) {
    const url = new URL(location.href);
    if (showStress) url.searchParams.set("view", "stress");
    else url.searchParams.delete("view");
    history.replaceState(null, "", url);
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => selectTab(tab, true));
  tab.addEventListener("keydown", event => {
    const next = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].focus();
    selectTab(tabs[next], true);
  });
}

function updateLanguage() {
  const useEnglish = locale === "en";
  document.documentElement.lang = locale;
  document.title = translate("heading");
  language.textContent = useEnglish ? "中文" : "English";
  language.lang = useEnglish ? "zh-CN" : "en";
  for (const [node, label] of staticLabels) {
    node.textContent = useEnglish ? translate(node.dataset.i18n) : label;
  }
  syncStressLanguage();
  query.placeholder = translate("placeholder");
  quick.setAttribute("aria-label", translate("quickLabel"));
  document.querySelector(".controls").setAttribute("aria-label", translate("controlsLabel"));
  results.setAttribute("aria-label", translate("resultsLabel"));
  for (const option of [...category.options, ...scope.options]) {
    if (option.value) option.textContent = translate(option.value);
  }
  const localizedUrl = (href) => {
    const url = new URL(href, location.href);
    if (useEnglish) url.searchParams.set("lang", "en");
    return url.href;
  };
  for (const node of topicLinks) node.href = localizedUrl(`?data=${node.dataset.topic}`);
  document.querySelector("#stressdb-index").href = localizedUrl("stress.html?source=StressDB");
  const related = document.querySelector("#related-stress-data");
  related.hidden = !["stress-multiomics", "stress-databases"].includes(requestedTopic);
  for (const node of related.querySelectorAll("a")) {
    const href = new URL(node.href);
    href.searchParams.delete("lang");
    node.href = localizedUrl(href);
  }
  document.querySelector("#all-resources").href = localizedUrl("./");
  if (topicLink) {
    document.querySelector("#topic-title").textContent = topicLink.textContent;
    document.title = `${topicLink.textContent} · ${translate("heading")}`;
    document.querySelector('[data-i18n="categories"]').textContent = useEnglish ? english.subcategory : "数据子类";
    category.options[0].textContent = useEnglish ? english.allSubtypes : "全部子类";
    for (const option of [...category.options].slice(1)) {
      option.textContent = topicGroups[Number(option.value)][useEnglish ? 1 : 0];
    }
  }
  for (const button of quick.children) button.textContent = translate(button.dataset.label);
  render();
}

language.addEventListener("click", () => {
  locale = locale === "en" ? "zh-CN" : "en";
  const url = new URL(location.href);
  if (locale === "en") url.searchParams.set("lang", "en");
  else url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  updateLanguage();
});

updateLanguage();
selectTab(tabs[Number(new URLSearchParams(location.search).get("view") === "stress")]);
