# LitSense 发现记录

2026-11-28 调用 NCBI LitSense 2.0 段落 API。水稻、玉米、小麦、大麦／高粱／小米四组作物与非生物胁迫、病虫害宿主抗性、高产稳产优质和多组学四组问题交叉，共 16 组。每组返回 100 条排序段落，共 1,600 条，其中 47 条出现显式 URL。[逐查询计数](validation/litsense-search.json)

```bash
python3 discover_litsense.py litsense-candidates.json --full-text availability-links.json
python3 dates.py
python3 build_catalog.py
```

检索脚本提取段落的 PMID、PMCID 和显式 URL。本次 47 条有链接的段落涉及 33 个不同 PMID。对有 PMCID 的 31 篇，批量读取了 31 篇全文 XML，其中 6 篇在可用性章节提供显式外链。正文、附件及门户入口继续按原论文核对。本轮纳入的 RiceRNA、WheatQTLdb 和小麦表达浏览器都有 LitSense 线索。补充搜索直接查期刊与机构仓储，区分论文自己的入口、引用别人的资源、通用门户和失效地址。日期使用 Europe PMC 或 Crossref 的论文发表元数据；仅核对到年份就显示年份。

LitSense 的排序窗口、开放全文权限和候选筛选范围影响覆盖。段落里的链接计数并不覆盖全文之外的附件与链接。目录在扩充阶段，当前未逐篇完成 1,600 条检索结果对应全文的审查，也未达到连续三轮无新增。抗性栏目使用作物宿主表型、育种试验与标记资料。
