"""Build the static GitHub Pages catalog from its two maintained tables."""
import csv
import json
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
GENERAL = {"GAPIT v4", "PLINK 1.9", "rMVP", "R/qtl2", "BGLR", "Primer3",
           "DESeq2", "WGCNA", "Seurat", "MCScanX", "BCFtools", "SnpEff", "Beagle 5",
           "TASSEL", "GEMMA", "Scanpy", "clusterProfiler", "NCBI GEO", "MetaboLights",
           "PRIDE", "PlantTFDB", "CropGS-Hub", "GWAS Atlas（水稻）", "Breedbase",
           "BrAPI", "Squidpy", "RhizoVision Explorer", "scPlant", "scPlantDB 植物细胞图谱数据库"}

def entry(category, name, paper, resource, access, summary, accession="", omics="", crop=""):
    return dict(category=category, name=name, paper=paper, resource=resource,
                access=access, summary=summary, accession=accession, omics=omics,
                crop=crop or ("多作物" if name in GENERAL else "水稻"),
                scope="跨作物与通用" if name in GENERAL else "作物专用")

def main():
    with (ROOT / "resources.csv").open(encoding="utf-8-sig", newline="") as source:
        rows = [entry(*row) for row in list(csv.reader(source))[1:]]
    with (ROOT / "omics.tsv").open(encoding="utf-8", newline="") as source:
        additions = [entry(*row) for row in list(csv.reader(source, delimiter="\t"))[1:]]
    with (ROOT / "crops.tsv").open(encoding="utf-8", newline="") as source:
        additions.extend(entry(*row) for row in list(csv.reader(source, delimiter="\t"))[1:])
    replaced = {"Rice Spatio Temporal Atlas（RSTA）", "水稻籽粒代谢与农艺性状关联数据"}
    additions = [row for row in additions if row["name"] != "水稻籽粒代谢与农艺性状关联数据"]
    dates = json.loads((ROOT / "publication_dates.json").read_text(encoding="utf-8"))
    rows = additions + [row for row in rows if row["name"] not in replaced]
    with (ROOT / "english.psv").open(encoding="utf-8", newline="") as source:
        translations = {name: (title, summary, access)
                        for name, title, summary, access in list(csv.reader(source, delimiter="|"))[1:]}
    names = {row["name"] for row in rows}
    assert set(translations) == names
    with (ROOT / "repository_links.tsv").open(encoding="utf-8", newline="") as source:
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
                           "小麦籽粒干旱和高温小 RNA 多组学", "玉米叶片干旱与盐胁迫转录组"}:
            row["theme"] = "复合胁迫"
        if row["name"] == "RSTA 分析代码":
            row.update(category="组学分析工具", omics="空间转录组；单核 RNA")
        if row["name"] in {"Seurat", "Scanpy"}:
            row.update(category="组学分析工具", omics="单细胞 RNA")
    assert len({row["name"] for row in rows}) == len(rows)
    assert all(row[key].startswith("https://") for row in rows for key in ("paper", "resource"))
    (ROOT / "docs/catalog.js").write_text(
        "const catalog = " + json.dumps(rows, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    with (ROOT / "docs/catalog.csv").open("w", encoding="utf-8-sig", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"{len(rows)} resources")

if __name__ == "__main__":
    main()
