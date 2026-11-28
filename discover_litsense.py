"""Collect ranked LitSense passages containing links for crop breeding review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import urlopen

ENDPOINT = "https://www.ncbi.nlm.nih.gov/research/litsense2-api/api/passages/"
CROPS = ("rice Oryza", "maize Zea mays", "wheat Triticum", "barley sorghum millet")
TOPICS = (
    "drought salinity heat cold flooding abiotic stress crop RNA seq data available download repository",
    "crop host disease resistance insect resistance phenotyping QTL genetic markers datasets breeding available",
    "crop genotype phenotype yield stability grain quality multi environment trial genomic prediction public data",
    "crop single cell spatial transcriptomics proteomics metabolomics multi-omics data accession GEO available",
)

def search(query):
    try:
        with urlopen(ENDPOINT + "?" + urlencode({"query": query}), timeout=25) as response:
            result = json.load(response)
        if not isinstance(result, list):
            raise ValueError("expected a list")
    except (OSError, ValueError) as error:
        return {"query": query, "error": str(error)}
    hits = []
    for passage in result:
        links = sorted(set(url.rstrip(".,;)]") for url in re.findall(r"https?://[^\s<>]+", passage.get("text", ""))))
        hits.append({"pmid": passage.get("pmid"), "pmcid": passage.get("pmcid"), "links": links})
    return {"query": query, "returned": len(hits), "hits": hits}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    queries = [f"{crop} {topic}" for crop in CROPS for topic in TOPICS]
    with ThreadPoolExecutor(max_workers=3) as pool:
        scans = list(pool.map(search, queries))
    args.output.write_text(json.dumps(scans, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(scans)} queries; {sum(s.get('returned', 0) for s in scans)} passages; "
          f"{sum('error' in s for s in scans)} failed queries")

if __name__ == "__main__":
    main()
