/**
 * 站内互链补强（2026-12-25）
 *
 * 背景：GSC 显示产品型号页、对比页、资源页几乎是「链接孤岛」——
 * 产品详情页只有面包屑和 CTA，没有任何指向同类型号/应用/材料/文章的出口；
 * 对比页与资源页只有首页链接。结果是权重集中在少数页面，
 * 大量已抓取页面长期停在「已抓取-尚未编入索引」。
 *
 * 这里按内容关键词相关度生成互链，全部从当前已保留、可收录的页面里挑选，
 * 不制造指向 301 / noindex 页面的无效内链。
 */

import { blogPosts } from "../blog-data"
import { getLocalized } from "../locale-data"
import { industryLandings } from "../industry-landing-data"
import { materialLandings } from "../materials-data"
import { productsByLocale } from "../translations-products"
import { isBlogSlugKeptForLocale } from "./consolidation"
import { isPathIndexable } from "./translation-index"
import { getRelatedProductsForPost, modelCores } from "../product-linking"

export interface LinkItem {
  href: string
  label: string
  sub?: string
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

interface ArticleIndexEntry {
  slug: string
  title: string
  titleLower: string
  bodyLower: string
}

const articleIndexCache = new Map<string, ArticleIndexEntry[]>()

/** 当前语种里「真正保留」的文章全文索引（按语种缓存，构建期只建一次） */
function getArticleIndex(locale: string): ArticleIndexEntry[] {
  const cached = articleIndexCache.get(locale)
  if (cached) return cached
  const index = blogPosts
    .filter((p) => isBlogSlugKeptForLocale(locale, p.slug))
    .map((p) => {
      const title = getLocalized(p.title, locale) ?? ""
      const excerpt = getLocalized(p.excerpt, locale) ?? ""
      const content = getLocalized(p.content, locale) ?? ""
      return {
        slug: p.slug,
        title,
        titleLower: title.toLowerCase(),
        bodyLower: `${excerpt}\n${content}`.toLowerCase(),
      }
    })
  articleIndexCache.set(locale, index)
  return index
}

/** 兜底支柱文章：关键词没命中足够篇数时补位，保证每页至少有 3 条文章内链 */
const PILLAR_SLUGS = [
  "graphite-vs-ptfe-seal-comparison",
  "impregnated-graphite-types",
  "graphite-seal-tolerance-standards",
  "high-pv-value-material-selection",
  "mechanical-seal-failure-causes",
  "graphite-seal-pv-value-calculation",
  "graphite-vs-carbon",
  "what-is-carbon-graphite",
]

/** 按关键词（型号、材料、主题词）给保留文章打分，取最相关的若干篇 */
export function findRelatedArticles(
  terms: string[],
  locale: string,
  opts: { limit?: number; exclude?: string } = {}
): LinkItem[] {
  const { limit = 3, exclude } = opts
  const clean = terms.map((t) => t.toLowerCase().trim()).filter((t) => t.length >= 2)
  const index = getArticleIndex(locale)

  const scored = clean.length === 0
    ? []
    : index
        .filter((e) => e.slug !== exclude)
        .map((e) => {
          let score = 0
          for (const term of clean) {
            const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}([^a-z0-9]|$)`, "g")
            const titleHits = (e.titleLower.match(re) ?? []).length
            const bodyHits = (e.bodyLower.match(re) ?? []).length
            score += titleHits * 6 + Math.min(bodyHits, 4) * 2
          }
          return { e, score }
        })
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score)

  const picked: LinkItem[] = scored.slice(0, limit).map(({ e }) => ({ href: `/blog/${e.slug}`, label: e.title }))

  // 不足 limit 时用支柱文章补齐
  if (picked.length < limit) {
    const taken = new Set([exclude, ...picked.map((p) => p.href.slice("/blog/".length))])
    for (const slug of PILLAR_SLUGS) {
      if (picked.length >= limit) break
      if (taken.has(slug)) continue
      const entry = index.find((e) => e.slug === slug)
      if (!entry) continue // 小语种未保留该篇
      picked.push({ href: `/blog/${slug}`, label: entry.title })
      taken.add(slug)
    }
  }

  return picked
}

/** 从 slug 拆出主题词（对比页 / 资源页没有产品型号可用） */
function slugTerms(slug: string): string[] {
  const stop = new Set(["vs", "and", "the", "for", "with", "guide", "chart", "comparison", "carbon", "graphite", "sealing"])
  return slug
    .split("-")
    .map((t) => t.toLowerCase())
    .filter((t) => t.length > 2 && !stop.has(t))
}

/** 产品详情页的互链：同类型号、相关应用、相关材料、相关文章 */
export function getProductRelatedLinks(
  product: { slug: string; name: string; model: string; category: string; materials: string[]; applications: string[] },
  locale: string
): { models: LinkItem[]; applications: LinkItem[]; materials: LinkItem[]; articles: LinkItem[] } {
  const pool = productsByLocale[locale] ?? productsByLocale.en
  const models = pool
    .filter((p) => p.slug !== product.slug && p.category === product.category)
    .filter((p) => isPathIndexable(locale, `/products/${p.slug}`))
    .slice(0, 6)
    .map((p) => ({ href: `/products/${p.slug}`, label: `${p.model} · ${p.name}` }))

  const applications = industryLandings
    .filter((l) => l.relatedProducts.includes(product.slug) && isPathIndexable(locale, `/applications/${l.slug}`))
    .slice(0, 4)
    .map((l) => ({ href: `/applications/${l.slug}`, label: getLocalized(l.title, locale) }))

  const materials = materialLandings
    .filter((m) => m.relatedProducts.includes(product.slug) && isPathIndexable(locale, `/materials/${m.slug}`))
    .slice(0, 4)
    .map((m) => ({ href: `/materials/${m.slug}`, label: getLocalized(m.title, locale) }))

  // 先用型号词匹配；匹配不到时退到材料词（避免部分新型号没有任何文章提到）
  let articles = findRelatedArticles(modelCores(product.model), locale, { limit: 3 })
  if (articles.length === 0) {
    articles = findRelatedArticles(product.materials.slice(0, 2), locale, { limit: 3 })
  }

  return { models, applications, materials, articles }
}

/** 对比页的互链：相关产品、相关材料、相关文章 */
export function getCompareRelatedLinks(
  comparison: {
    slug: string
    title: Record<string, string | undefined>
    description: Record<string, string | undefined>
    conclusion: Record<string, string | undefined>
  },
  locale: string
): { products: LinkItem[]; materials: LinkItem[]; articles: LinkItem[] } {
  const terms = slugTerms(comparison.slug)
  const articles = findRelatedArticles(terms, locale, { limit: 3 })

  const materials = materialLandings
    .filter((m) => terms.some((t) => m.slug.includes(t)) && isPathIndexable(locale, `/materials/${m.slug}`))
    .slice(0, 3)
    .map((m) => ({ href: `/materials/${m.slug}`, label: getLocalized(m.title, locale) }))

  const products = getRelatedProductsForPost(
    {
      title: comparison.title,
      excerpt: comparison.description,
      content: comparison.conclusion,
      tag: "selection",
    },
    locale,
    3
  ).map((p) => ({ href: `/products/${p.slug}`, label: `${p.model} · ${p.name}` }))

  return { products, materials, articles }
}

/** 资源页的互链：相关产品、相关材料、相关文章 */
export function getResourceRelatedLinks(
  resource: {
    slug: string
    title: Record<string, string | undefined>
    description: Record<string, string | undefined>
  },
  locale: string
): { products: LinkItem[]; materials: LinkItem[]; articles: LinkItem[] } {
  const terms = slugTerms(resource.slug)
  const articles = findRelatedArticles(terms, locale, { limit: 3 })

  const materials = materialLandings
    .filter((m) => terms.some((t) => m.slug.includes(t)) && isPathIndexable(locale, `/materials/${m.slug}`))
    .slice(0, 3)
    .map((m) => ({ href: `/materials/${m.slug}`, label: getLocalized(m.title, locale) }))

  const products = getRelatedProductsForPost(
    {
      title: resource.title,
      excerpt: resource.description,
      content: resource.description,
      tag: "material",
    },
    locale,
    3
  ).map((p) => ({ href: `/products/${p.slug}`, label: `${p.model} · ${p.name}` }))

  return { products, materials, articles }
}
