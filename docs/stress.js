"use strict";

const labels = {
  zh: {back:"返回主目录 ↗", title:"植物胁迫数据索引", intro:"检索 GEO、BioStudies、ENA 和 StressDB 的记录。",
    "query-label":"关键词","source-label":"来源","review-label":"核对状态",all:"全部来源","all-review":"全部状态",
    reviewed:"已匹配主目录",candidate:"待核对候选",download:"下载索引 CSV ↓",prev:"上一页",next:"下一页",
    placeholder:"登录号、物种或胁迫",note:"作物和胁迫分类参考档案标题、主目录与 StressDB 标签。组学筛选依据 StressDB 的档案来源与元数据。缺少标签的记录可用登录号检索，实验条件请查源库。",
    audit:"逐轮检索记录 ↗","crop-label":"作物","topic-label":"胁迫类型","all-crops":"全部作物","all-topics":"全部胁迫",
    quickFlood:"水稻耐淹／低氧",quickDrought:"玉米干旱",quickSalt:"小麦盐胁迫",reset:"清除筛选", loading:"正在加载…",failed:"索引加载失败，可直接下载 CSV。",paper:"来源论文 ↗", pubmed:"PubMed 文献 ↗",
    "omics-label":"组学类型","all-omics":"全部类型",transcriptomics:"转录组",proteomics:"蛋白质组",metabolomics:"代谢组",
    metadata_only:"仅元数据",complete_expression:"完整表达",partial_expression:"部分表达",
    conflict:"原始档案登录号与 StressDB 描述不符",noArchive:"缺少可核对的原始档案入口",
    catalogSearch:"用同一关键词搜资源目录 ↗",openSearch:"在独立页打开当前检索 ↗",empty:"没有匹配的档案。可清除筛选或更换关键词。",
    count:(n,total)=>`${n} / ${total} 个分组`},
  en: {back:"Main catalog ↗",title:"Plant Stress Dataset Index",intro:"Search records from GEO, BioStudies, ENA and StressDB.",
    "query-label":"Keyword","source-label":"Source","review-label":"Review status",all:"All sources","all-review":"All statuses",
    reviewed:"Matched to curated catalog",candidate:"Candidate awaiting review",download:"Download index CSV ↓",prev:"Previous",next:"Next",
    placeholder:"Accession, species or stress",note:"Crop and stress filters use archive titles, curated names and StressDB labels. Omics filters use StressDB archive sources and metadata. Search untagged records by accession and check the source for experimental conditions.",
    audit:"Harvest rounds and query log ↗","crop-label":"Crop","topic-label":"Stress type","all-crops":"All crops","all-topics":"All stresses",
    quickFlood:"Rice flooding / low oxygen",quickDrought:"Maize drought",quickSalt:"Wheat salinity",reset:"Clear filters",loading:"Loading…",failed:"Could not load the index. Download the CSV directly.",paper:"Source paper ↗",pubmed:"PubMed record ↗",
    "omics-label":"Omics type","all-omics":"All types",transcriptomics:"Transcriptomics",proteomics:"Proteomics",metabolomics:"Metabolomics",
    metadata_only:"Metadata only",complete_expression:"Complete expression",partial_expression:"Partial expression",
    conflict:"Archive accession conflicts with the StressDB description",noArchive:"No source archive link",
    catalogSearch:"Search the resource catalog for this query ↗",openSearch:"Open this search on a standalone page ↗",empty:"No matching archives. Clear filters or try a different query.",
    count:(n,total)=>`${n} / ${total} groups`},
};
const get = id => document.getElementById(id);
const pageSize = 30;
const groups = new Map();
let locale = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh";
let page = 0;
let loadState = "loading";
const filters = [["crop", stressCrops], ["topic", stressTopics]];
const groupTags = new Map();
const indexedGroups = [];
const facetSelects = Object.fromEntries(["crop", "topic", "source", "omics", "review"].map(id => [id, get(id)]));
const query = get("query");
const embedded = new URLSearchParams(location.search).get("embedded") === "1" && window.parent !== window;
const shortcuts = [
  ["quickFlood", "rice", "flood"], ["quickDrought", "maize", "drought"],
  ["quickSalt", "wheat", "salt"], ["reset", "", ""],
];

