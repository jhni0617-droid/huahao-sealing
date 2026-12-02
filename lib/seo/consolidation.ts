/**
 * 多语言 URL 收敛策略（2026-12-02）
 *
 * 背景：GSC 显示全站 1,533 个 URL 里 515 个「已抓取-尚未编入索引」，
 * 909 个未编入、只有 675 个被收录。其中 **博客 1,001 个页面（143 篇 × 7 语言）
 * 占了 66%**，且大量是零搜索意图的公司新闻/行业综述，被复制了 7 份。
 * Google 判定整站价值不足后，只抽样收录 675 个，其余打上「已抓取-尚未编入索引」。
 *
 * 策略：只收敛博客，不收敛真实内容页。
 *   - en / zh：博客从 143 篇 → 29 篇（25 篇高意图 + 4 篇首页置顶新闻）
 *   - vi / th / ru / ja / ko：不保留博客，博客地址 301 到对应的英文文章
 *   - 产品、应用、材料、市场、对比、资源、工厂、案例等真实内容页 **全部保留**
 *
 * 为什么不连小语种的栏目子页一起砍：
 * 产品页/应用页互相之间有大量交叉内链，砍掉会产生成百上千条
 * 「内链指向 301」，抓取预算全耗在跳转上，反而更差。
 * 1,001 个博客页已经是 66% 的稀释源，先砍这一刀，收益最大、风险最小。
 *
 * 单一事实来源：middleware 跳转、sitemap、hreflang、导航、博客列表都读这里。
 */

/** 不保留博客的语种 */
export const CONSOLIDATED_LOCALES = ["vi", "th", "ru", "ja", "ko"] as const

/** 保留博客的语种 */
export const FULL_LOCALES = ["en", "zh"] as const

/**
 * 保留的博客 slug（en / zh 共用同一份）。
 * 选题标准：有明确搜索意图（选型 / 公差 / 对比 / 泄漏 / 材质 / 热学 / 加工），
 * 剔除行业综述（market-trends、industry-trends、future-trends 等）。
 */
export const BLOG_KEEP_SLUGS: ReadonlySet<string> = new Set([
  "1527-series-seal-ring-fit-tolerance",
  "cnc-graphite-machining-tools",
  "copper-impregnated-graphite",
  "graphite-bushing-fit-tolerance",
  "graphite-bushing-installation-tools",
  "graphite-ring-machining-allowance",
  "graphite-seal-pv-value-calculation",
  "graphite-seal-tolerance-standards",
  "graphite-thermal-expansion",
  "graphite-vs-ptfe-seal-comparison",
  "high-pv-value-material-selection",
  "impregnated-graphite-corrosion-resistance",
  "impregnated-graphite-types",
  "mechanical-seal-failure-causes",
  "mechanical-seal-flush-plan-selection",
  "mechanical-seal-flush-plans",
  "mechanical-seal-leakage-standards",
  "mechanical-seal-leakage-troubleshooting",
  "phenolic-epoxy-furan-impregnation-comparison",
  "ptfe-impregnated-food-pharma-seals",
  "reactor-seal-selection-guide",
  "resin-vs-metal-impregnation",
  "seal-face-wear-measurement",
  "seal-ring-tolerance-fit-dimensions",
  "thermal-oil-320c-antimony-impregnated-seal-selection",
  // 首页「公司新闻」板块置顶的 4 篇（lib/blog-pinned.ts）：会被首页直接链出，
  // 收敛掉就成了首页指向 301，所以保留。
  "huahao-relocated-to-luan-2018",
  "cnc-machining-upgrade-2020",
  "self-built-factory-2021",
  "impregnated-graphite-performance-upgrade-2023",
])

export function isConsolidatedLocale(locale: string): boolean {
  return (CONSOLIDATED_LOCALES as readonly string[]).includes(locale)
}

/** 从 "/vi/products/xxx" 取出不含语种前缀的部分，返回 "/products/xxx" 或 "" */
export function stripLocale(pathname: string, locale: string): string {
  const rest = pathname.slice(`/${locale}`.length)
  return rest === "/" ? "" : rest.replace(/\/$/, "")
}

export function isBlogSlugKept(slug: string): boolean {
  return BLOG_KEEP_SLUGS.has(slug)
}

function blogSlugOf(rest: string): string | null {
  if (!rest.startsWith("/blog/")) return null
  return rest.slice("/blog/".length).split("/")[0] || null
}

/**
 * 某语种下的某个路径是否保留。
 * 除博客外全部保留；博客只在小语种里收敛，en/zh 收敛到白名单。
 */
export function isPathKept(locale: string, restPath: string): boolean {
  const rest = restPath === "/" ? "" : restPath.replace(/\/$/, "")

  if (rest === "/blog" || rest.startsWith("/blog/")) {
    if (isConsolidatedLocale(locale)) return false
    const slug = blogSlugOf(rest)
    return slug ? isBlogSlugKept(slug) : true
  }

  return true
}

/** 该路径下仍有内容的语种列表（用于生成 hreflang） */
export function keptLocalesForPath(restPath: string): string[] {
  const rest = restPath === "/" ? "" : restPath.replace(/\/$/, "")
  return [...FULL_LOCALES, ...CONSOLIDATED_LOCALES].filter((l) => isPathKept(l, rest))
}

/**
 * 被收敛的博客地址映射到哪里：
 * 那篇文章本身还保留在英文站，就跳同名英文文章（主题相关度最高）；
 * 否则跳到英文博客列表。
 */
export function resolveBlogTarget(restPath: string): string {
  const rest = restPath === "/" ? "" : restPath.replace(/\/$/, "")
  const slug = blogSlugOf(rest)
  if (slug && isBlogSlugKept(slug)) return `/en/blog/${slug}`
  return "/en/blog"
}
