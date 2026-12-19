import { products } from "@/lib/products"
import { productCategoryLandings } from "@/lib/product-category-data"
import { blogPosts } from "@/lib/blog-data"
import { industryLandings } from "@/lib/industry-landing-data"
import { comparisons } from "@/lib/compare-data"
import { materialLandings } from "@/lib/materials-data"
import { marketLandings } from "@/lib/markets-data"
import { resourceLandings } from "@/lib/resources-data"
import { routing } from "@/i18n/routing"
import { isPathKept } from "@/lib/seo/consolidation"
import { isPathIndexable } from "@/lib/seo/translation-index"

const baseUrl = "https://hhseal.cn"

// 内容页面更新不频繁，使用稳定的最后修改日期（而非每次构建都变的 new Date()）
// 2026-12-17：博客恢复 + 下线 vi/th + 零曝光翻译页 noindex，统一刷新 lastmod 让 Google 重抓
const CONTENT_LAST_MODIFIED = "2026-12-17"

// 站点正式上线日：早于这一天的 lastmod 会让 Google 认为内容是陈年旧货。
// 有 4 篇文章的 date 被标成 2018/2020/2021/2023，实际都是 2026 年写的，统一钳到上线日。
const SITE_LAUNCH = "2026-05-01"

function clampLastModified(date: string): string {
  return date < SITE_LAUNCH ? SITE_LAUNCH : date
}

const staticRoutes = [
  { path: "", priority: "1.0" },
  { path: "/products", priority: "0.9" },
  { path: "/custom", priority: "0.8" },
  { path: "/materials", priority: "0.8" },
  { path: "/markets", priority: "0.8" },
  { path: "/resources", priority: "0.8" },
  { path: "/applications", priority: "0.8" },
  { path: "/cases", priority: "0.7" },
  { path: "/factory", priority: "0.7" },
  { path: "/blog", priority: "0.8" },
  { path: "/faq", priority: "0.7" },
  { path: "/about", priority: "0.7" },
  { path: "/contact", priority: "0.8" },
  { path: "/technical-params", priority: "0.7" },
  { path: "/compare", priority: "0.7" },
  { path: "/privacy", priority: "0.3" },
]

export default async function sitemap() {
  const locales = routing.locales

  // localePrefix: "always" —— 所有语言（含默认语言 en）都带前缀，规范 URL 如 https://hhseal.cn/en/products
  const routes = staticRoutes.flatMap((r) => {
    const entries = locales.map((locale) => ({
      url: `${baseUrl}/${locale}${r.path}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: r.priority,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en${r.path}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}${r.path}`]),
          ]
        ),
      },
    }))
    return entries
  })

  const productRoutes = products.flatMap((p) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/products/${p.slug}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: "0.6" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/products/${p.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/products/${p.slug}`]),
          ]
        ),
      },
    }))
  )

  const categoryRoutes = productCategoryLandings.flatMap((c) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/products/${c.slug}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: "0.8" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/products/${c.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/products/${c.slug}`]),
          ]
        ),
      },
    }))
  )

  const blogRoutes = blogPosts.flatMap((p) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/blog/${p.slug}`,
      lastModified: clampLastModified(p.date),
      changeFrequency: "monthly" as const,
      priority: "0.7" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/blog/${p.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/blog/${p.slug}`]),
          ]
        ),
      },
    }))
  )

  const industryRoutes = industryLandings.flatMap((item) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/applications/${item.slug}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: "0.7" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/applications/${item.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/applications/${item.slug}`]),
          ]
        ),
      },
    }))
  )

  const comparisonRoutes = comparisons.flatMap((item) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/compare/${item.slug}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: "0.6" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/compare/${item.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/compare/${item.slug}`]),
          ]
        ),
      },
    }))
  )

  const materialRoutes = materialLandings.flatMap((item) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/materials/${item.slug}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: "0.7" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/materials/${item.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/materials/${item.slug}`]),
          ]
        ),
      },
    }))
  )

  const marketRoutes = marketLandings.flatMap((item) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/markets/${item.slug}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: "0.7" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/markets/${item.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/markets/${item.slug}`]),
          ]
        ),
      },
    }))
  )

  const resourceRoutes = resourceLandings.flatMap((item) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}/resources/${item.slug}`,
      lastModified: CONTENT_LAST_MODIFIED,
      changeFrequency: "monthly" as const,
      priority: "0.7" as const,
      alternates: {
        languages: Object.fromEntries(
          [
            ["x-default", `${baseUrl}/en/resources/${item.slug}`],
            ...locales.map((l) => [l, `${baseUrl}/${l}/resources/${item.slug}`]),
          ]
        ),
      },
    }))
  )

  const all = [
    ...routes,
    ...productRoutes,
    ...categoryRoutes,
    ...blogRoutes,
    ...industryRoutes,
    ...comparisonRoutes,
    ...materialRoutes,
    ...marketRoutes,
    ...resourceRoutes,
  ]

  return consolidate(all)
}

/**
 * 按 lib/seo/consolidation.ts 的收敛策略裁剪 sitemap：
 * 1. 该语种下不保留的 URL 直接去掉（它们会被 301 到别的地址）
 * 2. 同一路径的 hreflang 只保留仍然存在的语种，避免指向已收敛的 URL
 */
function consolidate<T extends { url: string; alternates?: { languages: Record<string, string> } }>(
  entries: T[]
): T[] {
  const groups = new Map<string, T[]>()

  for (const entry of entries) {
    const match = entry.url.match(/^https:\/\/hhseal\.cn\/([a-z]{2})(\/.*)?$/)
    if (!match) {
      groups.set(entry.url, [entry])
      continue
    }
    const [, locale, rest = ""] = match
    if (!isPathKept(locale, rest)) continue
    // noindex 的零曝光机器翻译页不进 sitemap（矛盾信号）
    if (!isPathIndexable(locale, rest || "/")) continue
    const key = rest || "/"
    const list = groups.get(key) ?? []
    list.push(entry)
    groups.set(key, list)
  }

  const out: T[] = []
  for (const [key, list] of groups) {
    if (!key.startsWith("/")) {
      out.push(...list)
      continue
    }
    const rest = key === "/" ? "" : key
    const languages: Record<string, string> = {
      "x-default": `${baseUrl}/${routing.defaultLocale}${rest}`,
    }
    for (const entry of list) {
      const locale = entry.url.slice(`${baseUrl}/`.length).split("/")[0]
      languages[locale] = entry.url
    }
    for (const entry of list) {
      out.push({ ...entry, alternates: { languages } })
    }
  }

  return out
}
