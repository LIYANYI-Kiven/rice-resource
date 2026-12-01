"""Verify three paginated snapshots of the public StressDB experiment list."""
import csv
import hashlib
import json
import re
from collections import Counter
from datetime import datetime
from pathlib import Path
from subprocess import check_output
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://stressdb.com"
# GEO series titles contradict the species and experiment claims in StressDB.
GEO_CONFLICTS = {"GSE12345", "GSE23456", "GSE34567", "GSE45678", "GSE56789"}
FIELDS = ("experiment_id", "title", "species", "stress", "stress_type", "tissue",
          "platform", "source", "external_id", "publication_pmid", "sample_count",
          "genotype", "data_status", "study_scope")


def fetch(page, size):
    return json.loads(check_output(["curl", "-fsSL", "--max-time", "30",
                                   f"{SITE}/api/experiments?page={page}&page_size={size}"]))


def snapshot(size):
    rows = {}
    page = 1
    total = None
    while True:
        batch = fetch(page, size)
        if total is None:
            total = batch["total"]
        if batch["total"] != total or batch["page"] != page:
            raise ValueError("StressDB pagination changed")
        items = batch["items"]
        for item in items:
            key = item["experiment_id"]
            if key in rows:
                raise ValueError(f"Duplicate experiment ID: {key}")
            rows[key] = {field: item.get(field) for field in FIELDS}
        if len(rows) == total:
            return [rows[key] for key in sorted(rows)], page
        if not items or len(rows) > total:
            raise ValueError("Incomplete StressDB snapshot")
        page += 1


def source_url(row):
    for identifier in (row["external_id"], row["experiment_id"]):
        value = identifier or ""
        if re.fullmatch(r"GSE\d+", value):
            return f"https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc={value}"
        if re.fullmatch(r"PXD\d+", value):
            return f"https://proteomecentral.proteomexchange.org/?pxid={value}"
        if re.fullmatch(r"ST\d+", value):
            return f"https://www.metabolomicsworkbench.org/data/DRCCMetadata.php?Mode=Study&StudyID={value}"
        if re.fullmatch(r"(?:SRP|ERP|DRP|PRJNA|PRJEB|PRJDB)\d+", value):
            return f"https://www.ebi.ac.uk/ena/browser/view/{value}"
        if re.fullmatch(r"E-(?:MTAB|GEOD|MEXP)\-\d+", value):
            return f"https://www.ebi.ac.uk/biostudies/arrayexpress/studies/{value}"
    return ""


def main():
    rounds = []
    for size in (50, 75, 100):
        rows, pages = snapshot(size)
        digest = hashlib.sha256(json.dumps(rows, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
        rounds.append({"page_size": size, "pages": pages, "records": len(rows), "sha256": digest})
    if len({run["sha256"] for run in rounds}) != 1:
        raise ValueError("StressDB snapshots differ")
    for row in rows:
        conflict = row["external_id"] in GEO_CONFLICTS
        row["link_status"] = "accession_conflict" if conflict else ""
        row["source_url"] = "" if conflict else source_url(row)
    stamp = datetime.now(ZoneInfo("Asia/Shanghai")).date().isoformat()
    output = {"checked": stamp, "rows": rows}
    (ROOT / "docs/stressdb.json").write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n")
    with (ROOT / "docs/stressdb.csv").open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=(*FIELDS, "link_status", "source_url"), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    audit = {"checked": stamp, "source": f"{SITE}/api/experiments", "rounds": rounds,
             "data_status": dict(Counter(row["data_status"] for row in rows)),
             "source_links": sum(bool(row["source_url"]) for row in rows),
             "pubmed_ids": sum(bool(row["publication_pmid"]) for row in rows)}
    (ROOT / "validation/stressdb.json").write_text(json.dumps(audit, indent=2) + "\n")
    print(audit)


if __name__ == "__main__":
    main()
