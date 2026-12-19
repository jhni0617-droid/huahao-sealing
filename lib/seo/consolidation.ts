/**
 * 多语言 URL 收敛策略（2026-12-02）
 *
 * 背景：GSC 显示全站 1,533 个 URL 里 515 个「已抓取-尚未编入索引」，
 * 909 个未编入、只有 675 个被收录。其中 **博客 1,001 个页面（143 篇 × 7 语言）
 * 占了 66%**，且大量是零搜索意图的公司新闻/行业综述，被复制了 7 份。
 * Google 判定整站价值不足后，只抽样收录 675 个，其余打上「已抓取-尚未编入索引」。
 *
 * 策略：只收敛博客，不收敛真实内容页。
 *   - en / zh：博客 143 篇 → 29 篇（25 篇高意图 + 4 篇首页置顶新闻）
 *   - vi / th / ru / ja / ko：不保留博客，博客地址 301 到对应的英文文章
 *   - 产品、应用、材料、市场、对比、资源、工厂、案例等真实内容页 **全部保留**
 *
 * 2026-12-11 修正：GSC 近 3 个月报告显示，被 301 掉的博客里有 238 个 URL
 * 拿过曝光（754 次曝光 / 17 次点击），占整份报告曝光量的 56%。收敛误伤了
 * 有真实搜索需求的页面，曝光随之断崖。于是加入 lib/seo/blog-restore.ts：
 *   - en / zh（人工撰写原文）：恢复全部 108 篇有曝光的 slug
 *   - vi / th / ru / ja / ko（机器翻译稿）：只恢复 GSC 实测有曝光的 slug，
 *     避免把「已抓取-尚未编入索引」的稀释问题重新引回来
 *
 * 为什么不连小语种的栏目子页一起砍：
 * 产品页/应用页互相之间有大量交叉内链，砍掉会产生成百上千条
 * 「内链指向 301」，抓取预算全耗在跳转上，反而更差。
 * 1,001 个博客页已经是 66% 的稀释源，先砍这一刀，收益最大、风险最小。
 *
 * 单一事实来源：middleware 跳转、sitemap、hreflang、导航、博客列表都读这里。
 */

import { RESTORE_BY_LOCALE, RESTORE_SLUGS } from "./blog-restore"
import { isPathIndexable } from "./translation-index"

/**
 * 不保留全部博客的机器翻译语种。
 * 2026-12-17：vi / th 两个语种整体下线（proxy.ts 返回 410），只剩 ru / ja / ko。
 */
export const CONSOLIDATED_LOCALES = ["ru", "ja", "ko"] as const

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

/**
 * 该 slug 是否在原文语种（en / zh）保留。
 * = 手工白名单 ∪ GSC 实测有曝光的恢复清单。
 */
export function isBlogSlugKept(slug: string): boolean {
  return BLOG_KEEP_SLUGS.has(slug) || RESTORE_SLUGS.has(slug)
}

/** 该 slug 在指定语种是否保留（小语种只放行实测有曝光的那些） */
export function isBlogSlugKeptForLocale(locale: string, slug: string): boolean {
  if (isConsolidatedLocale(locale)) {
    const allow = RESTORE_BY_LOCALE[locale]
    return Boolean(allow && allow.has(slug))
  }
  return isBlogSlugKept(slug)
}

function blogSlugOf(rest: string): string | null {
  if (!rest.startsWith("/blog/")) return null
  return rest.slice("/blog/".length).split("/")[0] || null
}

/** 该语种是否还有恢复的博客（有则保留该语种的博客列表页，避免内链指向 301） */
export function hasRestoreForLocale(locale: string): boolean {
  const allow = RESTORE_BY_LOCALE[locale]
  return Boolean(allow && allow.size > 0)
}

/**
 * 某语种下的某个路径是否保留。
 * 除博客外全部保留；博客 en/zh 看白名单∪恢复清单，小语种只放行实测有曝光的。
 */
export function isPathKept(locale: string, restPath: string): boolean {
  const rest = restPath === "/" ? "" : restPath.replace(/\/$/, "")

  if (rest === "/blog" || rest.startsWith("/blog/")) {
    const slug = blogSlugOf(rest)
    if (!slug) return !isConsolidatedLocale(locale) || hasRestoreForLocale(locale)
    return isBlogSlugKeptForLocale(locale, slug)
  }

  return true
}

/** 该路径下仍有内容的语种列表（用于生成 hreflang） */
export function keptLocalesForPath(restPath: string): string[] {
  const rest = restPath === "/" ? "" : restPath.replace(/\/$/, "")
  // 机器翻译语种里零曝光（被 noindex）的路径不再进入 hreflang，
  // 否则 hreflang 会指向不打算收录的页面。
  return [...FULL_LOCALES, ...CONSOLIDATED_LOCALES].filter(
    (l) => isPathKept(l, rest) && isPathIndexable(l, rest || "/")
  )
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
