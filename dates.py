"""Resolve paper publication dates using Europe PMC and Crossref."""
import concurrent.futures
import csv
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import urlopen

def fetch(url):
    with urlopen(url, timeout=10) as response:
        return json.load(response)

def date_for(link):
    try:
        if "/articles/PMC" in link:
            query = "PMCID:" + re.search(r"PMC\d+", link)[0]
        elif "/MED/" in link or "pubmed.ncbi" in link:
            query = "EXT_ID:" + re.search(r"\d+/?$", link)[0].rstrip("/") + " AND SRC:MED"
        elif "doi.org/" in link:
            doi = link.split("doi.org/", 1)[1]
            work = fetch("https://api.crossref.org/works/" + doi)["message"]
            published = work.get("published-online") or work.get("published") or {}
            parts = published.get("date-parts", [[]])[0]
            return "-".join(str(n).zfill(2) for n in parts)
        else:
            return ""
        params = urlencode({"query": query, "format": "json", "pageSize": 1})
        records = fetch("https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + params)
        hit = records["resultList"]["result"][0]
        return hit.get("firstPublicationDate") or hit.get("pubYear", "")
    except (OSError, ValueError, KeyError, IndexError, TypeError):
        return ""

def main():
    files = [("resources.csv", ",", 2), ("omics.tsv", "\t", 2), ("crops.tsv", "\t", 2)]
    output = Path("publication_dates.json")
    dates = json.loads(output.read_text()) if output.exists() else {}
    links = set()
    for file, delimiter, column in files:
        with open(file, encoding="utf-8-sig", newline="") as source:
            rows = csv.reader(source, delimiter=delimiter)
            next(rows)
            links.update(row[column] for row in rows)
    remaining = sorted(links - dates.keys())
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        dates.update({link: date for link, date in zip(remaining, pool.map(date_for, remaining)) if date})
    output.write_text(json.dumps(dates, ensure_ascii=False, sort_keys=True, indent=2) + "\n")
    print(f"{sum(link in dates for link in links)}/{len(links)} paper dates")

if __name__ == "__main__":
    main()
