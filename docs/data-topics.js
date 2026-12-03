"use strict";

const hasMethod = (row, method) => row.omics.split("；").includes(method);
const accessionIn = (...ids) => row => ids.includes(row.accession);
const nameIn = (...names) => row => names.includes(row.name);
const isTool = row => row.category === "组学分析工具";
const dataTopics = {
  "single-cell": [
    ["RNA 与 ATAC 联合图谱", "Joint RNA and ATAC atlases", row => hasMethod(row, "单细胞 ATAC")],
    ["单核 RNA 图谱", "Single-nucleus RNA atlases", row => !isTool(row) && hasMethod(row, "单核 RNA")],
    ["细胞图谱数据库", "Cell atlas databases", nameIn("scPlantDB 植物细胞图谱数据库")],
    ["单细胞 RNA 数据", "Single-cell RNA datasets", row => !isTool(row) && hasMethod(row, "单细胞 RNA")],
    ["分析工具", "Analysis tools", row => isTool(row) && (hasMethod(row, "单细胞 RNA") || hasMethod(row, "单核 RNA"))],
  ],
  spatial: [
    ["全生命周期时空图谱", "Life-cycle spatial atlases", accessionIn("STDS0000421")],
    ["胁迫与共生", "Stress and symbiosis", accessionIn("STT0000026", "GSE316219")],
    ["组织与发育图谱", "Tissue and developmental atlases", row => row.category === "空间转录组"],
    ["分析工具", "Analysis tools", row => isTool(row) && hasMethod(row, "空间转录组")],
  ],
  "stress-multiomics": [
    ["淹没、渍水与低氧", "Submergence, waterlogging and hypoxia", accessionIn("GSE180100", "GSE128680", "GSE111308")],
    ["干旱、复水与耐旱", "Drought, recovery and drought tolerance", accessionIn("PXD042392", "PXD003634", "E-MTAB-11331", "PXD037099", "PRJCA052664", "CRA042099", "OMIX016543", "OMIX016544", "OMIX016545", "GSE315654", "PXD064898", "PXD064916", "OMIX017007", "OMIX017012", "OMIX017018", "OMIX017029")],
    ["高温胁迫", "Heat stress", accessionIn("E-MTAB-13599", "E-MTAB-13600")],
    ["复合胁迫", "Combined stresses", row => accessionIn("PRJNA758708", "GSE153932", "PXD052587")(row) || nameIn("马铃薯热、旱、渍水单独及复合处理多组学")(row)],
  ],
  atac: [
    ["单细胞 ATAC", "Single-cell ATAC", row => hasMethod(row, "单细胞 ATAC")],
    ["胁迫响应 ATAC-seq", "Stress-response ATAC-seq", accessionIn("GSE180100", "GSE128680", "E-MTAB-13600")],
    ["组织开放染色质图谱", "Tissue chromatin accessibility atlases", row => hasMethod(row, "ATAC-seq")],
  ],
  pangenome: [
    ["泛基因组与多基因组比较", "Pangenomes and multi-genome comparison", nameIn("玉米 NAM 26 基因组", "RPAN", "Rice Gene Index", "PanOryza", "GrameneOryza")],
    ["配套重测序和群体变异", "Related resequencing and population variation", nameIn("3K 水稻基因组原始测序", "RiceVarMap v2", "Rice SNP-Seek 数据集", "MBKbase for rice", "Rice Diversity 数据中心", "OryzaGenome 2.1", "SorghumBase")],
  ],
  "stress-databases": [
    ["复合胁迫与表型", "Combined stress and phenotypes", nameIn("SCIPDb 复合胁迫数据库")],
    ["病害抗性基因", "Disease resistance genes", nameIn("PRGdb 5.0 植物抗病基因库")],
    ["胁迫表达与 RNA 调控", "Stress expression and RNA regulation", row => row.category === "植物胁迫数据库" || nameIn("TENOR in RAP-DB", "RED 2.0", "RiceRNA")(row)],
  ],
  modifications: [
    ["蛋白质 N-糖基化", "Protein N-glycosylation", row => row.category === "N-糖基化"],
    ["蛋白质 O-糖基化", "Protein O-glycosylation", row => row.category === "O-糖基化"],
    ["赖氨酸酰化", "Lysine acylation", row => row.category === "赖氨酸酰化"],
    ["泛素化", "Ubiquitination", row => hasMethod(row, "泛素化")],
    ["磷酸化及联合修饰", "Phosphorylation and joint PTM profiling", row => hasMethod(row, "磷酸化")],
    ["综合蛋白修饰数据库", "Protein modification databases", nameIn("Plant PTM Viewer", "qPTMplants 植物定量修饰数据库")],
    ["蛋白修饰预测工具", "Protein PTM prediction tools", nameIn("PlantPTM 植物修饰位点预测")],
    ["DNA 甲基化", "DNA methylation", row => row.category === "DNA 甲基化"],
    ["组蛋白修饰", "Histone modifications", row => row.category === "组蛋白修饰" || hasMethod(row, "组蛋白修饰")],
    ["RNA 修饰", "RNA modifications", row => row.category === "RNA 修饰" || hasMethod(row, "m6A")],
    ["蛋白质翻译后修饰", "Protein post-translational modifications", row => row.category === "蛋白质翻译后修饰"],
  ],
};
