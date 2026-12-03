# 主粮作物育种资源

[打开资源网站](https://liyanyi-kiven.github.io/rice-resource/) · [完整 CSV](docs/catalog.csv) · [LitSense 发现记录](litsense.md) · [English website](https://liyanyi-kiven.github.io/rice-resource/?lang=en)

主目录以资源为单位，包含论文、资源入口、可用性和用途。覆盖水稻及其他作物。同一论文可以对应多个数据集、数据库或软件。[下载完整 CSV](docs/catalog.csv)

## 层级划分

网站按三层浏览，另设一个正交的「资源类型」维度，便于把数据集与数据库、软件分开看。

| 层级 | 含义 | 取值 | 字段 |
| --- | --- | --- | --- |
| L1 领域 | 研究链条上的位置 | 6 个：种质与基因组、转录与表观、蛋白质与修饰、胁迫与抗性、表型与育种、工具与仓储 | `domain` |
| L2 数据类型 | 数据模态或分析对象 | 30 个：如参考基因组与注释、单细胞、空间转录组、N-糖基化、淹水与低氧 | `datatype` |
| L3 资源条目 | 一条可访问的资源 | 532 条，每条含论文入口、资源入口、可用性说明与登录号 | `name` |
| 资源类型 | 交付形态（可与上面三层交叉筛选） | 数据集 454、数据库 55、工具 21、平台与标准 2 | `kind` |

领域与数据类型的对应关系写在 `scripts/build_catalog.py` 的 `TAXONOMY` 中，原表的单一 `category` 字段经 `CATEGORY_LEVEL` 映射到两级；「种质、变异与泛基因组」这类跨度较大的类别再由 `NAME_LEVEL` 逐条指定。新增条目时只需在 `CATEGORY_LEVEL` 登记一次，构建脚本会校验每条资源都能落到确定的数据类型，缺映射会直接报错。

## 数据集增补计划

2026-12-03 第二轮新增 37 条登录号记录：GEO 18 条、ProteomeXchange 12 条、NGDC OMIX 7 条，并把一个项目汇总行改为直达的 GSA 登录号。重点新增水稻干旱—复水及耐旱杂交稻的转录组、蛋白组、磷酸化/乙酰化组和代谢组；条目均保留论文来源与访问状态。[第一轮记录](validation/dataset_additions_2026-12-03.json) · [第二轮登录号与核验记录](validation/dataset_additions_2026-12-03_round2.json)

| 顺序 | 范围与渠道 | 完成判据 |
| --- | --- | --- |
| 1 | 对现有目录按作物 × 数据类型 × 胁迫计数，优先补水稻淹水、复氧、糖基化及缺少田间表型的组合 | 生成有缺口的组合清单 |
| 2 | GEO、ENA、GSA 查测序，PRIDE、iProX、jPOST 查修饰，MetaboLights、Metabolomics Workbench 查代谢，Dryad、学科仓储查表型与组装 | 记录检索式、日期、分页总数及登录号，处理截断或失败的查询 |
| 3 | 按登录号、别名、父子项目及论文交叉核对 | 核实作物、组织、处理与对照、实验方法、论文、文件入口及可用性。保留独立实验分支，标注共享样本或仅元数据记录 |
| 4 | 双语登记后生成站点与 CSV，核对新增数、链接、分类和页面检索 | 发布后验证线上登录号及下载目录。待核条目另记原因 |
| 5 | 增量更新只处理新登录号、源站变更及上轮失败项，缓存成功核验结果 | 同一检索范围连续三次无新增后记为暂时稳定，每轮输出新增、变更、待核数量 |

## 目录结构

```
rice-resource/
├── data/          人工维护的登记表：resources.csv、omics.tsv、crops.tsv、english.psv、repository_links.tsv、publication_dates.json
├── scripts/       生成与核验脚本：build_catalog.py（生成站点与 CSV）、build_stress_index.py、harvest_*.py、discover_*.py、validate_links.py
├── docs/          静态站点，GitHub Pages 的发布目录（catalog.js、hierarchy.js、app.js、style.css 等）
├── validation/    各轮检索与核验记录（JSON）
├── pending.md     待复核链接
├── verification.md  链接验证逻辑与三轮结果
└── litsense.md    LitSense 发现记录
```

`docs/catalog.js` 与 `docs/hierarchy.js`、`docs/catalog.csv` 均由 `scripts/build_catalog.py` 生成，不要手工修改；页面只读取这三个文件。

## 参考项目

- IRRI 的 IRIC 目录用于发现水稻专用数据库和种质数据。[Rice Databases](https://iric.irri.org/resources/rice-databases) · [IRIC Resources](https://iric.irri.org/resources)
- CSIC 等团队的植物育种资源教程和 PuckerLab 的工具项目提供按分析步骤组织的参考结构。[植物育种资源教程](https://github.com/eead-csic-compbio/bioinformatics) · [FunctionalAnnotation](https://github.com/PuckerLab/FunctionalAnnotation)
- PyRice 展示一个基因跨多个水稻数据库联查的实现，适合作为基因 ID 和注释来源核对的参考。[PyRice](https://github.com/SouthGreenPlatform/PyRice)

## 搜索与筛选设计参考

- EMBL-EBI Expression Atlas 的植物实验页与检索帮助展示了按物种、实验条件筛选及同义词扩展的做法。本项目使用轻量的中英文词表，例如将「水稻耐淹」拆为物种与处理条件检索。 [植物实验页](https://www.ebi.ac.uk/gxa/plant/experiments) · [检索帮助](https://ebi-gene-expression-group.github.io/atlas-help-pages/help-page.html)
- NCBI GEO DataSets 把登录号、物种和数据类型作为独立字段。本项目按完整登录号精确匹配，并支持全角字符及编号前缀后的空格。 [GEO 检索指南](https://www.ncbi.nlm.nih.gov/geo/info/qqtutorial.html)
- CZ CELLxGENE Discover 的开源数据门户按元数据组合筛选并保留数据来源。本项目在筛选菜单显示当前可命中的数量，并通过 URL 保存检索条件。 [开源门户](https://github.com/chanzuckerberg/single-cell-data-portal)
- PyRice 将多个水稻数据库的查询结果统一输出。本项目在整理目录和档案索引间传递同一关键词，便于在两个证据范围内检索。 [PyRice](https://github.com/SouthGreenPlatform/PyRice)

## 链接检查

2026-11-28 从执行环境对论文链接和资源入口发起 GET 并跟随重定向。主表两侧均收到 HTTP 200。对于出版社限制的页面，优先改用同一论文的公开存档或文献记录。论文入口可能是全文或摘要记录。网页可达、文件可下载、软件可运行和需要登录分别记录；本次未对全部文件逐一下载，也未逐一运行软件。[待复核链接](pending.md)

联合分析时请先核对参考组装与注释版本，例如 IRGSP-1.0、MSU7 基因编号或新版组装。QTL/GWAS 关联、共表达和调控预测用于筛选候选，结合原论文查证其遗传和实验支持。

## 参考基因组与基因功能

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| RAP-DB | 在线检索；站内提供注释与序列下载 | 以日本晴 IRGSP-1.0 为基准，整合基因模型、文献功能、变异、表达和共表达证据。 | [资源](https://rapdb.dna.naro.go.jp/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC13396045/) |
| Rice Genome Annotation Project（RGAP/MSU） | 在线查询；提供基因组及注释文件 | 查询 LOC_Os 位点、基因注释、表达与共表达模块。 | [资源](https://rice.uga.edu/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC11701632/) |
| Oryzabase | 在线检索；种质和突变体材料按站点规则申请 | 查询基因名、性状、突变体和遗传资源，适合核对历史命名。 | [资源](https://shigen.nig.ac.jp/rice/oryzabase/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC1347487/) |
| funRiceGenes | 在线检索；站点链接数据仓库 | 按基因和性状查找已发表的水稻基因功能证据。 | [资源](https://funricegenes.github.io/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC9018921/) |
| funRiceGenes 数据仓库 | 公开仓库包含基因和关键字表；使用前核对具体文件许可 | 适用于批量关联水稻基因、功能描述、关键词和家族。 | [资源](https://github.com/funRiceGenes/funRiceGenes.github.io) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC9018921/) |

## 种质、变异与泛基因组

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| RiceVarMap v2 | 官网提供 SNP/InDel 在线查询与下载；此处论文为初版 | 查询 4,726 份种质的变异、基因型、单倍型与性状关联。 | [资源](https://ricevarmap.ncpgr.cn/v2/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC4384008/) |
| Rice SNP-Seek 数据集 | IRRI 数据入口列出可用群体与获取方式 | 查找 3K、HDRA、联合参考群体及部分育种材料的基因型资源。 | [资源](https://iric.irri.org/resources/snp-seek-datasets) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC5210592/) |
| RPAN | 浏览器；站内提供数据入口 | 基于 3K 水稻构建泛基因组，查询基因存在缺失和群体差异。 | [资源](https://cgm.sjtu.edu.cn/3kricedb/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC5753280/) |
| Rice Gene Index | 站内浏览；下载范围以站点为准 | 比较亚洲栽培稻不同基因组之间的泛基因组基因编号和注释。 | [资源](https://riceome.hzau.edu.cn/) · [论文](https://cgspace.cgiar.org/items/2fd356ea-5873-4f23-9217-77405946d1fe) |
| MBKbase for rice | 在线查询；批量下载范围待核对 | 整合种质、基因型、单倍型和表型，用于候选等位基因筛选。 | [资源](https://www.mbkbase.org/rice) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC7145604/) |
| Rice Diversity 数据中心 | 按研究提供基因型、表型及补充数据下载 | 整合水稻多样性研究的关联作图群体及标记资源。 | [资源](https://ricediversity.org/data/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3195253/) |
| PanOryza | Zenodo 提供 pangene 矩阵和分析输入输出 | 基于 16 套高质量组装建立亚洲栽培稻跨品种的基因对照表。 | [资源](https://zenodo.org/records/14772953) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC12758395/) |

## 性状定位与标记

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| RicePilaf | 网页分析入口；论文说明数据与代码获取方式 | 对 GWAS/QTL 区间整合泛基因组、共表达、表观和功能注释，排序候选基因。 | [资源](https://ricepilaf.bioinfodlsu.com/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC11148593/) |

## 表达与调控

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| RiceFREND（RAP-DB 入口） | RAP-DB 位点页展示整合的共表达网络 | 基于 RiceXPro 寻找共表达模块及与候选基因相关的基因。 | [资源](https://rapdb.dna.naro.go.jp/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3531108/) |
| TENOR in RAP-DB | 在线查询整合数据；下载范围以站点为准 | 查看水稻环境与处理条件下的 RNA-seq 表达变化。 | [资源](https://rapdb.dna.naro.go.jp/TENOR_in_RAP-DB.html) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC13396045/) |
| RED 2.0 | 官方提供表达矩阵、参考基因组和元数据 | 基于端粒到端粒参考基因组整合多条件下的 mRNA、lncRNA、circRNA 表达，并提供分析入口。 | [资源](https://ngdc.cncb.ac.cn/red/download) · [论文](https://europepmc.org/article/MED/42935250) |
| ROADv2 | 网页检索与可视化；批量范围以官网为准 | 从 RNA-seq 数据比较水稻组织和处理条件的表达，辅助功能注释。 | [资源](https://roadv2.khu.ac.kr/rice/expression/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC11671470/) |
| RiceNCexp | 官方提供表达矩阵、FASTA 和位置信息 | 联查水稻非编码 RNA、编码基因及其共表达，筛选调控关联。 | [资源](https://cbi.njau.edu.cn/RiceNCexp/download.php) · [论文](https://europepmc.org/article/MED/35762882) |

## 单细胞与空间组学

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| Rice Spatio Temporal Atlas（RSTA） | 官方处理数据页提供 H5AD 等文件入口 | 中花 11 从种子到种子的生命周期空间转录组和单核 RNA 图谱。 | [资源](https://db.cngb.org/stomics/datasets/STDS0000421/data) · [论文](https://europepmc.org/article/MED/42838048) |
| RSTA 分析代码 | 公开代码；配套数据见 RSTA 数据条目 | 访问图谱的配套处理和建模代码，可用于复现水稻时空表达分析。 | [资源](https://github.com/RiceSpatioTemporalAtlas/RSTA) · [论文](https://europepmc.org/article/MED/42838048) |

## 通路与功能分析

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| PlantTFDB | 在线分类和下载入口；数据范围以物种页面为准 | 查询水稻转录因子家族、基因列表及调控分析入口。 | [资源](https://planttfdb.gao-lab.org/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC5210657/) |

## 育种和机制分析工具

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| GAPIT v4 | 公开代码；需输入本项目基因型和表型 | 水稻 GWAS 和基因组预测，可将 GWAS 结果纳入预测模型。 | [资源](https://github.com/jiabowang/GAPIT) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC13183175/) |
| PLINK 1.9 | 工具下载和文档；使用自备数据 | 基因型质控、群体结构辅助分析、LD 和变异筛选。 | [资源](https://www.cog-genomics.org/plink/1.9/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC4342193/) |
| rMVP | 公开代码；使用自备数据 | 大规模水稻群体 GWAS 与关联信号可视化。 | [资源](https://github.com/xiaolei-lab/rMVP) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC9040015/) |
| R/qtl2 | 公开软件与示例；使用自备数据 | 对分离群体及多亲本群体进行 QTL 扫描。 | [资源](https://kbroman.org/qtl2/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC6366910/) |
| BGLR | 公开软件；使用自备数据 | 以贝叶斯模型进行基因组预测并比较标记效应假设。 | [资源](https://cran.r-project.org/package=BGLR) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC4196607/) |
| Primer3 | 公开代码；使用自备模板序列 | 为水稻候选位点或表达验证设计 PCR 引物，需另查基因组特异性。 | [资源](https://github.com/primer3-org/primer3) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3424584/) |
| DESeq2 | 公开软件、文档和示例；使用自备计数矩阵 | 对水稻 RNA-seq 计数进行差异表达分析，以定位候选机制。 | [资源](https://bioconductor.org/packages/DESeq2/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC4302049/) |
| WGCNA | 公开软件；使用自备表达矩阵 | 构建共表达模块并与表型关联，提出候选调控基因。 | [资源](https://cran.r-project.org/package=WGCNA) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC2631488/) |
| Seurat | 公开软件、文档和示例；使用自备数据 | 对水稻单细胞或单核数据聚类、整合及比较，细胞类型需结合植物标记解释。 | [资源](https://satijalab.org/seurat/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC8238499/) |
| MCScanX | 公开代码；使用自备注释和比对结果 | 比较水稻品种或野生近缘种基因组共线性及复制事件。 | [资源](https://github.com/wyp1125/MCScanX) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3326336/) |
| BCFtools | 工具、代码和文档公开；使用自备 VCF/BCF | 对水稻变异做分样本过滤、标准化及合并。 | [资源](https://samtools.github.io/bcftools/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC7931819/) |
| SnpEff | 公开软件；参考序列及注释版本须匹配 | 预测水稻 SNP 和 InDel 对基因及转录本的影响。 | [资源](https://pcingola.github.io/SnpEff/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3679285/) |
| Beagle 5 | 软件与文档公开；输入自备基因型和相容参考组 | 对水稻群体基因型进行定相和填补。 | [资源](https://faculty.washington.edu/browning/beagle/beagle.html) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC6128308/) |
| TASSEL | 软件入口公开；使用自备数据 | 对水稻群体做标记关联、连锁不平衡和基因型分析。 | [资源](https://www.maizegenetics.net/tassel) · [论文](https://europepmc.org/article/MED/17586829) |
| GEMMA | 公开代码；使用自备数据 | 利用线性混合模型开展 GWAS 并控制亲缘关系。 | [资源](https://github.com/genetics-statistics/GEMMA) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3386377/) |
| Scanpy | 公开软件和文档；使用自备 H5AD 或矩阵 | 处理水稻单细胞和单核表达矩阵并进行聚类和标记分析。 | [资源](https://scanpy.readthedocs.io/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC5802054/) |
| clusterProfiler | 公开软件；可输入水稻自定义基因集和背景 | 对候选基因做功能富集，注意物种和 ID 对应关系。 | [资源](https://bioconductor.org/packages/clusterProfiler/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC8454663/) |

## 组学数据与通路仓储

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| NCBI GEO | 公开记录可检索并按项目下载；不同研究提供的处理数据不同 | 搜索水稻组织、发育和胁迫的转录组及功能基因组实验。 | [资源](https://www.ncbi.nlm.nih.gov/geo/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3245032/) |
| MetaboLights | 公开研究可下载；按项目检查数据与注释 | 复用水稻代谢组样本、质谱文件和代谢物注释。 | [资源](https://www.ebi.ac.uk/metabolights/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3531110/) |
| PRIDE | 公开数据集展示文件和访问号 | 查找水稻蛋白质组和蛋白修饰数据。 | [资源](https://www.ebi.ac.uk/pride/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC8728295/) |

## 第二批扩充

这批使用页面内容匹配来复查论文和资源入口。[验证逻辑和三轮结果](verification.md)

### 种质、变异与泛基因组

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| GrameneOryza | 在线浏览多套稻属组装、注释和变异；论文列有下载入口 | 比较水稻及近缘种基因组、基因树和参考基因组上的群体变异。 | [资源](https://oryza.gramene.org/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC11986821/) |
| OryzaGenome 2.1 | 野生稻基因型查询入口；下载范围以项目页面为准 | 查询野生稻种质的多态性，用于从野生近缘资源中寻找候选等位基因。 | [资源](https://viewer.shigen.info/oryzagenome21detail/index.xhtml) · [论文](https://link.springer.com/article/10.1186/s12284-021-00468-x) |

### 参考基因组与基因功能

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| IC4R-2.0 | 官方文件列表提供 GFF、表达等；另有公开 API 文档 | 利用 RNA-seq 更新水稻基因模型，并提供表达及剪接数据。 | [资源](https://ngdc.cncb.ac.cn/ic4r/download) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC7646092/) |

### 性状定位与标记

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| GWAS Atlas（水稻） | 官方文件列表含水稻关联结果压缩表 | 把已发表的水稻变异–性状关系转成可下载的候选位点查找表。 | [资源](https://ngdc.cncb.ac.cn/gwas/download) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC9825481/) |
| Q-TARO 历史档案 | 国家生物科学数据库中心提供带字段说明的文件列表 | 追溯已发表水稻 QTL 的性状、区间和标记，适用于历史研究的复查。 | [资源](https://dbarchive.biosciencedbc.jp/en/qtaro/data-1.html) · [论文](https://link.springer.com/article/10.1007/s12284-010-9041-z) |

### 育种和机制分析工具

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| CropGS-Hub | 平台页面可到达；登录和在线任务执行条件以官网为准 | 整合包括水稻在内的作物基因型、表型和关联信号，提供基因组预测与杂交组合设计。 | [资源](https://iagr.genomics.cn/CropGS/) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC10767954/) |

### 图像表型与多环境试验

| 资源 | 数据或工具可用性 | 主要内容 | 入口 |
| --- | --- | --- | --- |
| CVRP | Hugging Face 数据集页面；用途遵守仓库许可，未逐文件下载 | 水稻穗图像及标注，用于穗分割、品种识别、计数与表型提取。 | [资源](https://huggingface.co/datasets/CVRPDataset/CVRP) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC12709888/) |
| IRRI 精英稻多环境试验 | 论文附属文件提供跨环境表型、标记与种质说明 | 用于对水稻基因组预测及基因型与环境互作模型进行对照评估。 | [资源](https://pmc.ncbi.nlm.nih.gov/articles/PMC9908796/#MOESM4) · [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC9908796/) |

## 网页维护

编辑 `data/resources.csv`、`data/omics.tsv` 或 `data/crops.tsv` 并同步更新 `data/english.psv` 后，先运行 `python3 scripts/dates.py` 刷新日期，再运行 `python3 scripts/build_catalog.py`。三张表字段一致，差别在是否带登录号：有公共登录号的数据集写 `data/crops.tsv` 并填「登录号」「组学」列，页面才会把它标为「数据集」并支持按登录号精确检索；数据库、软件与平台写 `data/resources.csv`。英文表按「资源|英文名|英文摘要|英文可用性」逐行对应，资源名必须与中文表完全一致，否则构建会中断。脚本生成网页和下载表共用的数据文件。在仓库的 Settings → Pages 中选择 Deploy from a branch，分支选 `main`，目录选 `/docs`。发布完成后，Pages 设置会显示公开访问地址。

## NCBI 与 EMBL-EBI 交叉入口

网页可以按 NCBI 或 EMBL-EBI 筛选。用 `data/repository_links.tsv` 记录经过源库交叉引用核对的第二入口及别名。源库筛选依据主入口和交叉入口的域名；同一条目可能同时显示在两个库的筛选结果中，目录总数只计一次。RNA 与质谱等独立数据层有不同登录号时，各自保留。当前映射是首批手工审核结果。

- 3K 原始序列项目由 ENA 和 NCBI 共用项目号 PRJEB6180，ENA 文件报告同时列 ERP005654。[NCBI](https://www.ncbi.nlm.nih.gov/bioproject/PRJEB6180) · [ENA](https://www.ebi.ac.uk/ena/browser/view/PRJEB6180)
- 玉米渗透胁迫 RNA 项目的 BioStudies 元数据把 E-MTAB-11331 链到 ENA 研究 ERP134697，ENA 文件报告给出 BioProject PRJEB50145。配套质谱的独立登录号为 PXD037099。[BioStudies](https://www.ebi.ac.uk/biostudies/arrayexpress/studies/E-MTAB-11331) · [ENA](https://www.ebi.ac.uk/ena/browser/view/PRJEB50145)

### 批量数据库发现

`python3 scripts/discover_repositories.py repository-candidates.json --limit 10` 对五种作物（水稻、玉米、小麦、高粱、大麦）分别查询干旱、热和盐胁迫，从 GEO 与 BioStudies 读取候选。2026-11-28 首轮 30 个查询返回 287 条结果。重复查询与 `E-GEOD` 镜像归一后为 183 个唯一候选登录号。这些是待筛查候选，包含可能不相关的命中。每组最多抓取前 10 个结果，原始数据库命中总数和实际获取数均见 [批次记录](validation/repository-search.json)。

目录中已核对的新增数据有来源论文、独立登录号和双语说明。例如，高粱 `GSE48205` 和 BioStudies `E-GEOD-48205` 是同一表达数据；大麦 `E-MTAB-13599` 的 RNA-seq 与 `E-MTAB-13600` 的 ATAC-seq 是同论文的独立数据层，各保留一条记录。

## 水稻转录组与耐淹专题

[双语目录](https://liyanyi-kiven.github.io/rice-resource/) 的“水稻耐淹与低氧”筛选收录有原论文匹配的 16 条资源。条目说明覆盖整株淹没、渍水、缺氧萌发和复氧或退水恢复。胚芽鞘无氧数据、根区渍水数据和营养期完全淹没数据对应不同实验条件，按条目核对组织、处理与时间。

[水稻转录组候选索引](https://liyanyi-kiven.github.io/rice-resource/rice-transcriptome-candidates.csv) 包含三类来源的搜索快照，并附 GEO 元数据中的 PMID 和论文链接。可以按 `flood_keyword_hit=yes` 筛查淹水或低氧线索。BioStudies 的 `E-GEOD-*` 与相应 GEO 记录共享分组键，ENA 测序运行则按 INSDC 项目登录号聚合。不同仓储里的项目和子系列可能部分重叠，仍需按样本与原论文确认。

用 `python3 scripts/discover_rice_transcriptomes.py` 刷新索引。[来源覆盖记录](validation/rice-transcriptome-coverage.json) 列出实际查询及返回量。GEO 按物种和表达实验类型分页；BioStudies 按物种与表达关键词匹配；ENA 按水稻分类树和 TRANSCRIPTOMIC 库来源选取测序运行，因此候选也可能含小 RNA 等其他转录来源。标题或关键词命中只表示候选，可能含其他物种或由复用论文提及的记录。该快照覆盖列明的公开查询范围，独立归档、未公开项目、漏标和未匹配实验仍待补查。

## 作物 × 胁迫检索矩阵

[候选矩阵 CSV](https://liyanyi-kiven.github.io/rice-resource/crop-stress-candidates.csv) 覆盖水稻、玉米、小麦、高粱、大麦、谷子、大豆、马铃薯、木薯和甘薯。2026-11-28 对 GEO 和 BioStudies 执行 240 个查询，涵盖干旱、高温、低温、盐、淹水或低氧、营养缺乏、宿主病害抗性、宿主虫害抗性，以及热旱、盐旱、低温低氧和热盐四种复合主题。每组读取至多前五条，空结果也在 CSV 留行。跨库镜像有共同分组键，搜索查询、作物和来源均保留。

复合主题使用两组条件的 AND 检索。只有原论文或样本设计确认同时或明确组合施加胁迫的资料才进入主目录的“复合胁迫”筛选。论文分别讨论两种胁迫或检测到另一种胁迫的表达信号，都只作检索线索。主目录新增资源经来源论文和入口核验，其中一部分来自补充文献和档案检索。

```bash
python3 scripts/discover_repositories.py crop-stress-search.json --limit 5 --candidate-csv docs/crop-stress-candidates.csv
```

[每组查询统计](validation/crop-stress-matrix.json)。数据库返回的候选需要复核处理设计、物种与论文关系，词汇和数据库索引也会影响覆盖范围。

## 植物胁迫数据总索引

[双语总索引](https://liyanyi-kiven.github.io/rice-resource/stress.html) · [下载索引 CSV](https://liyanyi-kiven.github.io/rice-resource/plant-stress-index.csv)

2026-11-30 完成 GEO、EMBL-EBI BioStudies/ArrayExpress、ENA 的三轮全结果检索。与上一次作物 × 胁迫候选矩阵交叉检查，该矩阵中的 429 个来源与登录号组合均可在总索引找到。详见[逐轮检索记录](validation/plant-stress-harvest.json)。

- GEO 以绿植物分类树、Series 类型和胁迫词组检索，按 Entrez History 分页。
- BioStudies 在 ArrayExpress 集合中按 16 个具名作物和模式植物及胁迫词组检索并分页。
- ENA 以绿植物分类树与项目标题中的胁迫词组检索测序运行，聚合到项目登录号。
- GEO 与 BioStudies 的明确 `GSE`／`E-GEOD` 镜像合为一组，源库链接分别保留。用登录号匹配已有人工目录，并保留 GEO 元数据中的 PubMed 号。其他跨库关系与样本重用仍需逐条核对。

复跑 `python3 scripts/harvest_plant_stress.py plant-stress-harvest.json --rounds 3`，然后执行 `python3 scripts/build_stress_index.py plant-stress-harvest.json`。这三轮验证的是既定三库查询范围里登录号集合稳定。涉及缩写、缺失物种标签、未公开数据和其他独立仓储的研究仍可能遗漏。索引保留档案元数据，匹配关键词的未审记录可能需要剔除。


## 2026-11-30 修饰资源与 StressDB 更新

主目录由 146 条扩充至 197 条。修饰专题区分实验质谱、整合数据库及计算预测。三条水稻 N-糖基化归档来自同一篇论文，两个琥珀酰化项目分别提供原始数据和注释谱图。引用时按论文分组，获取文件时按登录号分组。水稻萌发胚与幼苗的糖基化图谱适合做组织或发育背景对照，入库条目没有把它们标作耐淹差异数据。[修饰专题](https://liyanyi-kiven.github.io/rice-resource/?data=modifications)

[植物胁迫数据库专题](https://liyanyi-kiven.github.io/rice-resource/?data=stress-databases)汇集 SCIPDb、PRGdb、PncStress、PlaASDB、PlantExp 及其他整合数据库。对原站本次访问失败的 NetREx、qPTMplants，站内卡片使用可访问的数据库注册记录，并说明原站状态。

[StressDB 实验索引](https://liyanyi-kiven.github.io/rice-resource/stressdb.html)收录其公开实验列表的 281 条记录。以 50、75、100 为分页大小分别取得 6、4、3 页，三轮的记录与字段哈希一致。源站标注 268 条仅元数据、10 条完整表达、3 条部分表达。列表未返回 PMID。StressDB 数据也已并入植物胁迫数据总索引。按档案登录号将 10 条记录归入原有分组，其余 271 条各自成组。267 条记录可从标准登录号生成原始档案入口，文件及论文对应关系请在源库核对。5 条 GEO 登录号经 GEO 系列标题核对属于非植物研究，保留原始元数据并停用错误链接（GSE12345、GSE23456、GSE34567、GSE45678、GSE56789）。[整合审计](validation/stressdb-integration.json) [StressDB 官方说明](https://stressdb.com/about) · [分页核验记录](validation/stressdb.json)

复跑 StressDB 全列表核验依次执行 `python3 scripts/harvest_stressdb.py` 和 `python3 scripts/merge_stressdb.py`。重建三库胁迫索引的脚本也会复用当前 StressDB 快照。从主表重新生成网站目录使用 `python3 scripts/build_catalog.py`。StressDB 之外的资源库、索引未标注的条件与尚未归档的研究需要继续补查。

## 2026-12-01 数据集扩充

按既有登记格式补充 28 条水稻数据集，全部带公共登录号。补录后相关类型达到：DNA 甲基化 5 条、染色质与 ATAC 5 条、组蛋白修饰 5 条、单细胞 12 条、转录组与翻译组 4 条、胁迫多组学 3 条、复合胁迫 11 条、病虫害抗性 8 条、产量与品质 8 条、性状定位与关联 7 条。录入口径与核验方式如下。

- 每条的登录号与标题取自 NCBI GEO 摘要接口，论文入口用该系列注册的 PubMed 编号，并逐条比对 GEO 系列标题与 PubMed 题名是否指向同一研究；没有关联论文的系列不收录。
- 28 个 GEO 入口逐个发起 GET，均返回 HTTP 200；论文入口统一指向 Europe PMC 的 MED 记录，与站内既有条目同一写法。出版社与文献库对脚本请求可能返回 403，浏览器可正常打开，这一点与 2026-11-28 的链接检查记录一致。
- 摘要只写该系列实际测了什么、样本量与对照设计，不写原论文未支持的结论。SuperSeries 在可用性栏注明含哪些子系列，避免读者把一个入口当成单次实验。
- 组学列按实际检测层面填写（如「BS-seq；DNA 甲基化；转录组」「ChIP-seq；组蛋白修饰」），供筛选与交叉检索使用。
- 蛋白质组、O-糖基化两类仍偏少：这类原始质谱数据主要存放在 PRIDE、iProX 等蛋白质组仓库，GEO 收录有限，本次没有硬凑条目。PRIDE 检索接口在本次执行环境返回 500，待接口恢复后按其 PXD 登录号单独补录。

## 2026-12-01 第二批数据集扩充（26 条）

在上一批 28 条之后续补 26 条，全部带公共登录号与可核对的论文编号，其中 21 条来自 GEO，5 条来自 ProteomeXchange（PXD）。补录后：淹水与低氧 19 条、复合胁迫 12 条、非生物胁迫 22 条、胁迫多组学 4 条、病虫害抗性 10 条、单细胞 15 条、空间转录组 7 条、蛋白质组 4 条、O-糖基化 2 条、N-糖基化 7 条、磷酸化与修饰组 9 条、组蛋白修饰 6 条、DNA 甲基化 6 条、RNA 修饰 6 条、表型与多环境试验 4 条、产量与品质 10 条。

- 蛋白质组仓库的补录：PRIDE 检索接口本次仍返回 500，改由 ProteomeXchange 汇总接口（`api/proxi/v0.1`）检索水稻条目，逐条取详情页核对标题、物种、修饰类型与 PubMed 编号；入口统一指向 `proteomecentral.proteomexchange.org/ui?pxid=` 汇总页，可用性栏注明原始谱图分别托管于 PRIDE、iProX、jPOST、MassIVE。
- 去重时发现水稻 O-GlcNAc 化学蛋白质组（PXD036527）与幼苗 N-糖基化图谱（PXD054828）在上一批已以 PRIDE 直链登记，本批不再重复收录，两条旧条目保留。
- O-糖基化补的是拟南芥 SPY 介导的蛋白 O-岩藻糖基化图谱（PXD038490，Part 2 为 PXD038491）：凝集素富集加质谱鉴定数百个底物，spy 突变体中修饰消失或下降。该条为跨物种参照，作物列标拟南芥，不与水稻 O-GlcNAc 条目混算。
- GEO 条目仍按 2026-12-01 首次补录的口径核验：登录号与标题取自 `esummary db=gds`，论文号取该系列注册的 PubMed 编号，再取 `esummary db=pubmed` 逐条比对题名；题名不一致或没有关联论文的系列（如仅登记 SNP 芯片的深水稻多样性数据）不收录，另有 5 条 2025—2026 年新系列因尚无 PubMed 编号暂缓。
- 空间转录组补的是激光显微切割分区与叶段梯度取样两类，可用性栏写明「非条形码空间组」，避免与 Visium、Stereo-seq 这类带坐标的空间数据混为一谈。
- 26 个新增入口逐个发起 GET，均返回 HTTP 200；论文入口沿用 Europe PMC 的 MED 写法，脚本请求可能被出版社或文献库拒绝（403），浏览器可正常打开。
- 仍偏少的类型是「通路与功能注释」（1 条，属数据库而非数据集）、「育种平台与标准」（2 条）与「数据仓储」（3 条），这三类本身不是实验数据，后续按平台与标准补，不按登录号凑数。

## 2026-12-01 第三批：goal-driven 全量补录（66 条）

按 goal-driven 框架（目标与判据 → 多源召回 → 闸门筛选 → 人工复核 → 覆盖审计）补录 106 条，主目录由 223 条增至 329 条，数据集由 145 条增至 251 条。原始检索式、候选池、剔除原因与覆盖矩阵见[召回审计](validation/dataset_recall_2026-12-01.json)。

### 判据与通道

判据四条同时满足：有公共登录号且入口可访问；有 PubMed 编号且系列/项目标题与论文指向同一研究；检测层面可归入 30 个数据类型；样本数 ≥ 2。通道三路：GEO `esearch/esummary db=gds`（R1 24 条检索式，R2 6 条定向补检）、ProteomeXchange `proxi/v0.1`（12 个关键词，13 个项目核到 PubMed 编号）、BioStudies/ArrayExpress 仅作既有条目的镜像维护（本轮未跑）。

R1 去重后候选池 1126 个系列，闸门剔除 448 条：无 PubMed 编号 356、已收录 72、无检测数据 14、样本不足 11。短名单 100 条进入人工复核，连同 R2、PXD 与池内剩余候选共复核 160 余条，分三轮写入，收录 106 条。

### 本批落点

| 数据类型 | 前 | 后 | 数据类型 | 前 | 后 |
|---|---|---|---|---|---|
| 非生物胁迫 | 22 | 38 | 产量与品质 | 10 | 22 |
| 病虫害抗性 | 10 | 25 | 染色质与 ATAC | 5 | 14 |
| DNA 甲基化 | 6 | 17 | 空间转录组 | 7 | 12 |
| 组蛋白修饰 | 6 | 12 | 性状定位与关联 | 7 | 11 |
| 磷酸化与修饰组 | 9 | 13 | 表达与共表达 | 9 | 17 |
| 淹水与低氧 | 19 | 22 | 蛋白质组 | 4 | 6 |
| 赖氨酸酰化 | 4 | 6 | O-糖基化 | 2 | 4 |
| RNA 修饰 | 6 | 7 | 转录组与翻译组 | 4 | 9 |
| 复合胁迫 | 12 | 13 | 泛基因组与比较 | 6 | 6（截断待补） |

本批的重点不在平摊数量，而在补齐此前的结构性缺口：蛋白质组与修饰组改用 ProteomeXchange 通道，补入水稻全局蛋白质组、水稻早期种子乙酰化组、饥饿与淹水条件下的组蛋白丁酰化/巴豆酰化、拟南芥 N 端乙酰化组与两套磷酸化蛋白质组；O-糖基化补入 AtAGM 缺失的 O-GlcNAc 与 SPY 底物 CPN20 的 O-岩藻糖基化，与上一批的 SPY 全谱构成互证；空间转录组补入玉米 Visium 与三套激光显微切割数据，使该类型不再只覆盖水稻；淹水方向补入缺氧—复氧的胚芽鞘转录组与表观组、播深调控的中胚轴转录组，直接对应耐淹萌发问题。

### 收敛声明（必须按此口径引用）

- 每个类型的状态分四类：`ADDED`（本批新增）、`SATURATED`（本判据与本通道内无新系列）、`NO_QUALIFYING_CANDIDATE`（候选有但不符合判据）、`NON_DATASET`（该类型本身不是实验数据，如工具、仓储、平台、通路）。
- 泛基因组类型标记为**查询截断**：检索式报告 1388 条、实际取回 400 条后未再分页，不能算饱和，需分页重跑后补。
- 单细胞、N-糖基化、参考基因组、胁迫多组学、胁迫数据库、群体变异、表型与多环境试验在 GEO 内已无符合判据的新系列，标注 `SATURATED` 仅限本判据与本渠道。
- GSA/NGDC、MetaboLights、MassIVE 直连未执行（`NOT_RUN`），不得视为已覆盖。开放检索无法证明穷尽，本报告只主张「在所列判据、通道与配额下达到工程饱和」。
- 106 个入口（GEO 96、PXD 10）逐个 GET 全部返回 200。子系列的 GEO 标题多为检测层面描述（如「ChIP-seq of H2A.Z and H3」），与论文题名的词面重合度低属正常，一致性以 GEO 登记的 PubMed 编号与内容为准，未按词面相似度剔除。
