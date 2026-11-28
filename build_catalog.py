"""Build the static GitHub Pages catalog from its two maintained tables."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GENERAL = {"GAPIT v4", "PLINK 1.9", "rMVP", "R/qtl2", "BGLR", "Primer3",
           "DESeq2", "WGCNA", "Seurat", "MCScanX", "BCFtools", "SnpEff", "Beagle 5",
           "TASSEL", "GEMMA", "Scanpy", "clusterProfiler", "NCBI GEO", "MetaboLights",
           "PRIDE", "PlantTFDB", "CropGS-Hub", "GWAS Atlas（水稻）", "Breedbase",
           "BrAPI", "Squidpy", "RhizoVision Explorer"}

def entry(category, name, paper, resource, access, summary, accession="", omics=""):
    return dict(category=category, name=name, paper=paper, resource=resource,
                access=access, summary=summary, accession=accession, omics=omics,
                scope="跨作物与通用" if name in GENERAL else "水稻专用")

def main():
    with (ROOT / "resources.csv").open(encoding="utf-8-sig", newline="") as source:
        rows = [entry(*row) for row in list(csv.reader(source))[1:]]
    with (ROOT / "omics.tsv").open(encoding="utf-8", newline="") as source:
        additions = [entry(*row) for row in list(csv.reader(source, delimiter="\t"))[1:]]
    replaced = {"Rice Spatio Temporal Atlas（RSTA）"}
    rows = additions + [row for row in rows if row["name"] not in replaced]
    for row in rows:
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
