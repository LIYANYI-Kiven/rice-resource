"use strict";

const get = id => document.getElementById(id);
const url = new URL(location.href);
const useEnglish = url.searchParams.get("lang") === "en";
const message = (zh, en) => useEnglish ? en : zh;
const filters = ["species", "stress_type", "source", "data_status"];
const status = {
  metadata_only: ["仅元数据", "Metadata only"],
  complete_expression: ["完整表达数据", "Complete expression"],
  partial_expression: ["部分表达数据", "Partial expression"],
};
const missing = "unset";
const pageSize = 30;
let page = 0;
let rows = [];
let checked = "";

function label(value) {
  if (!value || value === missing) return message("源站未标注", "Not specified by source");
  return status[value]?.[Number(useEnglish)] || value;
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function render() {
  const query = get("query").value.trim().toLowerCase();
  const matches = rows.filter(row => Object.values(row).join(" ").toLowerCase().includes(query)
    && filters.every(id => !get(id).value || (row[id] || missing) === get(id).value));
  get("count").textContent = `${matches.length} / ${rows.length} ${message("条实验", "experiments")} · ${checked}`;
  get("prev").disabled = page === 0;
  get("next").disabled = (page + 1) * pageSize >= matches.length;
  const cards = matches.slice(page * pageSize, (page + 1) * pageSize).map(row => {
    const card = element("article", "");
    card.append(element("h3", row.title || row.experiment_id));
    const details = element("p", [row.experiment_id, row.species, label(row.stress_type), row.source, label(row.data_status)].filter(Boolean).join(" · "));
    details.className = "meta";
    card.append(details);
    if (row.link_status === "accession_conflict") {
      const warning = message("原始档案登录号与 StressDB 描述不符", "Archive accession conflicts with the StressDB description");
      card.append(element("p", `${warning} (${row.external_id})`));
    }
    if (row.source_url) {
      const link = element("a", message("打开原始档案 ↗", "Open source archive ↗"));
      link.href = row.source_url;
      link.target = "_blank";
      link.rel = "noopener";
      card.append(link);
    }
    return card;
  });
  get("results").replaceChildren(...cards);
}

document.documentElement.lang = message("zh-CN", "en");
if (useEnglish) {
  document.title = "StressDB experiment index";
  for (const node of document.querySelectorAll("[data-en]")) node.textContent = node.dataset.en;
  get("language").textContent = "中文";
  get("language").lang = "zh-CN";
  get("back").href = "./?view=stress&lang=en";
}
get("language").addEventListener("click", () => {
  if (useEnglish) url.searchParams.delete("lang");
  else url.searchParams.set("lang", "en");
  location.assign(url);
});
for (const [id, step] of [["prev", -1], ["next", 1]]) {
  get(id).addEventListener("click", () => {
    page += step;
    render();
    get("count").scrollIntoView();
  });
}

get("count").textContent = message("正在加载…", "Loading…");
fetch("stressdb.json").then(response => {
  if (!response.ok) throw new Error(response.status);
  return response.json();
}).then(snapshot => {
  ({ rows, checked } = snapshot);
  for (const id of filters) {
    const values = [...new Set(rows.map(row => row[id] || missing))].sort();
    get(id).append(new Option(message("全部", "All"), ""));
    for (const value of values) get(id).append(new Option(label(value), value));
  }
  for (const id of ["query", ...filters]) {
    get(id).addEventListener(id === "query" ? "input" : "change", () => {
      page = 0;
      render();
    });
  }
  render();
}).catch(() => {
  get("count").textContent = message("加载失败。可下载 CSV。", "Unable to load. The CSV is available.");
  get("prev").disabled = get("next").disabled = true;
});