function textElement(tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

function makeLink(label, url) {
  const a = textElement("a", label);
  a.href = url;
  if (document.body.classList.contains("embedded-stress")) {
    a.target = "_blank";
    a.rel = "noopener";
  }
  return a;
}

function render() {
  const copy = labels[locale];
  if (loadState) {
    get("count").textContent = copy[loadState];
    get("prev").disabled = get("next").disabled = true;
    return;
  }
  const raw = query.value.trim();
  const terms = resourceSearch.compile(raw);
  const qualified = indexedGroups.flatMap(item => {
    const score = resourceSearch.score(item.index, terms, raw);
    return score < 0 ? [] : [{ ...item, score }];
  });
  const matches = resourceSearch.applyFacets(facetSelects, qualified)
    .sort((a, b) => b.score - a.score).map(item => item.records);
  const catalog = get("catalog-search");
  catalog.hidden = !raw;
  catalog.href = resourceSearch.updateUrl(new URL("./", location.href), { q: raw, lang: locale === "en" ? "en" : "" });
  get("open-search").hidden = !embedded;
  get("open-search").href = searchUrl(new URL("stress.html", location.href));
  get("count").textContent = copy.count(matches.length, groups.size);
  get("prev").disabled = page === 0;
  get("next").disabled = (page + 1) * pageSize >= matches.length;
  get("page-position").textContent = matches.length ? `${page + 1} / ${Math.ceil(matches.length / pageSize)}` : "";
  const fragment = document.createDocumentFragment();
  if (!matches.length) fragment.append(textElement("p", copy.empty));
  for (const records of matches.slice(page * pageSize, (page + 1) * pageSize)) {
    const reviewed = records.find(r => r.catalog_paper);
    const first = reviewed || records[0];
    const card = document.createElement("article");
    const tags = groupTags.get(first.group);
    const languageIndex = locale === "en" ? 2 : 1;
    const descriptors = [...stressCrops.filter(([key]) => tags.crops.includes(key)),
                         ...stressTopics.filter(([key]) => tags.topics.includes(key))].map(row => row[languageIndex]);
    const meta = textElement("div", [first.group, reviewed ? copy.reviewed : copy.candidate, ...descriptors].join(" · "));
    meta.className = "meta";
    const title = reviewed ? (locale === "en" ? first.catalog_name_en : first.catalog_name) : first.title;
    const links = document.createElement("div");
    links.className = "links";
    const archiveUrls = new Set(records.filter(row => row.source !== "StressDB").map(row => row.url));
    for (const row of records) {
      if (row.source !== "StressDB") {
        links.append(makeLink(`${row.source} · ${row.accession} ↗`, row.url));
        continue;
      }
      const note = ["StressDB", row.experiment_id, row.species, row.stress_type, copy[row.omics_type],
        copy[row.data_status] || row.data_status, row.link_status ? `${copy.conflict} (${row.external_id})` : (!row.url ? copy.noArchive : "")]
        .filter(Boolean).join(" · ");
      const info = textElement("p", note);
      info.className = "meta";
      card.append(info);
      if (row.url && !archiveUrls.has(row.url)) {
        archiveUrls.add(row.url);
        links.append(makeLink(`${row.archive || "StressDB"} · ${row.accession} ↗`, row.url));
      }
    }
    const pmids = new Set(records.flatMap(row => row.pubmed.split(" | ").filter(id => /^\d+$/.test(id))));
    if (reviewed) links.append(makeLink(copy.paper, first.catalog_paper));
    else for (const id of pmids) links.append(makeLink(`${copy.pubmed} ${id}`, `https://pubmed.ncbi.nlm.nih.gov/${id}/`));
    card.prepend(meta,textElement("h3", title || first.group));
    card.append(links);
    fragment.append(card);
  }
  get("results").replaceChildren(fragment);
}

function applyLocale() {
  const copy = labels[locale];
  document.documentElement.lang = locale === "en" ? "en" : "zh-CN";
  document.title = copy.title;
  for (const id of ["back","title","intro","query-label","source-label","omics-label","all-omics","transcriptomics","proteomics","metabolomics","review-label","crop-label","topic-label","all-crops","all-topics","all","all-review","reviewed","candidate","download","prev","next","note","audit"]) {
    get(id).textContent = copy[id];
  }
  query.placeholder = copy.placeholder;
  get("catalog-search").textContent = copy.catalogSearch;
  get("open-search").textContent = copy.openSearch;
  const stressdb = get("stressdb-index");
  stressdb.href = locale === "en" ? "stressdb.html?lang=en" : "stressdb.html";
  stressdb.textContent = locale === "en" ? "StressDB experiment index ↗" : "StressDB 实验索引 ↗";
  get("back").href = locale === "en" ? "./?lang=en" : "./";
  get("language").textContent = locale === "en" ? "中文" : "English";
  for (const [id, choices] of filters) {
    for (const [key, zh, en] of choices) get(`${id}-${key}`).textContent = locale === "en" ? en : zh;
  }
  for (const select of Object.values(facetSelects)) {
    for (const option of select.options) {
      option.dataset.label = copy[option.id] || option.dataset.label || option.textContent;
    }
  }
  for (const [key] of shortcuts) get(key).textContent = copy[key];
  render();
}

for (const [id, choices] of filters) {
  for (const [key] of choices) {
    const option = textElement("option", "");
    option.id = `${id}-${key}`;
    option.value = key;
    get(id).append(option);
  }
}
for (const [key, crop, topic] of shortcuts) {
  const button = textElement("button", "");
  button.id = key;
  button.type = "button";
  button.addEventListener("click", () => {
    get("crop").value = crop;
    get("topic").value = topic;
    get("query").value = get("source").value = get("review").value = get("omics").value = "";
    searchChanged();
  });
  get("stress-shortcuts").append(button);
}

function searchUrl(url) {
  const fields = Object.fromEntries(Object.entries(facetSelects).map(([key, field]) => [key, field.value]));
  return resourceSearch.updateUrl(url, { ...fields, q: query.value.trim(), lang: locale === "en" ? "en" : "" });
}

function searchChanged() {
  page = 0;
  history.replaceState(null, "", searchUrl(new URL(location.href)));
  render();
}

query.addEventListener("input", searchChanged);
for (const select of Object.values(facetSelects)) select.addEventListener("change", searchChanged);
get("prev").addEventListener("click", () => { page -= 1; render(); });
get("next").addEventListener("click", () => { page += 1; render(); });
get("language").addEventListener("click", () => {
  locale = locale === "en" ? "zh" : "en";
  const url = new URL(location.href);
  if (locale === "en") url.searchParams.set("lang","en"); else url.searchParams.delete("lang");
  history.replaceState(null,"",url);
  applyLocale();
});
if (embedded) {
  document.body.classList.add("embedded-stress");
  for (const id of ["audit", "stressdb-index", "open-search", "catalog-search"]) {
    get(id).target = "_blank";
    get(id).rel = "noopener";
  }
  window.addEventListener("message", event => {
    if (event.origin !== location.origin || event.source !== window.parent) return;
    const next = event.data?.stressLanguage;
    if (next !== "en" && next !== "zh-CN") return;
    locale = next === "en" ? "en" : "zh";
    applyLocale();
  });
}
resourceSearch.restore({ query, selects: facetSelects });
applyLocale();
fetch("plant-stress-data.json").then(response => {
  if (!response.ok) throw new Error(response.status);
  return response.json();
}).then(rows => {
  for (const row of rows) {
    if (!groups.has(row.group)) groups.set(row.group, []);
    groups.get(row.group).push(row);
  }
  for (const [group, records] of groups) {
    const names = records.map(row => `${row.title} ${row.catalog_name} ${row.catalog_name_en} ${row.species || ""} ${row.stress_type || ""}`).join(" ");
    const tags = Object.fromEntries(filters.map(([key, options]) => [
      key, options.filter(([, , , pattern]) => pattern.test(names)).map(([value]) => value),
    ]));
    groupTags.set(group, { crops: tags.crop, topics: tags.topic });
    const tagLabels = filters.flatMap(([key, options]) => options.filter(([value]) => tags[key].includes(value))
      .flatMap(([, zh, en]) => [zh, en]));
    indexedGroups.push({
      records,
      index: resourceSearch.documentFor({
        ids: records.flatMap(row => [row.accession, row.external_id, row.experiment_id]),
        titles: records.flatMap(row => [row.title, row.catalog_name, row.catalog_name_en]),
        fields: [...tagLabels, ...records.flatMap(row => [
          row.accession, row.external_id, row.experiment_id, row.species, row.stress_type, row.archive,
          row.source, row.omics_type, row.pubmed,
        ])],
      }),
      facets: {
        ...tags,
        source: records.map(row => row.source),
        omics: records.map(row => row.omics_type).filter(Boolean),
        review: [records.some(row => row.catalog_paper) ? "yes" : "no"],
      },
    });
  }
  loadState = "";
  render();
}).catch(() => { loadState = "failed"; render(); });
