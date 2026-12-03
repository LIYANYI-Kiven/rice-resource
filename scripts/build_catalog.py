"""Build the static GitHub Pages catalog from its two maintained tables."""
import csv
import json
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GENERAL = {"GAPIT v4", "PLINK 1.9", "rMVP", "R/qtl2", "BGLR", "Primer3",
           "DESeq2", "WGCNA", "Seurat", "MCScanX", "BCFtools", "SnpEff", "Beagle 5",
           "TASSEL", "GEMMA", "Scanpy", "clusterProfiler", "NCBI GEO", "MetaboLights",
           "PRIDE", "PlantTFDB", "CropGS-Hub", "GWAS Atlas（水稻）", "Breedbase",
           "BrAPI", "Squidpy", "RhizoVision Explorer", "scPlant", "scPlantDB 植物细胞图谱数据库"}

# 层级一：领域。层级二：数据类型。层级三：资源条目（由 catalog 行本身构成）。
# 领域与数据类型的顺序即为网站导航顺序，新增条目时只需在 CATEGORY_LEVEL 中登记。
TAXONOMY = [
    ("germplasm", "种质与基因组", "Germplasm and genomes", [
        ("reference", "参考基因组与注释", "Reference genomes and annotation"),
        ("pangenome", "泛基因组与比较", "Pangenomes and comparative genomics"),
        ("variation", "群体变异与重测序", "Population variation and resequencing"),
        ("mapping", "性状定位与关联", "Trait mapping and association"),
    ]),
    ("expression", "转录与表观", "Transcription and epigenome", [
        ("atlas", "表达与共表达", "Expression atlases and co-expression"),
        ("transcriptome", "转录组与翻译组", "Transcriptome and translatome"),
        ("single-cell", "单细胞", "Single-cell"),
        ("spatial", "空间转录组", "Spatial transcriptomics"),
        ("chromatin", "染色质与 ATAC", "Chromatin and ATAC"),
        ("histone", "组蛋白修饰", "Histone modifications"),
        ("dna-methyl", "DNA 甲基化", "DNA methylation"),
        ("rna-mod", "RNA 修饰", "RNA modifications"),
    ]),
    ("protein", "蛋白质与修饰", "Proteins and modifications", [
        ("proteome", "蛋白质组", "Proteomics"),
        ("ptm", "磷酸化与修饰组", "Phospho- and PTM profiling"),
        ("n-glyco", "N-糖基化", "N-glycosylation"),
        ("o-glyco", "O-糖基化", "O-glycosylation"),
        ("lysine", "赖氨酸酰化", "Lysine acylation"),
    ]),
    ("stress", "胁迫与抗性", "Stress and resistance", [
        ("abiotic", "非生物胁迫", "Abiotic stress"),
        ("flooding", "淹水与低氧", "Flooding and hypoxia"),
        ("combined", "复合胁迫", "Combined stress"),
        ("pest", "病虫害抗性", "Disease and pest resistance"),
        ("stress-multi", "胁迫多组学", "Stress multi-omics"),
        ("stress-db", "胁迫数据库", "Stress databases"),
    ]),
    ("phenotype", "表型与育种", "Phenotypes and breeding", [
        ("yield", "产量与品质", "Yield and quality"),
        ("phenomics", "表型与多环境试验", "Phenomics and multi-environment trials"),
        ("platform", "育种平台与标准", "Breeding platforms and standards"),
    ]),
    ("tools", "工具与仓储", "Tools and repositories", [
        ("omics-tools", "组学分析工具", "Omics analysis tools"),
        ("breeding-tools", "遗传与育种工具", "Genetics and breeding tools"),
        ("repository", "数据仓储", "Data repositories"),
        ("pathway", "通路与功能注释", "Pathways and annotation"),
    ]),
]

