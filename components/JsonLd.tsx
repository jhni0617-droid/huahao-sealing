import { siteConfig } from "@/lib/constants"
import { getLocalizedProductCategory, getLocalizedSiteConfig } from "@/lib/locale-data"

const baseUrl = "https://hhseal.cn"

interface JsonLdProps {
  locale?: string
  type?: "Organization" | "Product" | "FAQ" | "BreadcrumbList"
  data?: Record<string, unknown>
}

export function OrganizationJsonLd({ locale = "zh" }: { locale?: string }) {
  const cfg = { ...siteConfig, ...getLocalizedSiteConfig(locale) }

  // Organization schema (for the company in general)
  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${baseUrl}/#organization`,
    name: cfg.fullName,
    // "Hhseal" 是品牌简称（=域名 hhseal.cn）。必须显式列在 alternateName 里，
    // 否则 Google 搜 "hhseal" 只会模糊匹配到名字接近的同行域名（xhhseals / hxseals 等）。
    alternateName: [cfg.name, "Hhseal"],
    url: baseUrl,
    logo: `${baseUrl}/images/logo.webp`,
    email: cfg.email,
    telephone: cfg.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: cfg.address,
      addressCountry: "CN",
    },
    sameAs: [cfg.facebookProfile, cfg.facebookPage].filter(Boolean),
    description: cfg.description,
    // knowsAbout：告诉搜索引擎与 AI 检索「这家公司懂什么」，
    // 是 B2B 询价站在生成式搜索里被正确归类的关键字段（对标同行的做法）。
    knowsAbout: [
      "Carbon graphite seal rings",
      "Carbon graphite split rings",
      "Carbon graphite bearings and bushings",
      "Resin-impregnated carbon graphite",
      "Antimony-impregnated carbon graphite",
      "Metal-impregnated carbon graphite",
      "Mechanical seal carbon faces",
      "Graphite sealing for pumps, compressors and valves",
    ],
  }

  // LocalBusiness schema (for local search visibility)
  const localBizSchema = {
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness"],
    "@id": `${baseUrl}/#localbusiness`,
    name: cfg.fullName,
    alternateName: [cfg.name, "Hhseal"],
    url: baseUrl,
    logo: `${baseUrl}/images/logo.webp`,
    email: cfg.email,
    telephone: cfg.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: cfg.address,
      addressCountry: "CN",
    },
    description: cfg.description,
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Monday", opens: "08:00", closes: "17:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Tuesday", opens: "08:00", closes: "17:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Wednesday", opens: "08:00", closes: "17:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Thursday", opens: "08:00", closes: "17:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Friday", opens: "08:00", closes: "17:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "09:00", closes: "12:00" },
    ],
    areaServed: "Worldwide",
    sameAs: [cfg.facebookProfile, cfg.facebookPage].filter(Boolean),
    // GEO：knowsAbout 帮助生成式引擎建立公司与主题领域的关联
    knowsAbout: [
      "carbon graphite seals",
      "mechanical seal faces",
      "graphite bushings",
      "graphite bearings",
      "segmented split rings",
      "pump shaft sealing",
      "marine shaft seals",
      "resin impregnated graphite",
      "metal impregnated carbon graphite",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      email: cfg.email,
      telephone: cfg.phone,
      availableLanguage: ["en", "zh", "vi", "th", "ru", "ja", "ko"],
    },
  }

  // WebSite schema (for site-level search / GEO signals)
  const webSiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${baseUrl}/#website`,
    url: baseUrl,
    name: cfg.name,
    alternateName: [cfg.fullName, "Hhseal"],
    description: cfg.description,
    inLanguage: ["en", "zh", "vi", "th", "ru", "ja", "ko"],
    publisher: {
      "@type": "Organization",
      "@id": `${baseUrl}/#organization`,
      name: cfg.fullName,
      logo: `${baseUrl}/images/logo.webp`,
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBizSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }}
      />
    </>
  )
}

