"""Discover crop datasets in GEO and BioStudies without publishing unreviewed hits."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import time
from urllib.parse import urlencode
from urllib.request import urlopen

GEO = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
BIOSTUDIES = "https://www.ebi.ac.uk/biostudies/api/v1/search"
CROPS = ("Oryza sativa", "Zea mays", "Triticum aestivum", "Sorghum bicolor", "Hordeum vulgare")
TOPICS = (("drought", "drought"), ("heat", "heat stress"), ("salt", "salt stress"))

def fetch(endpoint, params):
    with urlopen(endpoint + "?" + urlencode(params), timeout=15) as response:
        return json.load(response)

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
                                  pubmed=item.get("pmed", [])))
        time.sleep(0.4)
    return int(search["count"]), items

def biostudies(crop, term, limit):
    results = fetch(BIOSTUDIES, dict(query=f"{crop} {term}", collection="arrayexpress", pageSize=limit))
    items = [dict(accession=item["accession"], title=item.get("title", ""))
             for item in results["hits"] if item.get("isPublic") and
             item.get("accession", "").startswith(("E-MTAB-", "E-GEOD-"))]
    return results["totalHits"], items

def scan(source, function, limit):
    reports = []
    for crop in CROPS:
        for geo_term, ebi_term in TOPICS:
            label = dict(source=source, crop=crop, topic=geo_term)
            try:
                count, hits = function(crop, geo_term if source == "GEO" else ebi_term, limit)
                reports.append(dict(label, total=count, hits=hits))
            except (OSError, ValueError, KeyError) as error:
                reports.append(dict(label, error=str(error)))
    return reports

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--limit", type=int, choices=range(1, 51), default=10, metavar="1-50")
    args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = [pool.submit(scan, source, function, args.limit)
                for source, function in (("GEO", geo), ("BioStudies", biostudies))]
        reports = [row for job in jobs for row in job.result()]
    args.output.write_text(json.dumps(reports, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(reports)} queries; {sum(len(r.get('hits', [])) for r in reports)} returned records; "
          f"{sum('error' in r for r in reports)} errors")

if __name__ == "__main__":
    main()
