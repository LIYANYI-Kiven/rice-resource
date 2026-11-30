"use strict";

const resourceSearch = (() => {
  const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase()
    .replace(/[‐‑‒–—−]/g, "-").replace(/\s+/g, " ").trim();

  const vocabulary = [
    ["水稻", "稻", "rice", "oryza", "oryza sativa"],
    ["玉米", "maize", "zea mays", "corn"],
    ["小麦", "wheat", "triticum"],
    ["高粱", "sorghum"], ["大麦", "barley", "hordeum vulgare"],
    ["大豆", "soybean", "glycine max"], ["谷子", "foxtail millet", "setaria italica"],
    ["马铃薯", "potato", "solanum tuberosum"], ["甘薯", "sweet potato", "ipomoea batatas"],
    ["拟南芥", "arabidopsis"], ["番茄", "tomato"], ["棉花", "cotton", "gossypium"],
    ["耐淹", "淹水", "淹没", "水淹", "渍水", "flood", "flooding", "submergence", "submerged", "waterlogging", "waterlogged"],
    ["低氧", "缺氧", "无氧", "hypoxia", "hypoxic", "low oxygen", "anoxia", "anaerobic"],
    ["耐旱", "干旱", "缺水", "drought", "water deficit", "dehydration"],
    ["耐盐", "盐胁迫", "盐", "salinity", "salt", "nacl", "saline"],
    ["高温", "热胁迫", "热激", "heat", "heat stress", "high temperature"],
    ["低温", "冷胁迫", "cold", "chilling", "low temperature"],
    ["单细胞", "single cell", "single-cell", "scrna-seq"],
    ["空间转录组", "spatial transcriptomics", "spatial transcriptome"],
    ["转录组", "transcriptome", "transcriptomic", "transcriptomics", "rna-seq", "rna seq"],
    ["蛋白质组", "proteome", "proteomics", "proteomic"],
    ["代谢组", "metabolome", "metabolomics", "metabolomic"],
    ["多组学", "multi-omics", "multiomics", "multi omics"],
    ["泛基因组", "pangenome", "pan-genome"],
    ["糖基化", "glycosylation", "glycoproteomics", "glycoproteome", "glycosite", "glycosites", "o-glcnac", "o-glcnacylation"],
    ["磷酸化", "phosphorylation", "phosphoproteome"],
    ["甲基化", "methylation", "methylome"],
    ["根尖", "root tip", "root-tip"],
  ].map(group => group.map(normalize));
  const aliasGroups = new Map(vocabulary.flatMap(group => group.map(term => [term, group])));
  const hanAliases = [...aliasGroups.keys()].filter(term => /\p{Script=Han}/u.test(term))
    .sort((left, right) => right.length - left.length);
  const aliasPatterns = new Map([...aliasGroups.keys()].filter(term => /^[a-z0-9]/.test(term))
    .map(term => [term, new RegExp(`(?:^|[^a-z0-9])${term}(?=$|[^a-z0-9])`)]));
  const aliasesByLength = [...aliasGroups.keys()].filter(term => term.includes(" "))
    .sort((left, right) => right.length - left.length);
  const accessionPattern = /\b(?:E-[A-Z]+-|(?:GSE|GSM|GDS|GPL|PRJ(?:NA|EB|DB|CA)|SRP|ERP|DRP|SRR|ERR|DRR|PXD|OMIX|STDS|STT))\s*\d+\b/gi;

  function accessionKeys(value) {
    return (normalize(value).match(accessionPattern) || []).map(id => id.replace(/\s/g, ""));
  }

  function splitHan(value) {
    const parts = [];
    let remainder = "";
    while (value) {
      const alias = hanAliases.find(term => value.startsWith(term));
      if (alias) {
        if (remainder) parts.push(remainder);
        parts.push(alias);
        remainder = "";
        value = value.slice(alias.length);
      } else {
        remainder += value[0];
        value = value.slice(1);
      }
    }
    if (remainder) parts.push(remainder);
    return parts;
  }

  function compile(raw) {
    const value = normalize(raw).replace(accessionPattern, id => id.replace(/\s/g, ""));
    const tokens = value.match(/"[^"]+"|[^\s",;、，；]+/g) || [];
    const parts = [];
    for (let offset = 0; offset < tokens.length;) {
      const phrase = aliasesByLength.find(alias => {
        const words = alias.split(" ").length;
        return tokens.slice(offset, offset + words).join(" ") === alias;
      });
      parts.push(phrase || tokens[offset]);
      offset += phrase ? phrase.split(" ").length : 1;
    }
    return parts.flatMap(part => {
      if (part.startsWith('"')) return [{ alternatives: [part.slice(1, -1)], literal: true }];
      const words = /^[\p{Script=Han}]+$/u.test(part) ? splitHan(part) : [part];
      return words.map(term => {
        const id = accessionKeys(term).find(key => key === term);
        if (id) return { id };
        return { alternatives: aliasGroups.get(term) || [term], literal: !aliasGroups.has(term) };
      });
    });
  }

  function documentFor({ ids, titles, fields }) {
    const headings = titles.map(normalize).filter(Boolean);
    return {
      ids: new Set(ids.flatMap(accessionKeys)),
      headings,
      title: headings.join(" "),
      text: [...headings, ...fields.map(normalize)].filter(Boolean).join(" "),
    };
  }

  function includes(text, { alternatives, literal }) {
    return alternatives.some(term => !literal && aliasPatterns.has(term)
      ? aliasPatterns.get(term).test(text) : text.includes(term));
  }

  function score(index, terms, raw) {
    let points = 0;
    for (const term of terms) {
      if (term.id) {
        if (!index.ids.has(term.id)) return -1;
        points += 100;
      } else {
        if (!includes(index.text, term)) return -1;
        points += includes(index.title, term) ? 5 : 1;
      }
    }
    if (raw && index.headings.includes(normalize(raw))) points += 20;
    return points;
  }

  function restore({ query, selects }, href = location.href) {
    const params = new URL(href).searchParams;
    query.value = params.get("q") || "";
    for (const [param, select] of Object.entries(selects)) {
      const value = params.get(param);
      if ([...select.options].some(option => option.value === value)) select.value = value;
    }
    return params;
  }

  function updateUrl(url, fields) {
    for (const [param, value] of Object.entries(fields)) {
      if (value) url.searchParams.set(param, value);
      else url.searchParams.delete(param);
    }
    return url;
  }

  function applyFacets(selects, qualified) {
    const facets = Object.entries(selects).map(([key, select]) => ({
      key, select, selected: select.value, tally: new Map(), total: 0,
    }));
    const matches = [];
    for (const item of qualified) {
      const excluded = facets.filter(({ key, selected }) => selected && !item.facets[key].includes(selected));
      if (excluded.length === 0) matches.push(item);
      if (excluded.length > 1) continue;
      for (const facet of excluded.length ? excluded : facets) {
        facet.total += 1;
        for (const value of new Set(item.facets[facet.key])) {
          facet.tally.set(value, (facet.tally.get(value) || 0) + 1);
        }
      }
    }
    for (const { select, tally, total } of facets) {
      for (const option of select.options) {
        const label = option.dataset.label || option.textContent;
        option.dataset.label = label;
        const count = option.value ? (tally.get(option.value) || 0) : total;
        option.textContent = `${label} (${count})`;
      }
    }
    return matches;
  }

  return { compile, documentFor, score, restore, updateUrl, applyFacets };
})();
