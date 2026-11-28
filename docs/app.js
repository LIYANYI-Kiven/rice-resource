"use strict";

const query = document.querySelector("#query");
const category = document.querySelector("#category");
const scope = document.querySelector("#scope");
const order = document.querySelector("#order");
const results = document.querySelector("#results");
const count = document.querySelector("#count");
const quick = document.querySelector("#quick");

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

for (const group of new Set(catalog.flatMap(row => [row.category, row.theme]))) {
  category.append(element("option", group));
}

for (const crop of new Set(catalog.map(row => row.crop))) {
  scope.append(element("option", crop));
}

const shortcuts = [
  ["全部资源", ""],
  ["多组学数据", "omics"],
  ["非生物胁迫", "非生物胁迫"],
  ["病虫害抗性", "病虫害抗性"],
  ["高产稳产与品质", "高产稳产与品质"],
  ["单细胞", "单细胞数据"],
  ["空间转录组", "空间转录组"],
  ["育种平台", "育种平台与标准"],
  ["组学分析工具", "组学分析工具"],
];
const omicsDataCategories = new Set([
  "单细胞数据", "空间转录组", "转录组", "表观与调控",
  "蛋白质组", "代谢组", "多组学研究数据",
]);
let omicsOnly = false;

for (const [label, value] of shortcuts) {
  const button = element("button", label);
  button.type = "button";
  button.dataset.value = value;
  button.addEventListener("click", () => {
    omicsOnly = value === "omics";
    category.value = omicsOnly ? "" : value;
    render();
  });
  quick.append(button);
}

function card(row) {
  const node = element("article", "");
  const labels = [row.published || "发表时间待核对", row.crop, row.category, row.accession, row.omics].filter(Boolean);
  node.append(element("div", labels.join(" · "), "meta"));
  node.append(element("h3", row.name));
  node.append(element("p", row.summary));
  node.append(element("p", row.access, "access"));
  const links = element("div", "", "links");
  links.append(link("打开资源 ↗", row.resource), link("来源论文 ↗", row.paper));
  node.append(links);
  return node;
}

function render() {
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = catalog.filter(row => {
    if (omicsOnly && !omicsDataCategories.has(row.category)) return false;
    if (category.value && ![row.category, row.theme].includes(category.value)) return false;
    if (scope.value && scope.value !== row.crop) return false;
    const text = Object.values(row).join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  matches.sort((left, right) => {
    if (Boolean(left.published) !== Boolean(right.published)) return left.published ? -1 : 1;
    const direction = order.value === "asc" ? 1 : -1;
    return direction * left.published.localeCompare(right.published) || left.name.localeCompare(right.name, "zh-CN");
  });
  const active = omicsOnly ? "omics" : category.value;
  for (const button of quick.children) {
    button.setAttribute("aria-pressed", String(button.dataset.value === active));
  }
  count.textContent = `${matches.length} / ${catalog.length} 条资源`;
  const fragment = document.createDocumentFragment();
  for (const row of matches) fragment.append(card(row));
  if (!matches.length) fragment.append(element("p", "没有匹配资源。可清除筛选或更换关键词。"));
  results.replaceChildren(fragment);
}

query.addEventListener("input", () => {
  if (query.value.trim()) omicsOnly = false;
  render();
});
scope.addEventListener("change", render);
order.addEventListener("change", render);
category.addEventListener("change", () => {
  omicsOnly = false;
  render();
});
document.querySelector("#clear").addEventListener("click", () => {
  query.value = category.value = scope.value = "";
  omicsOnly = false;
  order.value = "desc";
  render();
});
render();
