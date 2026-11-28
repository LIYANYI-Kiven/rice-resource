"""Discover crop datasets in GEO and BioStudies for human review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import csv
import json
from pathlib import Path
import time
from urllib.parse import urlencode
from urllib.request import urlopen

GEO = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
BIOSTUDIES = "https://www.ebi.ac.uk/biostudies/api/v1/search"
CROPS = (
    "Oryza sativa", "Zea mays", "Triticum aestivum", "Sorghum bicolor",
    "Hordeum vulgare", "Setaria italica", "Glycine max", "Solanum tuberosum",
    "Manihot esculenta", "Ipomoea batatas",
)
TOPICS = {
    "drought": '(drought OR "water deficit")',
    "heat": '(heat OR "high temperature")',
    "cold": '(cold OR chilling OR freezing)',
    "salinity": '(salinity OR "salt stress" OR NaCl)',
    "flooding": '(flooding OR submergence OR waterlogging OR hypoxia OR anoxia)',
    "nutrient_deficiency": '("nutrient deficiency" OR "nitrogen starvation" OR "phosphate starvation")',
    "disease_resistance": '("disease resistance" OR "host resistance" OR "disease severity")',
    "insect_resistance": '("insect resistance" OR "insect herbivory" OR "feeding damage")',
    "heat_drought": '(heat OR "high temperature") AND (drought OR "water deficit")',
    "salinity_drought": '(salinity OR "salt stress") AND (drought OR "water deficit")',
    "cold_low_oxygen": '(cold OR chilling) AND (hypoxia OR anoxia OR submergence OR waterlogging)',
    "heat_salinity": '(heat OR "high temperature") AND (salinity OR "salt stress")',
}

def fetch(endpoint, params):
    for delay in (0, 1, 3):
        time.sleep(delay)
        try:
            with urlopen(endpoint + "?" + urlencode(params), timeout=12) as response:
                return json.load(response)
        except (OSError, ValueError) as error:
            last_error = error
    raise last_error

def geo(crop, term, limit):
    query = f'"{crop}"[Organism] AND {term} AND gse[Entry Type]'
    search = fetch(GEO + "esearch.fcgi", dict(db="gds", term=query, retmax=limit, retmode="json"))["esearchresult"]
    ids = search["idlist"]
    time.sleep(0.4)
    items = []
    if ids:
        results = fetch(GEO + "esummary.fcgi", dict(db="gds", id=",".join(ids), retmode="json"))["result"]
        for uid in ids:
            item = results.get(uid, {})
            if item.get("accession", "").startswith("GSE"):
                items.append(dict(accession=item["accession"], title=item.get("title", ""),
                                  pubmed=item.get("pubmedids", [])))
        time.sleep(0.4)
    return int(search["count"]), items

def biostudies(crop, term, limit):
    results = fetch(BIOSTUDIES, dict(query=f'"{crop}" AND ({term})', collection="arrayexpress", pageSize=limit))
    items = [dict(accession=item["accession"], title=item.get("title", ""))
             for item in results["hits"] if item.get("isPublic") and
             item.get("accession", "").startswith(("E-MTAB-", "E-GEOD-", "E-MEXP-"))]
    return results["totalHits"], items

def scan(source, function, limit):
    reports = []
    for crop in CROPS:
        for topic, term in TOPICS.items():
            label = dict(source=source, crop=crop, topic=topic)
            try:
                count, hits = function(crop, term, limit)
                reports.append(dict(label, total=count, hits=hits))
            except (OSError, ValueError, KeyError) as error:
                reports.append(dict(label, error=str(error)))
    return reports

def export_candidates(reports, output):
    with output.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(("crop", "stress_query", "source", "source_reported_total", "accession",
                         "mirror_group", "title", "data_url", "pubmed_ids", "status"))
        for report in reports:
            base = (report["crop"], report["topic"], report["source"], report.get("total", ""))
            hits = report.get("hits", [])
            if not hits:
                writer.writerow((*base, "", "", "", "", "", "query_error" if "error" in report else "no_candidate_returned"))
            for hit in hits:
                accession = hit["accession"]
                if report["source"] == "GEO":
                    url = f"https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc={accession}"
                else:
                    url = f"https://www.ebi.ac.uk/biostudies/arrayexpress/studies/{accession}"
                writer.writerow((*base, accession, accession.replace("E-GEOD-", "GSE", 1),
                                 hit["title"], url, " | ".join(map(str, hit.get("pubmed") or [])), "candidate"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--limit", type=int, choices=range(1, 51), default=10, metavar="1-50")
    parser.add_argument("--candidate-csv", type=Path)
    args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = [pool.submit(scan, source, function, args.limit)
                for source, function in (("GEO", geo), ("BioStudies", biostudies))]
        reports = [row for job in jobs for row in job.result()]
    args.output.write_text(json.dumps(reports, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.candidate_csv:
        export_candidates(reports, args.candidate_csv)
    print(f"{len(reports)} queries; {sum(len(r.get('hits', [])) for r in reports)} returned records; "
          f"{sum('error' in r for r in reports)} errors")

if __name__ == "__main__":
    main()