export function ProductJsonLd({
  name,
  model,
  description,
  image,
  category,
  slug,
  materials,
  specs,
  locale = "zh",
}: {
  name: string
  model: string
  description: string
  image?: string
  category: string
  slug?: string
  materials?: string[]
  specs?: { label: string; value: string }[]
  locale?: string
}) {
  const cfg = { ...siteConfig, ...getLocalizedSiteConfig(locale) }
  const url = slug ? `${baseUrl}/${locale}/products/${slug}` : undefined

  // 注意：不使用 schema.org 的 Product 类型。
  // 本站是询价制 B2B（无公开价格、无评价），而 Google 的产品摘要要求 Product 必须
  // 提供 offers / review / aggregateRating 三者之一，且 Offer.price 为必填 —— 无法合规满足。
  // 因此改为 ItemPage + Thing：结构化数据依旧可被 AI 引擎与垂直搜索读取，
  // 但不再触发 Search Console 的“产品摘要”严重错误。
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemPage",
    "@id": url,
    url,
    name,
    description,
    inLanguage: locale,
    isPartOf: {
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
      url: baseUrl,
    },
    mainEntity: {
      "@type": "Thing",
      "@id": url ? `${url}#item` : undefined,
      name,
      alternateName: model,
      identifier: model,
      description,
      url,
      image: image ? (image.startsWith("http") ? image : `${baseUrl}${image}`) : undefined,
      category: getLocalizedProductCategory(category, locale),
      brand: {
        "@type": "Brand",
        name: cfg.name,
      },
      manufacturer: {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: cfg.fullName,
      },
      material: materials?.length ? materials.join(", ") : "carbon graphite",
      // GEO：规格以结构化属性输出，便于 AI 引擎与垂直搜索直接摘取
      additionalProperty: specs?.slice(0, 8).map((s) => ({
        "@type": "PropertyValue",
        name: s.label,
        value: s.value,
      })),
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

export function FaqJsonLd({
  questions,
}: {
  questions: { q: string; a: string }[]
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

export function BreadcrumbJsonLd({ items, locale = "en" }: { items: { name: string; url: string }[]; locale?: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    // localePrefix: "always" —— URL 统一带语言前缀，item.url 为不含前缀的路径（如 /products，首页传 ""）
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${baseUrl}/${locale}${item.url}`,
    })),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

export function ArticleJsonLd({
  title,
  description,
  slug,
  date,
  author,
  locale = "zh",
  image,
}: {
  title: string
  description: string
  slug: string
  date: string
  author?: string
  locale?: string
  /** 文章配图的站内路径（如 /images/factory/xxx.webp）；缺省回退到全站 banner */
  image?: string
}) {
  const cfg = { ...siteConfig, ...getLocalizedSiteConfig(locale) }
  // localePrefix: "always" —— 所有语言（含默认 en 与 zh）都带前缀：/{locale}/blog/{slug}
  const url = `${baseUrl}/${locale}/blog/${slug}`

  const schema = {
    "@context": "https://schema.org",
    // TechArticle 而非 Article：本站博客是工程技术文档（选型参数、失效模式、加工工艺），
    // 与 schema.org 对 TechArticle 的定义一致，Google 对技术类内容也会用这个类型做归类。
    "@type": "TechArticle",
    headline: title,
    description,
    datePublished: date,
    dateModified: date,
    image: image ? `${baseUrl}${image}` : `${baseUrl}/images/og-banner.jpg`,
    author: {
      "@type": "Organization",
      name: author || cfg.fullName,
    },
    publisher: {
      "@type": "Organization",
      // 与 layout 里输出的 Organization 打通（@id 引用），
      // 让搜索引擎把文章归属到同一个实体，而不是散落的无名 publisher。
      "@id": `${baseUrl}/#organization`,
      name: cfg.fullName,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/images/logo.webp`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    // GEO：speakable 让 AI/语音助手可直接摘取文章“核心要点”
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["#key-takeaways"],
    },
    url,
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}
