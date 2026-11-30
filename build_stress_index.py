"""Build the bilingual site's searchable archive index from a harvest snapshot."""
import csv
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
snapshot = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
with (ROOT / "docs/catalog.csv").open(encoding="utf-8-sig", newline="") as stream:
    curated = {}
    for row in csv.DictReader(stream):
        for accession in re.split(r"\s*[；;/]\s*", f"{row['accession']}；{row['related_accession']}"):
            if re.fullmatch(r"(?:GSE|E-[A-Z]+-|PRJ(?:NA|EB|DB|DA))\d+", accession):
                curated[accession.replace("E-GEOD-", "GSE", 1)] = row

rows = sorted(snapshot["rows"], key=lambda row: (row["group"], row["source"]))
seen = set()
for row in rows:
    key = (row["source"], row["accession"])
    if key in seen or not row["url"].startswith("https://"):
        raise ValueError(f"Duplicate or invalid record: {key}")
    seen.add(key)
    reviewed = curated.get(row["group"])
    row["catalog_paper"] = reviewed["paper"] if reviewed else ""
    row["catalog_name"] = reviewed["name"] if reviewed else ""
    row["catalog_name_en"] = reviewed["name_en"] if reviewed else ""

with (ROOT / "docs/plant-stress-index.csv").open("w", encoding="utf-8-sig", newline="") as stream:
    writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
(ROOT / "docs/plant-stress-data.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":"))+"\n")
with (ROOT / "docs/crop-stress-candidates.csv").open(encoding="utf-8-sig", newline="") as stream:
    previous = {(row["source"], row["accession"]) for row in csv.DictReader(stream) if row["accession"]}
audit = dict(sources=snapshot["audit"], records=len(rows), groups=len({row["group"] for row in rows}),
             matched_groups=len({row["group"] for row in rows if row["catalog_paper"]}),
             previous_matrix_records=len(previous), previous_matrix_records_found=len(previous & seen),
             previous_matrix_missing=sorted(previous - seen))
(ROOT / "validation/plant-stress-harvest.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2)+"\n")
print({key:value for key,value in audit.items() if key!="sources"})
