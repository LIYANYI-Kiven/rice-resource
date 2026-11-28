"""Collect ranked LitSense passages containing links for crop breeding review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import urlopen
from xml.etree import ElementTree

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

def linked_full_text(scans):
    """Read availability-section links in the linked PMC articles returned by LitSense."""
    ids = sorted({hit["pmcid"][3:] for scan in scans for hit in scan.get("hits", [])
                  if hit["links"] and re.fullmatch(r"PMC\d+", hit["pmcid"] or "")})
    results = {}
    endpoint = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?"
    for start in range(0, len(ids), 10):
        query = {"db": "pmc", "id": ",".join(ids[start:start + 10]), "retmode": "xml"}
        try:
            with urlopen(endpoint + urlencode(query), timeout=15) as response:
                articles = ElementTree.parse(response).getroot()
        except (OSError, ElementTree.ParseError):
            continue
        for article in articles.findall("article"):
            id_node = article.find("./front/article-meta/article-id[@pub-id-type='pmcid']")
            if id_node is None or not id_node.text:
                continue
            pmcid = "PMC" + id_node.text.removeprefix("PMC")
            links = set()
            for section in article.iter("sec"):
                label = section.findtext("title", "").casefold()
                kind = section.get("sec-type", "").casefold()
                if "availability" not in label and "availability" not in kind:
                    continue
                for link in section.iter("ext-link"):
                    href = link.get("{http://www.w3.org/1999/xlink}href", "")
                    if href.startswith(("https://", "http://")):
                        links.add(href)
            results[pmcid] = sorted(links)
    return {"requested": len(ids), "returned": len(results), "articles": results}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--full-text", type=Path, help="Write PMC availability URLs")
    args = parser.parse_args()
    queries = [f"{crop} {topic}" for crop in CROPS for topic in TOPICS]
    with ThreadPoolExecutor(max_workers=3) as pool:
        scans = list(pool.map(search, queries))
    args.output.write_text(json.dumps(scans, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.full_text:
        args.full_text.write_text(json.dumps(linked_full_text(scans), indent=2) + "\n")
    print(f"{len(scans)} queries; {sum(s.get('returned', 0) for s in scans)} passages; "
          f"{sum('error' in s for s in scans)} failed queries")

if __name__ == "__main__":
    main()
