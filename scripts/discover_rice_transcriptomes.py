"""Export paginated rice expression candidates and publication identifiers."""
import csv
from concurrent.futures import ThreadPoolExecutor
import io
import json
from pathlib import Path
import re
import time
from urllib.parse import urlencode
from urllib.request import urlopen

GEO = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
EBI = "https://www.ebi.ac.uk/biostudies/api/v1/search"
RICE = '"Oryza sativa"[Organism] AND gse[Entry Type] AND ("Expression profiling by high throughput sequencing"[DataSet Type] OR "Expression profiling by array"[DataSet Type])'
FLOOD = "(flooding OR submergence OR submerged OR waterlogging OR hypoxia OR anoxia OR anaerobic)"
KEYWORDS = r"\b(?:flood\w*|submerg\w*|waterlog\w*|hypoxi\w*|anoxi\w*|anaerobi\w*|low.oxygen)\b"


def fetch(base, **params):
    for wait in (0, 1, 3):
        time.sleep(wait)
        try:
            with urlopen(base + "?" + urlencode(params), timeout=20) as response:
                return json.load(response)
        except (OSError, ValueError) as error:
            failure = error
    raise failure


def geo_series():
    common = dict(db="gds", retmode="json")
    flood = fetch(GEO + "esearch.fcgi", **common, term=RICE + " AND " + FLOOD, retmax=1000)["esearchresult"]
    query = fetch(GEO + "esearch.fcgi", **common, term=RICE, retmax=0, usehistory="y")["esearchresult"]
    total = int(query["count"])
    rows = {}
    flood_ids = set(flood["idlist"])
    for start in range(0, total, 200):
        page = fetch(GEO + "esummary.fcgi", **common, query_key=query["querykey"], WebEnv=query["webenv"],
                     retstart=start, retmax=200)["result"]
        for uid in page["uids"]:
            item = page[uid]
            accession = item.get("accession", "")
            if not accession.startswith("GSE"):
                continue
            title = item.get("title", "")
            rows[accession] = ("GEO", accession, title, ",".join(map(str, item.get("pubmedids", []) or [])),
                               f"https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc={accession}",
                               "yes" if uid in flood_ids or re.search(KEYWORDS, title, re.I) else "")
        time.sleep(0.4)
    return rows, {"total": total, "series": len(rows), "flood_query_total": int(flood["count"])}


def ebi_series():
    rows = {}
    page_size = 100
    queries = ('"Oryza sativa" AND "RNA-seq"', '"Oryza sativa" AND "transcription profiling by array"',
               '"Oryza sativa" AND (submergence OR waterlogging OR hypoxia OR anaerobic)')
    totals = {}
    for query in queries:
        page = 1
        while True:
            response = fetch(EBI, query=query, collection="arrayexpress", page=page, pageSize=page_size)
            total = int(response["totalHits"])
            totals[query] = total
            hits = response["hits"]
            for item in hits:
                accession = item["accession"]
                if not item.get("isPublic") or not accession.startswith(("E-MTAB-", "E-GEOD-", "E-MEXP-")):
                    continue
                content = item.get("content") or ""
                if not re.search(r"\b(?:Oryza sativa|rice)\b", item["title"] + " " + content, re.I):
                    continue
                rows[accession] = ("BioStudies", accession, item["title"], "",
                                   f"https://www.ebi.ac.uk/biostudies/arrayexpress/studies/{accession}",
                                   "yes" if re.search(KEYWORDS, item["title"], re.I) else "")
            if not hits or page * page_size >= total:
                break
            page += 1
    return rows, {"query_totals": totals, "series": len(rows)}


def ena_studies():
    endpoint = "https://www.ebi.ac.uk/ena/portal/api/search"
    query = 'tax_tree(4530) AND library_source="TRANSCRIPTOMIC"'
    fields = ("study_accession", "secondary_study_accession", "study_title")
    params = dict(result="read_run", query=query, fields=",".join(fields), limit=0, format="tsv")
    projects = {}
    run_count = 0
    with urlopen(endpoint + "?" + urlencode(params), timeout=60) as response:
        records = csv.DictReader(io.TextIOWrapper(response, encoding="utf-8"), delimiter="\t")
        if not set(fields).issubset(records.fieldnames or ()):
            raise ValueError("ENA did not return the requested study fields")
        for item in records:
            run_count += 1
            accession = item["study_accession"]
            if not re.fullmatch(r"PRJ(?:NA|EB|DB|DA)\d+", accession):
                continue
            title = item["study_title"]
            projects[accession] = ("ENA", accession, title, "",
                                   f"https://www.ebi.ac.uk/ena/browser/view/{accession}",
                                   "yes" if re.search(KEYWORDS, title, re.I) else "")
    return projects, {"query": query, "runs": run_count, "projects": len(projects)}


def main():
    docs = Path(__file__).resolve().parent.parent / "docs"
    with ThreadPoolExecutor(max_workers=3) as pool:
        jobs = [pool.submit(scan) for scan in (geo_series, ebi_series, ena_studies)]
        (geo, geo_stats), (ebi, ebi_stats), (ena, ena_stats) = (job.result() for job in jobs)
    with (docs / "rice-transcriptome-candidates.csv").open("w", encoding="utf-8-sig", newline="") as dest:
        writer = csv.writer(dest, lineterminator="\n")
        writer.writerow(("source", "accession", "title", "source_pubmed_ids", "url", "flood_keyword_hit", "group_key", "paper_urls"))
        for row in sorted([*geo.values(), *ebi.values(), *ena.values()], key=lambda row: (not row[5], row[1])):
            writer.writerow((*row, row[1].replace("E-GEOD-", "GSE", 1),
                             " | ".join(f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" for pmid in row[3].split(",") if pmid.isdigit())))
    print(json.dumps({"GEO": geo_stats, "BioStudies": ebi_stats, "ENA": ena_stats, "candidate_groups":
          len({acc.replace("E-GEOD-", "GSE", 1) for acc in [*geo, *ebi, *ena]})}, indent=2))
if __name__ == "__main__":
    main()
