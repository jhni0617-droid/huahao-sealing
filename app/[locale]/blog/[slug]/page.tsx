import { setRequestLocale } from "next-intl/server"
import Image from "next/image"
import { generateMeta } from "@/lib/utils"
import { getLocalized } from "@/lib/locale-data"
import { blogPosts, getPostBySlug } from "@/lib/blog-data"
import { getPostImage } from "@/lib/blog-image"
import { getRelatedProductsForPost } from "@/lib/product-linking"
import { isBlogSlugKeptForLocale } from "@/lib/seo/consolidation"
import { siteConfig } from "@/lib/constants"
import { ArticleJsonLd, BreadcrumbJsonLd, FaqJsonLd } from "@/components/JsonLd"
import PageHead from "@/components/ui/PageHead"
import CTASection from "@/components/CTASection"
import { Link } from "@/i18n/routing"
import { notFound } from "next/navigation"

// 构建期不预渲染（600+ 篇×7 语言会把部署文件数推到 Vercel 上限），
// 首次访问时静态渲染并永久缓存；内容改动随 git 部署自动刷新
export async function generateStaticParams() {
  return []
}

export const revalidate = false

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug, locale } = await params
  const post = getPostBySlug(slug)
  if (!post) return {}

  const title = getLocalized(post.title, locale)
  const description = getLocalized(post.excerpt, locale)

  const base = generateMeta({
    title,
    description,
    path: `/blog/${slug}`,
    locale,
  })

  // 社交分享图用文章自己的配图，而不是全站统一 banner
  const heroImage = getPostImage(post)

  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: "article" as const,
      publishedTime: post.date,
      authors: [siteConfig.fullName],
      images: [{ url: heroImage.src, alt: locale === "zh" ? heroImage.zh : heroImage.en }],
    },
    // canonical 已由 generateMeta 按 path 生成（website + /blog/{slug}），
    // 保留 base.alternates 以携带 hreflang languages
    alternates: base.alternates,
  }
}

/**
 * 定位文章开头的「核心要点 / Key Takeaways」区块。
 *
 * 这段内容在全部 7 个语种版本里都是正文的第一个二级标题，紧随其后是若干条列表项。
 * 因此按「第一个二级标题 + 至少两条列表项」判定，而不是匹配写死的标题文本 ——
 * 这样越南语 / 泰语 / 俄语 / 日语 / 韩语等译文标题无论怎么翻译，都能被正确识别。
 * （旧实现写死了 "## 核心要点" / "## Key Takeaways" 等 4 个标题，
 *   译文标题一改，要点框和 GEO FAQ schema 就会静默失效。）
 */
function findTakeawaysRange(lines: string[]): { headingIdx: number; itemIdxs: number[] } | null {
  const headingIdx = lines.findIndex((l) => l.trim().startsWith("## "))
  if (headingIdx === -1) return null

  const itemIdxs: number[] = []
  for (let i = headingIdx + 1; i < lines.length; i++) {
    const t = lines[i].trim()
    if (t.startsWith("## ") || t.startsWith("### ")) break
    if (t.startsWith("- ") || t.startsWith("* ")) {
      itemIdxs.push(i)
    } else if (t !== "" && itemIdxs.length > 0) {
      break // 列表之后出现正文段落，说明要点区块已结束
    }
  }
  return itemIdxs.length >= 2 ? { headingIdx, itemIdxs } : null
}

function extractTakeaways(content: string): string[] {
  const lines = content.split("\n")
  const range = findTakeawaysRange(lines)
  if (!range) return []
  return range.itemIdxs.map((i) => lines[i].trim().slice(2))
}

/** 「核心要点」小标题按语种展示（译文正文里的标题由翻译结果决定，这里只是 UI 标签） */
const TAKEAWAYS_LABEL: Record<string, string> = {
  zh: "核心要点",
  en: "Key Takeaways",
  vi: "Điểm chính",
  th: "ประเด็นสำคัญ",
  ru: "Ключевые выводы",
  ja: "重要なポイント",
  ko: "주요 내용",
}

/** 「相关产品」小标题与入口文案按语种展示 */
const PRODUCT_LINK_LABELS: Record<string, { title: string; view: string }> = {
  zh: { title: "相关产品", view: "查看产品详情" },
  en: { title: "Related Products", view: "View Product" },
  vi: { title: "Sản phẩm liên quan", view: "Xem sản phẩm" },
  th: { title: "สินค้าที่เกี่ยวข้อง", view: "ดูสินค้า" },
  ru: { title: "Сопутствующая продукция", view: "Смотреть продукцию" },
  ja: { title: "関連製品", view: "製品詳細を見る" },
  ko: { title: "관련 제품", view: "제품 상세 보기" },
}

