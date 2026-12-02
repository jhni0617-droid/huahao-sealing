import { productsByLocale } from "@/lib/translations-products"
import { productCategoryLandings } from "@/lib/product-category-data"
import { siteConfig, enSiteConfig } from "@/lib/constants"
import { blogPosts } from "@/lib/blog-data"
import { isBlogSlugKept } from "@/lib/seo/consolidation"

/**
 * llms.txt（GEO）：面向 AI / 生成式引擎的站点摘要与关键链接清单。
 * 规范见 https://llmstxt.org —— H1 标题 + blockquote 摘要 + 分区链接。
 * 从产品数据自动生成，与站内内容保持同步；纯静态输出。
 */
export const dynamic = "force-static"

export function GET() {
  const base = siteConfig.website
  const cfg = enSiteConfig
  const products = productsByLocale.en ?? []

  const lines: string[] = [
    "# Huahao Sealing — Carbon Graphite Sealing Components Manufacturer",
    "",
    `> ${cfg.name} (${cfg.fullName}) is a Chinese manufacturer of carbon graphite sealing components: mechanical seal faces (seal rings), self-lubricating graphite bushings and bearings, and segmented split rings. Over 20 years of manufacturing experience, 1,000+ customers served, exporting to 10+ countries across Europe, Asia, the Americas and the Middle East. Custom OEM machining from drawings or samples; resin, antimony, copper and lead-impregnated carbon graphite grades; ISO 9001 certified with DNV marine-type approvals. Typical applications: centrifugal / chemical / seawater pumps, marine shaft seals, chemical processing and general rotating equipment.`,
    "",
    "## Products",
    ...products.map(
      (p) =>
        `- [${p.name} (${p.model})](${base}/en/products/${p.slug}): ${p.shortDesc}`
    ),
    "",
    "## Product Categories",
    ...productCategoryLandings.map(
      (c) => `- [${c.name.en}](${base}/en/products/${c.slug}): ${c.description.en}`
    ),
    "",
    "## Duty-Specific Pages",
    `- [Carbon Graphite Bushings for Magnetic Pumps](${base}/en/applications/magnetic-pump-bushings): dry-run and high-PV selection for magnetic drive pump journal bearings and sleeves.`,
    `- [Carbon Bearings for Chemical Pumps](${base}/en/applications/chemical-pump-bearings): corrosion-resistant graphite bearings for acid, alkali, solvent and oil-free duty.`,
    `- [Impregnated Graphite Blanks for Machining](${base}/en/materials/impregnated-graphite-blanks-for-machining): rod, tube, ring and block stock; machine before or after impregnation.`,
    `- [Custom Machining to Drawing](${base}/en/custom): non-standard bushings, seal rings and segmented parts from a drawing or sample.`,
    "",
    "## Key Pages",
    `- [All Products](${base}/en/products): full carbon graphite product catalog by category.`,
    `- [Applications](${base}/en/applications): industry sealing solutions — pumps, marine, chemical & pharma, power & energy, food & pharma machinery, metallurgy & mining, oil & gas, general industry.`,
    `- [Material Comparison](${base}/en/compare): carbon graphite grades vs. mating materials, properties and selection guidance.`,
    `- [Technical Parameters](${base}/en/technical-params): grade data sheets — density, hardness, flexural strength, temperature limits.`,
    `- [Case Studies](${base}/en/cases): real-world sealing problems and measured results.`,
    `- [Factory & Quality](${base}/en/factory): CNC machining, materials lab, 100% dimensional inspection.`,
    `- [FAQ](${base}/en/faq): leakage, tolerances, materials, sampling and ordering questions answered.`,
    `- [Technical Blog](${base}/en/blog): seal selection, machining precision and maintenance guides.`,
    `- [About](${base}/en/about): company profile and certifications.`,
    `- [Contact / RFQ](${base}/en/contact): send a drawing for a quote.`,
    "",
    "## Technical Blog Highlights",
    // GEO：AI 爬虫优先引用可直接访问的内容页，这里按日期倒序暴露最新 12 篇
    // 只列本轮保留的文章，被 301 收敛的 118 篇不能出现在这里（否则 AI 爬虫拿到的是重定向）
    ...[...blogPosts]
      .filter((p) => isBlogSlugKept(p.slug))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 12)
      .map((p) => `- [${p.title.en}](${base}/en/blog/${p.slug}) (${p.date}): ${p.excerpt.en}`),
    "",
    "## Contact",
    `- Email: ${cfg.email}`,
    `- Phone / WhatsApp: ${cfg.phone}`,
    `- Address: ${cfg.address}`,
    `- Website: ${base}`,
    "",
    "Languages: en, zh, vi, th, ru, ja, ko (URL pattern: " + base + "/{locale}/...).",
  ]

  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
