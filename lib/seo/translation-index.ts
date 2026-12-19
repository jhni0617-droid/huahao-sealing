/**
 * 机器翻译语种（ru / ja / ko）的收录白名单（2026-12-17）。
 *
 * 背景：GSC 显示 759 个「已抓取 - 尚未编入索引」的 URL，其中大量是 ru/ja/ko
 * 机器翻译页，整站被判定价值不足。策略：只保留 GSC 近 3 个月
 * （2026-10-13 ~ 2026-12-15）按网页维度至少拿到过 1 次展示的路径，
 * 其余零曝光的机器翻译页统一 noindex + 移出 sitemap。
 *
 * 数据来源：GSC 效果报告「网页」维度全量 338 行，勿手工增删。
 * 注意：vi / th 两个语种已整体下线（proxy.ts 对 /vi、/th 返回 410），不在此表内。
 */

export const MACHINE_LOCALES = ["ru", "ja", "ko"] as const

/** 各机器翻译语种下「有 GSC 实测曝光」的路径（不含语种前缀，"/" 表示首页） */
const INDEXABLE_PATHS: Readonly<Record<string, ReadonlySet<string>>> = {
  ru: new Set([
    "/applications/power-generation", "/blog/babbitt-impregnated-graphite-low-friction", "/blog/carbon-graphite-chemical-compatibility",
    "/blog/carbon-graphite-hardness-testing", "/blog/carbon-graphite-in-food-machinery", "/blog/carbon-graphite-seal-ring-basics",
    "/blog/carbon-graphite-seal-selection-mistakes", "/blog/carbon-graphite-thermal-conductivity", "/blog/carbon-graphite-vs-silicon-carbide",
    "/blog/carbon-graphite-vs-silicon-carbide-vs-tungsten", "/blog/caustic-soda-concentration-carbon-graphite-cracking", "/blog/centrifugal-pump-seal-failure-analysis",
    "/blog/cte-matching-graphite-seal-mating-selection", "/blog/fertilizer-ammonia-pump-graphite-seal", "/blog/food-grade-carbon-graphite-seals",
    "/blog/graphite-bearing-load-pv-calculation", "/blog/graphite-bushing-fit-tolerance", "/blog/graphite-bushing-installation-tools",
    "/blog/graphite-bushing-life-data-analysis", "/blog/graphite-hardness-wear-resistance", "/blog/graphite-oxidation-temperature-limit",
    "/blog/graphite-ring-flatness-detection", "/blog/graphite-seal-failure-case-study", "/blog/graphite-seal-friction-coefficient",
    "/blog/graphite-seal-pv-value-calculation", "/blog/graphite-seal-ring-installation-guide", "/blog/graphite-seal-storage-maintenance",
    "/blog/graphite-seal-surface-roughness", "/blog/graphite-seal-surface-treatment", "/blog/graphite-seal-tolerance-standards",
    "/blog/graphite-vs-carbon", "/blog/high-pv-value-material-selection", "/blog/how-graphite-seal-works",
    "/blog/impregnated-graphite-corrosion-resistance", "/blog/liquid-oxygen-graphite-seal-oil-free-cleanliness", "/blog/marine-propeller-shaft-graphite-bearing",
    "/blog/marine-stern-shaft-graphite-seal", "/blog/mechanical-seal-face-pressure-calculation", "/blog/mechanical-seal-flush-plan-selection",
    "/blog/mechanical-seal-leakage-standards", "/blog/nuclear-power-graphite-seal", "/blog/pulp-paper-caustic-seal",
    "/blog/seal-ring-flatness-interferometry", "/blog/seal-ring-tolerance-fit-dimensions", "/blog/select-graphite-grade-seal",
    "/blog/submersible-pump-graphite-bushing", "/blog/what-is-carbon-graphite", "/blog/why-carbon-graphite-rings-crack",
    "/download", "/materials/carbon-graphite", "/privacy",
    "/products/2100-series", "/resources/chemical-resistance-chart",
  ]),
  ja: new Set([
    "/applications/chemical-pump-bearings", "/blog", "/blog/12000rpm-highspeed-graphite-ring-machining",
    "/blog/antimony-impregnated-graphite-m106d", "/blog/carbon-graphite-chemical-compatibility", "/blog/carbon-graphite-grades-guide",
    "/blog/carbon-graphite-in-food-machinery", "/blog/carbon-graphite-seal-ring-basics", "/blog/carbon-graphite-seal-ring-failure-modes",
    "/blog/carbon-graphite-seal-ring-life-prediction", "/blog/carbon-graphite-thermal-conductivity", "/blog/centrifugal-pump-seal-failure-analysis",
    "/blog/copper-impregnated-graphite", "/blog/electroplating-tank-pump-graphite-seal-solution", "/blog/fertilizer-ammonia-pump-graphite-seal",
    "/blog/graphite-bushing-self-lubrication", "/blog/graphite-bushing-wear-mechanism", "/blog/graphite-hardness-wear-resistance",
    "/blog/graphite-oxidation-temperature-limit", "/blog/graphite-thermal-expansion", "/blog/graphite-vs-carbon",
    "/blog/graphite-vs-ptfe-seal-comparison", "/blog/high-pv-value-material-selection", "/blog/highspeed-3600rpm-centrifugal-pump-seal-life",
    "/blog/how-graphite-seal-works", "/blog/impregnated-graphite-corrosion-resistance", "/blog/mechanical-seal-face-pressure-calculation",
    "/blog/mechanical-seal-failure-causes", "/blog/mechanical-seal-leakage-standards", "/blog/mechanical-seal-spring-pressure",
    "/blog/nuclear-power-graphite-seal", "/blog/phenolic-epoxy-furan-impregnation-comparison", "/blog/resin-vs-metal-impregnation",
    "/blog/seal-face-lapping-polishing", "/blog/seal-ring-tolerance-fit-dimensions", "/blog/semiconductor-crystal-furnace-graphite",
    "/blog/what-is-carbon-graphite", "/cases", "/download",
    "/materials/resin-impregnated-graphite",
  ]),
  ko: new Set([
    "/applications/pulp-paper", "/blog", "/blog/antimony-impregnated-graphite-m106d",
    "/blog/balanced-vs-unbalanced-mechanical-seal", "/blog/carbon-graphite-grades-guide", "/blog/carbon-graphite-hardness-testing",
    "/blog/carbon-graphite-impact-resistance", "/blog/carbon-graphite-in-auto-water-pumps", "/blog/carbon-graphite-seal-market-trends",
    "/blog/carbon-graphite-seal-ring-basics", "/blog/carbon-graphite-thermal-conductivity", "/blog/carbon-graphite-vs-silicon-carbide",
    "/blog/carbon-graphite-vs-silicon-carbide-vs-tungsten", "/blog/centrifugal-compressor-labyrinth-seal-carbon-graphite", "/blog/copper-impregnated-graphite",
    "/blog/cte-matching-graphite-seal-mating-selection", "/blog/food-grade-carbon-graphite-seals", "/blog/graphite-bushing-clearance-design",
    "/blog/graphite-bushing-installation-tools", "/blog/graphite-bushing-life-data-analysis", "/blog/graphite-bushing-wear-mechanism",
    "/blog/graphite-ring-flatness-detection", "/blog/graphite-seal-cost-optimization", "/blog/graphite-seal-failure-case-study",
    "/blog/graphite-seal-friction-coefficient", "/blog/graphite-seal-pv-value-calculation", "/blog/graphite-seal-quality-inspection",
    "/blog/graphite-seal-tolerance-standards", "/blog/graphite-thermal-expansion", "/blog/graphite-vs-carbon",
    "/blog/how-graphite-seal-works", "/blog/liquid-oxygen-graphite-seal-oil-free-cleanliness", "/blog/magnetic-pump-dry-start-seal-overheating",
    "/blog/marine-propeller-shaft-graphite-bearing", "/blog/mechanical-seal-face-pressure-calculation", "/blog/mechanical-seal-failure-causes",
    "/blog/mechanical-seal-leakage-standards", "/blog/mechanical-seal-leakage-troubleshooting", "/blog/mechanical-seal-spring-pressure",
    "/blog/phenolic-epoxy-furan-impregnation-comparison", "/blog/pulp-paper-caustic-seal", "/blog/reactor-seal-selection-guide",
    "/blog/resin-impregnated-graphite-storage-shelf-life", "/blog/resin-vs-metal-impregnation", "/blog/seal-face-wear-measurement",
    "/blog/seal-ring-flatness-interferometry", "/blog/seal-ring-tolerance-fit-dimensions", "/blog/semiconductor-crystal-furnace-graphite",
    "/blog/vacuum-equipment-graphite-seal", "/blog/vacuum-pressure-impregnation-process", "/blog/what-is-carbon-graphite",
    "/blog/why-carbon-graphite-rings-crack", "/compare/antimony-vs-resin-impregnated-graphite", "/download",
    "/factory", "/faq", "/markets",
    "/markets/india", "/materials/copper-graphite", "/products/carbon-graphite-bushings",
    "/products/seal-rings", "/products/three-piece-carbon-seal-rings",
  ]),
}

export function isMachineLocale(locale: string): boolean {
  return (MACHINE_LOCALES as readonly string[]).includes(locale)
}

function normalizePath(path: string): string {
  if (!path || path === "/") return "/"
  const withSlash = path.startsWith("/") ? path : `/${path}`
  return withSlash.replace(/\/$/, "") || "/"
}

/** 该语种的该路径是否允许被 Google 收录（en / zh 恒为 true） */
export function isPathIndexable(locale: string, path: string): boolean {
  if (!isMachineLocale(locale)) return true
  return INDEXABLE_PATHS[locale]?.has(normalizePath(path)) ?? false
}
