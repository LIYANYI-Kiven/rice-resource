# 待复核链接

下列候选在 2026-11-28 的检查中，论文或资源入口至少一项未满足 HTTP 200，或资源入口只能确认到登录页。候选保留供寻找其他可访问的论文版本或正式替代入口。000 表示未收到 HTTP 响应，203 可能是代理或访问验证页面，403 和 5xx 也可能与当前网络环境有关。

| 候选 | 论文响应 | 资源响应 | 入口 |
| --- | --- | --- | --- |
| RiceSuperPIRdb | 429 | 200 | [论文](https://www.nature.com/articles/s41422-022-00685-z) · [资源](https://www.ricesuperpir.com/) |
| Q-TARO（RAP-DB 入口） | 429 | 200 | [论文](https://doi.org/10.1007/s12284-010-9041-z) · [资源](https://rapdb.dna.naro.go.jp/) |
| BU–LGC Rice Assay Search | 200 | 200（登录页） | [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC11708223/) · [资源](https://oligos.biosearchtech.com/Account/Login?return=/kasp-assay-search) |
| RiceXPro | 200 | 000 | [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC3531122/) · [资源](https://ricexpro.dna.affrc.go.jp/) |
| RiceENCODE | 200 | 000 | [论文](https://europepmc.org/article/MED/34455096) · [资源](https://riceencode.ncpgr.cn/) |
| RiceSCBase | 200 | 502 | [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC12537502/) · [资源](http://ricescbase.com/) |
| Plant Reactome | 200 | 503 | [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC7145600/) · [资源](https://plantreactome.gramene.org/) |
| rrBLUP | 403 | 200 | [论文](https://doi.org/10.3835/plantgenome2011.08.0024) · [资源](https://cran.r-project.org/package=rrBLUP) |
| PyRice | 403 | 200 | [论文](https://academic.oup.com/bioinformatics/article/37/7/1037/5879275) · [资源](https://github.com/SouthGreenPlatform/PyRice) |
| Q-TARO 档案 | 429 | 200 | [论文](https://link.springer.com/article/10.1007/s12284-010-9041-z) · [资源](https://dbarchive.biosciencedbc.jp/en/qtaro/desc.html) |
| Ricebase | 200 | 503 | [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC4980570/) · [资源](https://www.ricebase.org/) |
| 水稻单细胞多组学图谱 | 429 | 200 | [论文](https://www.nature.com/articles/s41586-025-09251-0) · [资源](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE232863) |

## 第二批候选

| 候选 | 待核对事项 | 入口 |
| --- | --- | --- |
| RiceLncPedia | 论文正常，项目入口三轮均返回 HTTP 503 | [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC8384608/) · [项目](https://3dgenome.hzau.edu.cn/RiceLncPedia) |
| 美国南部稻育种群体多环境数据 | Dryad 有文件页；本次脚本未能识别论文页面正文 | [论文](https://europepmc.org/article/MED/41906795) · [数据](https://datadryad.org/dataset/doi:10.5061/dryad.j9kd51ctd) |
| SNP-Seek 静态下载入口 | IRRI 公告推荐此备用入口；本轮脚本未能确认文件列表内容 | [论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC5210592/) · [维护公告](https://snp-seek.irri.org/) · [备用入口](https://3kricegenome.s3.amazonaws.com/3kRG_download.html) |
| RiceSEG | 论文及项目主页可浏览；数据仓库需要账号并要求同意共享联系信息 | [论文](https://www.sciopen.com/article/10.1016/j.plaphe.2025.100099) · [数据仓库](https://huggingface.co/datasets/PheniX-Lab/RiceSEG) |

## 主粮作物扩充待复核

- 小麦复合胁迫表达浏览器。浏览器超时，保留同研究的 BioProject 数据入口。[论文](https://europepmc.org/article/MED/37248640) · [资源](https://bar.utoronto.ca/efp_wheat/cgi-bin/efpWeb.cgi)
- MaizeGDB 玉米胁迫表达数据。直接请求返回 403。[论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC11137889/) · [资源](https://www.maizegdb.org/expression)
- 热带玉米普通锈病抗性表型。CIMMYT 文件页直接请求返回 403。[论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC8284423/) · [资源](https://data.cimmyt.org/dataset.xhtml?persistentId=hdl%3A11529%2F10548575)
- Genomes to Fields 玉米多环境试验。Figshare 页面直接请求返回 403。[论文](https://pmc.ncbi.nlm.nih.gov/articles/PMC10616096/) · [资源](https://doi.org/10.6084/m9.figshare.22776806)
