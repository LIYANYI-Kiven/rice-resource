"""Paginate public plant-stress archive searches and compare accession sets."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import csv
import hashlib
import io
import json
from pathlib import Path
import time
from urllib.parse import urlencode
from urllib.request import urlopen

from discover_repositories import BIOSTUDIES, CROPS, GEO, TOPICS, fetch

TAXON = "txid33090[Organism:exp]"
EXTRA = '(waterlogging OR submergence OR hypoxia OR anoxia OR "oxidative stress" OR "heavy metal stress" OR "biotic stress" OR "abiotic stress" OR "nutrient limitation" OR "phosphate deficiency" OR "nitrogen deficiency")'
STRESS = "(" + " OR ".join([*list(TOPICS.values())[:8], EXTRA]) + ")"
PLANTS = (*CROPS, "Arabidopsis thaliana", "Brassica napus", "Gossypium hirsutum",
          "Solanum lycopersicum", "Medicago truncatula", "Brachypodium distachyon")
ENA = "https://www.ebi.ac.uk/ena/portal/api/search"
ENA_TERMS = ("drought", "water deficit", "salinity", "salt stress", "heat stress", "cold stress",
             "chilling", "waterlogging", "submergence", "hypoxia", "nutrient deficiency",
             "phosphate starvation", "disease resistance", "insect resistance", "abiotic stress",
             "oxidative stress", "heavy metal stress")


def record(source, accession, title, url, pmids=()):
    return dict(source=source, accession=accession, title=title, url=url,
                pubmed=" | ".join(str(pmid) for pmid in pmids),
                group=accession.replace("E-GEOD-", "GSE", 1))


def geo():
    terms = f'{TAXON} AND gse[Entry Type] AND {STRESS}'
    common = dict(db="gds", retmode="json")
    query = fetch(GEO + "esearch.fcgi", dict(common, term=terms, retmax=0, usehistory="y"))["esearchresult"]
    count = int(query["count"])
    rows = {}
    for offset in range(0, count, 500):
        result = fetch(GEO + "esummary.fcgi", dict(common, query_key=query["querykey"],
                       WebEnv=query["webenv"], retstart=offset, retmax=500))["result"]
        for uid in result["uids"]:
            item = result[uid]
            accession = item["accession"]
            rows[accession] = record("GEO", accession, item.get("title", ""),
                                    f"https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc={accession}",
                                    item.get("pubmedids") or ())
        time.sleep(0.4)
    return rows, dict(reported=count, retrieved=len(rows), query=terms)


def biostudies():
    scope = "(" + " OR ".join(f'"{plant}"' for plant in PLANTS) + ")"
    query = f"{scope} AND {STRESS}"
    def page(number):
        return fetch(BIOSTUDIES, dict(query=query, collection="arrayexpress", page=number, pageSize=100))
    first = page(1)
    total = int(first["totalHits"])
    rows = {}
    def consume(bundle):
        for item in bundle["hits"]:
            if item.get("isPublic"):
                accession = item["accession"]
                rows[accession] = record("BioStudies", accession, item.get("title", ""),
                                         f"https://www.ebi.ac.uk/biostudies/arrayexpress/studies/{accession}")
    consume(first)
    with ThreadPoolExecutor(max_workers=4) as pool:
        for next_page in pool.map(page, range(2, (total + 99) // 100 + 1)):
            consume(next_page)
    return rows, dict(reported=total, retrieved=len(rows), query=query)


def ena():
    titles = " OR ".join(f'study_title="*{term}*"' for term in ENA_TERMS)
    query = f"tax_tree(33090) AND ({titles})"
    params = dict(result="read_run", query=query, fields="study_accession,study_title", limit=0, format="tsv")
    projects = {}
    runs = 0
    with urlopen(ENA + "?" + urlencode(params), timeout=90) as response:
        for item in csv.DictReader(io.TextIOWrapper(response, encoding="utf-8"), delimiter="\t"):
            accession = item["study_accession"]
            runs += 1
            projects[accession] = record("ENA", accession, item["study_title"],
                                         f"https://www.ebi.ac.uk/ena/browser/view/{accession}")
    return projects, dict(retrieved=len(projects), runs=runs, query=query)


def harvest(source, reader, rounds):
    reports = []
    merged = {}
    previous = set()
    latest = {}
    for n in range(1, rounds + 1):
        try:
            latest, audit = reader()
        except (OSError, ValueError, KeyError) as error:
            reports.append(dict(round=n, error=str(error)))
            continue
        ids = set(latest)
        merged.update(latest)
        reports.append(dict(audit, round=n, added=len(ids - previous), missing=len(previous - ids),
                            digest=hashlib.sha256("\n".join(sorted(ids)).encode()).hexdigest()))
        previous = ids
        print(source, n, len(ids), flush=True)
    return merged, reports


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--rounds", type=int, default=3)
    args = parser.parse_args()
    if args.rounds < 1:
        parser.error("--rounds must be positive")
    providers = {"GEO": geo, "BioStudies": biostudies, "ENA": ena}
    with ThreadPoolExecutor(max_workers=len(providers)) as pool:
        jobs = {k:pool.submit(harvest,k,reader,args.rounds) for k,reader in providers.items()}
        collected = {k:job.result() for k,job in jobs.items()}
    result = dict(rows=[row for data,_ in collected.values() for row in data.values()],
                  audit={source:logs for source,(_,logs) in collected.items()})
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")

if __name__ == "__main__":
    main()