# 原目录的单一“类别”字段映射到（领域, 数据类型）。
CATEGORY_LEVEL = {
    "参考基因组与基因功能": ("germplasm", "reference"),
    "种质、变异与泛基因组": ("germplasm", "pangenome"),
    "性状定位与标记": ("germplasm", "mapping"),
    "表达与调控": ("expression", "atlas"),
    "转录组": ("expression", "transcriptome"),
    "单细胞数据": ("expression", "single-cell"),
    "空间转录组": ("expression", "spatial"),
    "表观与调控": ("expression", "chromatin"),
    "组蛋白修饰": ("expression", "histone"),
    "DNA 甲基化": ("expression", "dna-methyl"),
    "RNA 修饰": ("expression", "rna-mod"),
    "蛋白质组": ("protein", "proteome"),
    "蛋白质翻译后修饰": ("protein", "ptm"),
    "N-糖基化": ("protein", "n-glyco"),
    "O-糖基化": ("protein", "o-glyco"),
    "赖氨酸酰化": ("protein", "lysine"),
    "非生物胁迫": ("stress", "abiotic"),
    "水稻耐淹与低氧": ("stress", "flooding"),
    "淹水与低氧": ("stress", "flooding"),
    "复合胁迫": ("stress", "combined"),
    "病虫害抗性": ("stress", "pest"),
    "多组学研究数据": ("stress", "stress-multi"),
    "植物胁迫数据库": ("stress", "stress-db"),
    "高产稳产与品质": ("phenotype", "yield"),
    "图像表型与多环境试验": ("phenotype", "phenomics"),
    "育种平台与标准": ("phenotype", "platform"),
    "组学分析工具": ("tools", "omics-tools"),
    "育种和机制分析工具": ("tools", "breeding-tools"),
    "组学数据与通路仓储": ("tools", "repository"),
    "通路与功能分析": ("tools", "pathway"),
}

# 少数条目需要比“类别”更细的数据类型，按资源名逐条指定。
NAME_LEVEL = {
    "大麦泛基因组研究的 1315 份材料重测序": ("germplasm", "variation"),
    "玉米 NAM 26 基因组": ("germplasm", "pangenome"),
    "RPAN": ("germplasm", "pangenome"),
    "PanOryza": ("germplasm", "pangenome"),
    "OryzaGenome 2.1": ("germplasm", "pangenome"),
    "Rice Gene Index": ("germplasm", "pangenome"),
    "GrameneOryza": ("germplasm", "pangenome"),
    "SorghumBase": ("germplasm", "reference"),
    "WheatQTLdb V2.0": ("germplasm", "mapping"),
    "3K 水稻基因组原始测序": ("germplasm", "variation"),
    "RiceVarMap v2": ("germplasm", "variation"),
    "Rice SNP-Seek 数据集": ("germplasm", "variation"),
    "MBKbase for rice": ("germplasm", "variation"),
    "Rice Diversity 数据中心": ("germplasm", "variation"),
}

KINDS = {
    "dataset": ("数据集", "Datasets"),
    "database": ("数据库", "Databases"),
    "tool": ("工具", "Tools"),
    "platform": ("平台与标准", "Platforms and standards"),
}
TOOL_CATEGORIES = {"组学分析工具", "育种和机制分析工具"}


def resource_kind(row):
    if row["category"] in TOOL_CATEGORIES:
        return "tool"
    if row["category"] == "育种平台与标准":
        return "platform"
    return "dataset" if row["accession"].strip() else "database"

def entry(category, name, paper, resource, access, summary, accession="", omics="", crop=""):
    return dict(category=category, name=name, paper=paper, resource=resource,
                access=access, summary=summary, accession=accession, omics=omics,
                crop=crop or ("多作物" if name in GENERAL else "水稻"),
                scope="跨作物与通用" if name in GENERAL else "作物专用")

