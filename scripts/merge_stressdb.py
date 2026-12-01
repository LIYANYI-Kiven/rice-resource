"""Merge StressDB provenance into the generated plant stress index."""
import csv
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"


def canonical_accession(value):
    if value.startswith("E-GEOD-"):
        return "GSE" + value.removeprefix("E-GEOD-")
    return value


def omics_type(row):
    source = row["source"]
    if source == "ProteomeXchange":
        return "proteomics"
    if source == "Metabolomics Workbench":
        return "metabolomics"
    text = " ".join(row[key] or "" for key in ("title", "platform", "experiment_id"))
    if re.search(r"transcriptom|RNA[ -]?seq", text, re.I):
        return "transcriptomics"
    return ""


def merge(rows, snapshot):
    base = [row for row in rows if row["source"] != "StressDB"]
    original_groups = {row["group"] for row in base}
    by_accession = {canonical_accession(row["accession"]): row for row in base if row["accession"]}
    for row in snapshot:
        accession = row["external_id"] or row["experiment_id"]
        accession = canonical_accession(accession) if row["source_url"] else row["experiment_id"]
        matched = by_accession.get(accession)
        base.append({
            "source": "StressDB",
            "accession": accession,
            "title": row["title"] or row["experiment_id"],
            "url": row["source_url"],
            "pubmed": row["publication_pmid"] or "",
            "group": matched["group"] if matched else accession,
            "catalog_paper": "",
            "catalog_name": "",
            "catalog_name_en": "",
            "experiment_id": row["experiment_id"],
            "species": row["species"],
            "stress_type": row["stress_type"],
            "archive": row["source"],
            "data_status": row["data_status"],
            "omics_type": omics_type(row),
            "external_id": row["external_id"],
            "link_status": row.get("link_status", ""),
        })
    return sorted(base, key=lambda row: (row["group"], row["source"], row["accession"])), original_groups


def publish(rows):
    snapshot = json.loads((DOCS / "stressdb.json").read_text(encoding="utf-8"))
    rows, original_groups = merge(rows, snapshot["rows"])
    fields = list(dict.fromkeys(field for row in rows for field in row))
    with (DOCS / "plant-stress-index.csv").open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    (DOCS / "plant-stress-data.json").write_text(
        json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    imported = [row for row in rows if row["source"] == "StressDB"]
    audit = {
        "checked": snapshot["checked"],
        "imported": len(imported),
        "matched_archive_rows": sum(row["group"] in original_groups for row in imported),
        "source_link_conflicts": sorted(row["external_id"] for row in imported if row["link_status"]),
        "omics_types": dict(Counter(row["omics_type"] or "unspecified" for row in imported)),
        "total_rows": len(rows),
        "total_groups": len({row["group"] for row in rows}),
    }
    (ROOT / "validation/stressdb-integration.json").write_text(json.dumps(audit, indent=2) + "\n")
    print(audit)


if __name__ == "__main__":
    publish(json.loads((DOCS / "plant-stress-data.json").read_text(encoding="utf-8")))