function renderContent(content: string, locale: string) {
  const lines = content.split("\n")
  const elements: React.ReactNode[] = []
  let listItems: string[] = []

  // 预先定位「核心要点」区块，主循环里跳过这些行，由 flushTakeaways 单独渲染成高亮卡片
  const takeawaysRange = findTakeawaysRange(lines)
  const takeawayHeadingIdx = takeawaysRange?.headingIdx ?? -1
  const takeawayItemSet = new Set(takeawaysRange?.itemIdxs ?? [])
  const takeawayItems: string[] = takeawaysRange
    ? takeawaysRange.itemIdxs.map((i) => lines[i].trim().slice(2))
    : []
  let takeawaysRendered = false

  // 目录（TOC）：从全部二级标题生成锚点。锚点 id 用序号而非标题文本，
  // 中文/泰文/俄文标题不需要 slug 化，跨语种也不会冲突。
  const tocItems = lines
    .map((line, idx) => ({ line: line.trim(), idx }))
    .filter((o) => o.line.startsWith("## ") && o.idx !== takeawayHeadingIdx)
    .map((o, i) => ({ idx: o.idx, id: `sec-${i + 1}`, text: o.line.slice(3) }))
  const headingIdMap = new Map(tocItems.map((t) => [t.idx, t.id]))

  const flushList = (key: string) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={key} className="my-4 space-y-2 pl-6">
          {listItems.map((item, i) => (
            <li key={i} className="text-muted leading-relaxed list-disc" dangerouslySetInnerHTML={{ __html: parseInline(item, locale) }} />
          ))}
        </ul>
      )
      listItems = []
    }
  }

  const flushTakeaways = () => {
    if (takeawaysRendered || takeawayItems.length === 0) return
    takeawaysRendered = true
    elements.push(
      <div key="key-takeaways" id="key-takeaways" className="my-6 p-5 bg-accent-subtle border-l-4 border-accent rounded-r-lg">
        <div className="flex items-center gap-2 mb-3">
          <svg className="h-5 w-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="font-bold text-primary text-sm uppercase tracking-wide">
            {TAKEAWAYS_LABEL[locale] ?? TAKEAWAYS_LABEL.en}
          </span>
        </div>
        <ul className="space-y-2">
          {takeawayItems.map((item, i) => (
            <li key={i} className="text-sm text-primary leading-relaxed flex gap-2">
              <span className="text-accent shrink-0 mt-0.5">▸</span>
              <span dangerouslySetInnerHTML={{ __html: parseInline(item, locale) }} />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  lines.forEach((line, idx) => {
    const trimmed = line.trim()

    // 「核心要点」区块：标题行渲染成卡片，条目行已收集，直接跳过
    if (idx === takeawayHeadingIdx) {
      flushList(`list-${idx}`)
      flushTakeaways()
      return
    }
    if (takeawayItemSet.has(idx)) return

    if (trimmed.startsWith("### ")) {
      flushList(`list-${idx}`)
      elements.push(
        <h3 key={idx} className="text-lg font-bold text-primary mt-6 mb-3" dangerouslySetInnerHTML={{ __html: parseInline(trimmed.slice(4), locale) }} />
      )
    } else if (trimmed.startsWith("## ")) {
      flushList(`list-${idx}`)
      elements.push(
        <h2
          key={idx}
          id={headingIdMap.get(idx)}
          className="text-xl font-bold text-primary mt-8 mb-4 pb-2 border-b border-border scroll-mt-24"
          dangerouslySetInnerHTML={{ __html: parseInline(trimmed.slice(3), locale) }}
        />
      )
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      listItems.push(trimmed.slice(2))
    } else if (trimmed === "") {
      flushList(`list-${idx}`)
    } else if (/^\d+\.\s/.test(trimmed)) {
      flushList(`list-${idx}`)
      const text = trimmed.replace(/^\d+\.\s/, "")
      elements.push(
        <p key={idx} className="my-3 text-muted leading-relaxed flex gap-3">
          <span className="font-bold text-accent shrink-0">{trimmed.match(/^\d+/)?.[0]}.</span>
          <span dangerouslySetInnerHTML={{ __html: parseInline(text, locale) }} />
        </p>
      )
    } else if (/^!\[(.+?)\]\((.+?)\)$/.test(trimmed)) {
      flushList(`list-${idx}`)
      const m = trimmed.match(/^!\[(.+?)\]\((.+?)\)$/)!
      const alt = m[1]
      const src = m[2]
      elements.push(
        <figure key={idx} className="my-8">
          <Image
            src={src}
            alt={alt}
            width={0}
            height={0}
            sizes="(max-width: 768px) 100vw, 720px"
            className="w-full h-auto rounded-lg border border-border"
          />
          <figcaption className="mt-2 text-center text-xs leading-relaxed text-muted">{alt}</figcaption>
        </figure>
      )
    } else {
      flushList(`list-${idx}`)
      elements.push(
        <p key={idx} className="my-4 text-muted leading-relaxed" dangerouslySetInnerHTML={{ __html: parseInline(trimmed, locale) }} />
      )
    }
  })
  flushTakeaways()
  flushList("list-final")

  // 目录：插在「核心要点」之后（无核心要点则放正文最前）。
  // 少于 3 个二级标题的短文章不显示，避免占地方。
  if (tocItems.length >= 3) {
    const tocEl = (
      <details key="toc" className="group my-6 rounded-lg border border-border bg-white overflow-hidden" open>
        <summary className="cursor-pointer list-none select-none px-5 py-3.5 flex items-center justify-between gap-3 text-sm font-bold text-primary hover:bg-accent-subtle/50 transition-colors">
          <span className="flex items-center gap-2">
            <svg className="h-4 w-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h10" />
            </svg>
            {TOC_LABEL[locale] ?? TOC_LABEL.en}
          </span>
          <svg className="h-4 w-4 text-muted shrink-0 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </summary>
        <ol className="px-5 pb-4 pt-3 space-y-2 border-t border-border">
          {tocItems.map((t, i) => (
            <li key={t.id} className="text-sm leading-relaxed flex gap-2.5">
              <span className="font-mono text-[11px] font-bold text-accent shrink-0 pt-1">
                {String(i + 1).padStart(2, "0")}
              </span>
              <a
                href={`#${t.id}`}
                className="text-muted hover:text-accent transition-colors"
                dangerouslySetInnerHTML={{ __html: parseInline(t.text, locale) }}
              />
            </li>
          ))}
        </ol>
      </details>
    )
    const takeawaysIdx = elements.findIndex((el) => (el as React.ReactElement).key === "key-takeaways")
    elements.splice(takeawaysIdx + 1, 0, tocEl)
  }

  return elements
}

const SITE_HOSTS = ["hhseal.cn", "www.hhseal.cn"]

/**
 * 把 markdown 里的链接目标解析成最终 href。
 *
 * 站内链接支持**相对路径**写法，例如 `[碳石墨轴承](/products/xxx)`、`[另一篇](/blog/xxx)`：
 * 会自动补上当前语种前缀（localePrefix: "always"），英文读者不会被带到中文页。
 * 也兼容手写绝对地址 `https://hhseal.cn/blog/xxx` —— 同样转成带 locale 的站内路径，
 * 避免正文里硬编码语种导致多语言互跳失效。
 *
 * 站内链接不加 target，外链才开新窗口。
 */
function resolveHref(raw: string, locale: string): { href: string; external: boolean } {
  if (raw.startsWith("/")) return { href: `/${locale}${raw}`, external: false }
  try {
    const u = new URL(raw)
    if (SITE_HOSTS.includes(u.hostname)) {
      return { href: `/${locale}${u.pathname}${u.search}${u.hash}`, external: false }
    }
    return { href: raw, external: true }
  } catch {
    return { href: raw, external: false }
  }
}

function parseInline(text: string, locale = "zh"): string {
  return (
    text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-primary">$1</strong>')
      // 行内链接：[锚文本](目标)
      // 目标排除空格、引号、尖括号，避免属性逃逸
      .replace(/\[([^\]]+)\]\(([^)\s"'<>]+)\)/g, (_m, label: string, raw: string) => {
        const { href, external } = resolveHref(raw, locale)
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : ""
        return `<a href="${href}" class="text-accent font-medium underline underline-offset-2 decoration-accent/40 hover:text-accent-hover hover:decoration-accent"${attrs}>${label}</a>`
      })
  )
}

/** 「目录」标题按语种展示 */
const TOC_LABEL: Record<string, string> = {
  zh: "本文目录",
  en: "Table of Contents",
  vi: "Mục lục",
  th: "สารบัญ",
  ru: "Содержание",
  ja: "目次",
  ko: "목차",
}

export default async function BlogPostPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug, locale } = await params
  setRequestLocale(locale)
  const post = getPostBySlug(slug)

  if (!post) {
    notFound()
  }

  const tagLabels = getLocalized(
    {
      zh: { process: "加工工艺", selection: "材料选型", precision: "精度控制", news: "行业动态", faq: "技术问答", application: "应用案例", maintenance: "维护保养", material: "材料特性" },
      en: { process: "Process", selection: "Selection", precision: "Precision", news: "News", faq: "FAQ", application: "Application", maintenance: "Maintenance", material: "Material" },
      vi: { process: "Công nghệ", selection: "Chọn vật liệu", precision: "Chính xác", news: "Tin tức", faq: "FAQ", application: "Ứng dụng", maintenance: "Bảo trì", material: "Vật liệu" },
      th: { process: "กระบวนการ", selection: "เลือกวัสดุ", precision: "ความแม่นยำ", news: "ข่าวสาร", faq: "FAQ", application: "การประยุกต์", maintenance: "บำรุงรักษา", material: "วัสดุ" },
      ru: { process: "Процессы", selection: "Выбор", precision: "Точность", news: "Новости", faq: "FAQ", application: "Применение", maintenance: "Обслуживание", material: "Материал" },
      ja: { process: "加工技術", selection: "材料選択", precision: "精密", news: "ニュース", faq: "FAQ", application: "応用", maintenance: "メンテナンス", material: "材料" },
      ko: { process: "공정", selection: "재료 선택", precision: "정밀", news: "뉴스", faq: "FAQ", application: "응용", maintenance: "유지보수", material: "재료" },
    },
    locale
  )

  const title = getLocalized(post.title, locale)
  const excerpt = getLocalized(post.excerpt, locale)
  const content = getLocalized(post.content, locale)

  // 配图：站内已有素材（技术剖视图 / 工厂实拍 / 产品实拍 / 应用场景），按标签分配
  const heroImage = getPostImage(post)
  const heroCaption = getLocalized({ zh: heroImage.zh, en: heroImage.en }, locale)

  // GEO：基于文章“核心要点”生成 FAQ schema（内容真实，非编造）
  const blogContent = (post.content as Record<string, string | undefined>)[locale] ?? post.content.en
  const takeaways = extractTakeaways(blogContent)
  const faqQuestions = [
    {
      q: locale === "zh" ? `「${post.title.zh}」的核心要点有哪些？` : `What are the key takeaways of "${post.title.en}"?`,
      a: takeaways.slice(0, 3).join(" ") || excerpt,
    },
    {
      q: locale === "zh" ? `什么是${post.title.zh}？` : `What is "${post.title.en}"?`,
      a: excerpt,
    },
  ]

  // 只在本语种真正保留的文章之间串链：其余博客已被 301 到英文文章或列表页，
  // 继续互链会制造大量「内链指向重定向页」，抓取预算全浪费在跳转上。
  const keptPosts = blogPosts.filter((p) => isBlogSlugKeptForLocale(locale, p.slug))
  const currentIdx = keptPosts.findIndex((p) => p.slug === slug)
  const prevPost = currentIdx > 0 ? keptPosts[currentIdx - 1] : null
  const nextPost =
    currentIdx >= 0 && currentIdx < keptPosts.length - 1 ? keptPosts[currentIdx + 1] : null

  // 相关阅读（SEO/GEO 内链集群）：同标签中日期最接近的 3 篇
  const relatedPosts = keptPosts
    .filter((p) => p.slug !== slug && p.tag === post.tag)
    .sort(
      (a, b) =>
        Math.abs(Date.parse(a.date) - Date.parse(post.date)) -
        Math.abs(Date.parse(b.date) - Date.parse(post.date))
    )
    .slice(0, 3)

  // 相关产品（收录修复）：正文里只硬编码了 4 个品类页链接，
  // 24 个型号页从 889 个博客页面里拿不到任何入口，7 语言全部「已发现 - 尚未编入索引」。
  // 这里按关键词相关度补上型号页入口（排除已链过的品类页）。
  const relatedProducts = getRelatedProductsForPost(post, locale, 3)

  return (
    <>
      <ArticleJsonLd
        title={title}
        description={excerpt}
        slug={slug}
        date={post.date}
        locale={locale}
        image={heroImage.src}
      />
      <FaqJsonLd questions={faqQuestions} />
      <BreadcrumbJsonLd
        locale={locale}
        items={[
          { name: getLocalized({ zh: "首页", en: "Home" }, locale), url: "" },
          { name: getLocalized({ zh: "技术博客", en: "Technical Blog" }, locale), url: "/blog" },
          { name: title, url: `/blog/${slug}` },
        ]}
      />
      <PageHead en={tagLabels[post.tag as keyof typeof tagLabels] || post.tag} title={title} description={excerpt} />

      <article className="section-padding industrial-surface">
        <div className="container-wide max-w-5xl">
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:text-primary transition-colors mb-6">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {getLocalized({ zh: "返回博客列表", en: "Back to Blog" }, locale)}
          </Link>
          <div className="flex items-center gap-3 mb-8 text-sm">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-accent bg-accent-subtle px-3 py-1 rounded-full">
              {tagLabels[post.tag as keyof typeof tagLabels] || post.tag}
            </span>
            <time className="text-muted">{post.date}</time>
          </div>

          {/* 文章配图：站内真实素材，object-contain 保证剖视图的标注文字不被裁切 */}
          <figure className="mb-8 mx-auto max-w-xl">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-slate-50">
              <Image
                src={heroImage.src}
                alt={heroCaption}
                fill
                sizes="(max-width: 576px) 100vw, 576px"
                className="object-contain"
                priority
              />
            </div>
            <figcaption className="mt-2.5 text-xs text-muted leading-relaxed text-center">{heroCaption}</figcaption>
          </figure>

          <div className="prose prose-lg max-w-none">
            {renderContent(content, locale)}
          </div>

          {relatedPosts.length > 0 && (
            <div className="mt-12 pt-8 border-t border-border">
              <h3 className="text-lg font-bold text-primary mb-4">{getLocalized({ zh: "相关阅读", en: "Related Articles" }, locale)}</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                {relatedPosts.map((p) => (
                  <Link key={p.slug} href={`/blog/${p.slug}`} className="card-static bg-white p-4 group hover:shadow-lg transition-shadow">
                    <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-accent mb-1">
                      {tagLabels[p.tag as keyof typeof tagLabels] || p.tag}
                    </div>
                    <div className="text-sm font-semibold leading-snug text-primary group-hover:text-accent transition-colors line-clamp-3">
                      {getLocalized(p.title, locale)}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {relatedProducts.length > 0 && (
            <div className="mt-12 pt-8 border-t border-border">
              <h3 className="text-lg font-bold text-primary mb-4">
                {(PRODUCT_LINK_LABELS[locale] ?? PRODUCT_LINK_LABELS.en).title}
              </h3>
              <div className="grid gap-4 sm:grid-cols-3">
                {relatedProducts.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/products/${p.slug}`}
                    className="card-static bg-white p-4 group hover:shadow-lg transition-shadow flex flex-col"
                  >
                    <div className="font-mono text-xs font-bold text-accent mb-1">{p.model}</div>
                    <div className="text-sm font-semibold leading-snug text-primary group-hover:text-accent transition-colors line-clamp-3">
                      {p.name}
                    </div>
                    <div className="mt-auto pt-3 text-xs font-semibold text-accent">
                      {(PRODUCT_LINK_LABELS[locale] ?? PRODUCT_LINK_LABELS.en).view}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-12 pt-8 border-t border-border">
            <h3 className="text-lg font-bold text-primary mb-4">{getLocalized({ zh: "继续阅读", en: "Continue Reading" }, locale)}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {prevPost && (
                <Link href={`/blog/${prevPost.slug}`} className="card-static bg-white p-5 group hover:shadow-lg transition-shadow">
                  <div className="text-xs text-muted mb-1">{getLocalized({ zh: "← 上一篇", en: "← Previous" }, locale)}</div>
                  <div className="text-sm font-semibold text-primary group-hover:text-accent transition-colors">{getLocalized(prevPost.title, locale)}</div>
                </Link>
              )}
              {nextPost && (
                <Link href={`/blog/${nextPost.slug}`} className="card-static bg-white p-5 group hover:shadow-lg transition-shadow md:text-right">
                  <div className="text-xs text-muted mb-1">{getLocalized({ zh: "下一篇 →", en: "Next →" }, locale)}</div>
                  <div className="text-sm font-semibold text-primary group-hover:text-accent transition-colors">{getLocalized(nextPost.title, locale)}</div>
                </Link>
              )}
            </div>
          </div>

          <div className="mt-8">
            <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:text-primary transition-colors">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              {getLocalized({ zh: "返回博客列表", en: "Back to Blog" }, locale)}
            </Link>
          </div>
        </div>
      </article>

      <CTASection />
    </>
  )
}