def main():
    with (DATA / "resources.csv").open(encoding="utf-8-sig", newline="") as source:
        rows = [entry(*row) for row in list(csv.reader(source))[1:]]
    with (DATA / "omics.tsv").open(encoding="utf-8", newline="") as source:
        additions = [entry(*row) for row in list(csv.reader(source, delimiter="\t"))[1:]]
    with (DATA / "crops.tsv").open(encoding="utf-8", newline="") as source:
        additions.extend(entry(*row) for row in list(csv.reader(source, delimiter="\t"))[1:])
    replaced = {"Rice Spatio Temporal Atlas（RSTA）", "水稻籽粒代谢与农艺性状关联数据"}
    additions = [row for row in additions if row["name"] != "水稻籽粒代谢与农艺性状关联数据"]
    dates = json.loads((DATA / "publication_dates.json").read_text(encoding="utf-8"))
    rows = additions + [row for row in rows if row["name"] not in replaced]
    with (DATA / "english.psv").open(encoding="utf-8", newline="") as source:
        translations = {name: (title, summary, access)
                        for name, title, summary, access in list(csv.reader(source, delimiter="|"))[1:]}
    names = {row["name"] for row in rows}
    assert set(translations) == names
    with (DATA / "repository_links.tsv").open(encoding="utf-8", newline="") as source:
        links = {}
        for name, label, url, accession in list(csv.reader(source, delimiter="\t"))[1:]:
            assert name in names and name not in links
            assert url.startswith("https://") and label and accession
            links[name] = (label, url, accession)
    for row in rows:
        title, summary, access = translations[row["name"]]
        row.update(name_en=title or row["name"], summary_en=summary, access_en=access)
        row["related_label"], row["related_url"], row["related_accession"] = links.get(row["name"], ("", "", ""))
        domains = {urlsplit(row[key]).hostname or "" for key in ("resource", "related_url")}
        row["ncbi"] = any(host.endswith(".ncbi.nlm.nih.gov") for host in domains)
        row["ebi"] = any(host.endswith(".ebi.ac.uk") for host in domains)
        row["published"] = dates.get(row["paper"], "")
        if row["category"] in {"水稻耐淹与低氧", "复合胁迫"} or row["name"] in {"水稻抗旱转录组、蛋白质组与代谢组", "旱稻与水稻根系空间转录组"}:
            row["theme"] = "非生物胁迫"
        else:
            row["theme"] = row["category"]
        if row["name"] in {"小麦复合胁迫多组学图谱", "高粱热旱复合胁迫表达", "大麦旗叶热旱复合胁迫转录组",
                           "小麦籽粒干旱和高温小 RNA 多组学", "玉米叶片干旱与盐胁迫转录组",
                           "限水干旱后热激的水稻叶片分区转录组", "ONAC023 介导的干旱与高温双重耐受",
                           "波动光与干旱复合胁迫下 iWUE 的关联表达数据"}:
            row["theme"] = "复合胁迫"
        if row["name"] == "RSTA 分析代码":
            row.update(category="组学分析工具", omics="空间转录组；单核 RNA")
        if row["name"] in {"Seurat", "Scanpy"}:
            row.update(category="组学分析工具", omics="单细胞 RNA")
    assert len({row["name"] for row in rows}) == len(rows)
    assert all(row[key].startswith("https://") for row in rows for key in ("paper", "resource"))
    type_labels = {(domain, type_id): (zh, en) for domain, _, _, types in TAXONOMY for type_id, zh, en in types}
    domain_labels = {domain: (zh, en) for domain, zh, en, _ in TAXONOMY}
    for row in rows:
        level = NAME_LEVEL.get(row["name"]) or CATEGORY_LEVEL[row["category"]]
        # 双重或多重胁迫处理在旧表中记作“非生物胁迫”，按 theme 归入复合胁迫，避免与单因子胁迫混在一起。
        if row["category"] == "非生物胁迫" and row["theme"] == "复合胁迫":
            level = ("stress", "combined")
        domain, type_id = level
        assert (domain, type_id) in type_labels, (row["name"], level)
        row["domain"], row["domain_en"] = domain_labels[domain]
        row["datatype"], row["datatype_en"] = type_labels[level]
        row["kind"] = resource_kind(row)
        row["kind_zh"], row["kind_en"] = KINDS[row["kind"]]
    (ROOT / "docs/catalog.js").write_text(
        "const catalog = " + json.dumps(rows, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    hierarchy = [
        {"id": domain, "zh": zh, "en": en,
         "types": [{"id": type_id, "zh": tzh, "en": ten} for type_id, tzh, ten in types]}
        for domain, zh, en, types in TAXONOMY
    ]
    kinds = [{"id": key, "zh": zh, "en": en} for key, (zh, en) in KINDS.items()]
    (ROOT / "docs/hierarchy.js").write_text(
        "const hierarchy = " + json.dumps(hierarchy, ensure_ascii=False, indent=2) + ";\n"
        + "const resourceKinds = " + json.dumps(kinds, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    with (ROOT / "docs/catalog.csv").open("w", encoding="utf-8-sig", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"{len(rows)} resources, {len(hierarchy)} domains, "
          f"{sum(len(item['types']) for item in hierarchy)} data types")

if __name__ == "__main__":
    main()
