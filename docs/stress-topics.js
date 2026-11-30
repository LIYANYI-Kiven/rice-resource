"use strict";

const stressCrops = [
  ["rice", "水稻", "Rice", /\b(?:rice|oryza(?: sativa)?)\b/i],
  ["maize", "玉米", "Maize", /\b(?:maize|zea mays|corn)\b/i],
  ["wheat", "小麦", "Wheat", /\b(?:wheat|triticum\w*)\b/i],
  ["sorghum", "高粱", "Sorghum", /\bsorghum\b/i],
  ["barley", "大麦", "Barley", /\b(?:barley|hordeum vulgare)\b/i],
  ["millet", "谷子", "Foxtail millet", /\b(?:foxtail millet|setaria italica)\b/i],
  ["soybean", "大豆", "Soybean", /\b(?:soybeans?|glycine max)\b/i],
  ["potato", "马铃薯", "Potato", /\b(?:solanum tuberosum|(?<!sweet[ -])potatoes|(?<!sweet[ -])potato)\b/i],
  ["cassava", "木薯", "Cassava", /\b(?:cassava|manihot esculenta)\b/i],
  ["sweetpotato", "甘薯", "Sweet potato", /\b(?:sweet[ -]?potato(?:es)?|ipomoea batatas)\b/i],
  ["arabidopsis", "拟南芥", "Arabidopsis", /\barabidopsis\b/i],
  ["canola", "油菜", "Rapeseed", /\b(?:rapeseed|canola|brassica napus)\b/i],
  ["cotton", "棉花", "Cotton", /\b(?:cotton|gossypium)\b/i],
  ["tomato", "番茄", "Tomato", /\b(?:tomato(?:es)?|solanum lycopersicum)\b/i],
];
const stressTopics = [
  ["flood", "淹水、渍水与低氧", "Flooding, waterlogging and low oxygen", /\b(?:flood\w*|submerg\w*|waterlog\w*|hypoxi\w*|anoxi\w*|anaerobi\w*|low[ -]oxygen|reoxygenation)\b|耐淹|淹没|渍水|低氧|无氧|复氧|退水/i],
  ["drought", "干旱与缺水", "Drought and water deficit", /\b(?:drought\w*|water[ -]deficit|dehydrat\w*|water[ -]deprivation)\b|干旱|缺水/i],
  ["heat", "高温", "Heat", /\b(?:heat|thermotoleran\w*|high[ -]temperature)\b|高温|热激|热胁迫/i],
  ["cold", "低温", "Cold", /\b(?:cold|chilling|freezing|low[ -]temperature)\b|低温|冷胁迫/i],
  ["salt", "盐胁迫", "Salinity", /\b(?:salini\w*|salt|NaCl|saline)\b|盐胁迫|低盐|耐盐/i],
  ["nutrient", "营养胁迫", "Nutrient stress", /\b(?:nutrient|nitrogen|phosphate|phosphorus|iron)[ -](?:deficien\w*|starvation|limitation|deprivation)\b|\blow[ -](?:nitrogen|phosphate|phosphorus)\b|缺氮|缺磷|营养胁迫/i],
  ["disease", "宿主病害抗性", "Host disease resistance", /\b(?:disease resistance|host resistance|disease severity)\b|宿主抗性|病害抗性/i],
  ["pests", "虫害抗性", "Insect resistance", /\b(?:insect resistance|insect herbivory|feeding damage)\b|虫害抗性/i],
  ["combined", "明确提到复合胁迫", "Explicitly mentioned combined stress", /\b(?:combined|compound|multifactorial)[ -](?:\w+[ -]){0,4}(?:stress|stresses)\b|复合胁迫|联合处理/i],
  ["other", "氧化与金属胁迫", "Oxidative and metal stress", /\b(?:oxidative stress|heavy metal|cadmium|arsenic stress)\b|氧化胁迫|重金属/i],
];
