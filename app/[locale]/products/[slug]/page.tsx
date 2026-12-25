import Image from "next/image"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { Link } from "@/i18n/routing"
import { notFound } from "next/navigation"
import { products } from "@/lib/products"
import { productsByLocale } from "@/lib/translations-products"
import CTASection from "@/components/CTASection"
import FAQAccordion from "@/components/FAQAccordion"
import SpecBadge from "@/components/ui/SpecBadge"
import Icon from "@/components/ui/Icon"
import { ProductJsonLd, BreadcrumbJsonLd } from "@/components/JsonLd"
import { generateMeta } from "@/lib/utils"
import { siteConfig } from "@/lib/constants"
import { getLocalized, getLocalizedProductCategory } from "@/lib/locale-data"
import { getProductCategoryBySlug, getCategorySlugForProduct, productCategoryLandings } from "@/lib/product-category-data"
import { routing } from "@/i18n/routing"
import ProductCategoryPage from "./category-page"
import { getProductRelatedLinks } from "@/lib/seo/internal-links"

interface Props {
  params: Promise<{ locale: string; slug: string }>
}

// 预渲染全部「产品 + 品类落地页 × 7 语言」，并且不允许动态参数。
// 以前这里返回 []，导致任意不存在的 slug（比如从 xfastener 链过来的
// /products/hex-bolts）也走 not-found 边界并返回 HTTP 200 —— 软 404，
// Googlebot 会把这些计入「已抓取-尚未编入索引」，白白消耗抓取预算。
// 现在是自托管，不再受 Vercel 文件数限制。
export async function generateStaticParams() {
  const slugs = [
    ...products.map((p) => p.slug),
    ...productCategoryLandings.map((c) => c.slug),
  ]
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })))
}

export const dynamicParams = false
export const revalidate = false

export async function generateMetadata({ params }: Props) {
  const { slug, locale } = await params
  const category = getProductCategoryBySlug(slug)
  if (category) {
    return generateMeta({
      title: getLocalized(category.title, locale),
      description: getLocalized(category.description, locale),
      path: `/products/${slug}`,
      locale,
      image: category.image ? `${siteConfig.website}${category.image}` : undefined,
    })
  }
  const product = (productsByLocale[locale] || productsByLocale.en).find((p) => p.slug === slug)
  if (!product) return {}
  return generateMeta({
    title: product.seoTitle ?? `${product.name} (${product.model})`,
    description: product.shortDesc,
    path: `/products/${slug}`,
    locale,
    image: product.image ? `${siteConfig.website}${product.image}` : undefined,
  })
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug, locale } = await params
  setRequestLocale(locale)

  const category = getProductCategoryBySlug(slug)
  if (category) {
    const tnav = await getTranslations("nav")
    return <ProductCategoryPage category={category} locale={locale} tnav={tnav} />
  }

  const product = (productsByLocale[locale] || productsByLocale.en).find((p) => p.slug === slug)
  if (!product) notFound()

  const t = await getTranslations("productDetail")
  const tnav = await getTranslations("nav")

  const getSpecValue = (label: string) =>
    product.specs.find((s) => s.label === label)?.value || ""

  const isSealRing = product.category === "碳石墨密封环" || product.category === "Seal Rings"
  const displayCategory = getLocalizedProductCategory(product.category, locale)

  const parentCategorySlug = getCategorySlugForProduct(product)
  const parentCategory = parentCategorySlug ? getProductCategoryBySlug(parentCategorySlug) : undefined
  const parentCategoryName = parentCategory ? getLocalized(parentCategory.name, locale) : ""

  // 站内互链（2026-12-25）：型号页此前没有任何指向同类型号/应用/材料/文章的出口，
  // 补上后把权重引导到仍在「已抓取-尚未编入索引」的页面
  const relatedLinks = getProductRelatedLinks(product, locale)
  const relatedLabels = getLocalized({
    zh: { heading: "相关产品与技术内容", models: "同类型号", applications: "相关应用领域", materials: "相关材料", articles: "相关技术文章" },
    en: { heading: "Related Products & Technical Reading", models: "Related Models", applications: "Related Applications", materials: "Related Materials", articles: "Related Technical Articles" },
    ru: { heading: "Связанные продукты и технические материалы", models: "Похожие модели", applications: "Связанные применения", materials: "Связанные материалы", articles: "Связанные технические статьи" },
    ja: { heading: "関連製品と技術コンテンツ", models: "関連モデル", applications: "関連用途", materials: "関連材料", articles: "関連技術記事" },
    ko: { heading: "관련 제품 및 기술 자료", models: "관련 모델", applications: "관련 응용 분야", materials: "관련 재료", articles: "관련 기술 문서" },
  }, locale)
  const relatedBlocks = [
    { title: relatedLabels.models, items: relatedLinks.models },
    { title: relatedLabels.applications, items: relatedLinks.applications },
    { title: relatedLabels.materials, items: relatedLinks.materials },
    { title: relatedLabels.articles, items: relatedLinks.articles },
  ].filter((b) => b.items.length > 0)

  // GEO：答案优先的关键事实摘要（标签多语言），便于 AI 引擎与精选摘要直接引用
  const keyFactLabels = getLocalized({
    zh: { heading: "关键参数速览", model: "型号", category: "产品类别", materials: "适用材料", applications: "典型应用" },
    en: { heading: "Key Facts", model: "Model", category: "Category", materials: "Materials", applications: "Applications" },
    vi: { heading: "Thông số chính", model: "Model", category: "Danh mục", materials: "Vật liệu", applications: "Ứng dụng" },
    th: { heading: "ข้อมูลสำคัญ", model: "รุ่น", category: "หมวดหมู่", materials: "วัสดุ", applications: "การใช้งาน" },
    ru: { heading: "Ключевые параметры", model: "Модель", category: "Категория", materials: "Материалы", applications: "Применение" },
    ja: { heading: "主要スペック", model: "型番", category: "カテゴリ", materials: "材料", applications: "用途" },
    ko: { heading: "핵심 사양", model: "모델", category: "분류", materials: "재료", applications: "적용 분야" },
  }, locale)
  const defaultMating = getLocalized({
    zh: ["碳化硅（SiC）", "碳化钨（WC）", "氧化铝陶瓷", "高铬不锈钢"],
    en: ["Silicon Carbide (SiC)", "Tungsten Carbide (WC)", "Alumina Ceramic", "High-Chrome Stainless Steel"],
    vi: ["Cacbua Silic (SiC)", "Cacbua Vonfram (WC)", "Gốm Alumina", "Thép không gỉ Crom cao"],
    th: ["ซิลิคอนคาร์ไบด์ (SiC)", "ทังสเตนคาร์ไบด์ (WC)", "เซรามิกอะลูมินา", "สแตนเลสโครเมียมสูง"],
    ru: ["Карбид кремния (SiC)", "Карбид вольфрама (WC)", "Глиноземная керамика", "Высокохромистая нержавеющая сталь"],
    ja: ["炭化ケイ素 (SiC)", "炭化タングステン (WC)", "アルミナセラミック", "高クロムステンレス鋼"],
    ko: ["탄화규소 (SiC)", "탄화텅스텐 (WC)", "알루미나 세라믹", "고크롬 스테인리스강"],
  }, locale)

  return (
    <>
      <BreadcrumbJsonLd locale={locale} items={[
        { name: tnav("home"), url: "" },
        { name: tnav("products"), url: "/products" },
        ...(parentCategorySlug ? [{ name: parentCategoryName, url: `/products/${parentCategorySlug}` }] : []),
        { name: product.name, url: `/products/${slug}` },
      ]} />
      <ProductJsonLd
        name={product.name}
        model={product.model}
        description={product.description}
        image={product.image}
        category={displayCategory}
        slug={slug}
        materials={product.materials}
        specs={product.specs}
        locale={locale}
      />

      {/* Breadcrumb */}
      <section className="bg-gray-50 border-b border-border">
        <div className="container-wide py-4 text-sm text-muted">
          <Link href="/" className="hover:text-primary">{tnav("home")}</Link>
          <span className="mx-2">/</span>
          <Link href="/products" className="hover:text-primary">{tnav("products")}</Link>
          {parentCategorySlug && (
            <>
              <span className="mx-2">/</span>
              <Link href={`/products/${parentCategorySlug}`} className="hover:text-primary">{parentCategoryName}</Link>
            </>
          )}
          <span className="mx-2">/</span>
          <span className="text-foreground">{product.name}</span>
        </div>
      </section>

      <section className="section-padding bg-white">
        <div className="container-wide">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Left: Product Info */}
            <div>
              <div className="text-sm font-semibold text-accent uppercase tracking-wider mb-2">{displayCategory}</div>
              <h1 className="text-3xl md:text-4xl font-bold text-primary mb-2">{product.seoTitle ?? product.name}</h1>
              <p className="text-lg text-muted mb-4">{product.model}</p>

              {/* Spec badges strip */}
              <div className="flex flex-wrap gap-2 mb-6">
                {(() => {
                  const temp = getSpecValue("温度范围") || getSpecValue("Temperature")
                  const pressure = getSpecValue("压力") || getSpecValue("Pressure")
                  const speed = getSpecValue("转速") || getSpecValue("Speed")
                  return (
                    <>
                      {temp && <SpecBadge icon="thermometer" label={t("specTemp")} value={temp} />}
                      {pressure && <SpecBadge icon="gear" label={t("specPressure")} value={pressure} />}
                      {speed && <SpecBadge icon="clock" label={t("specSpeed")} value={speed} />}
                    </>
                  )
                })()}
              </div>

              <p className="text-muted leading-relaxed mb-8">{product.description}</p>

              {/* GEO 关键事实块：答案优先、可被 AI 引擎直接摘取 */}
              <dl id="key-facts" className="mb-8">
                <dt className="en-caption mb-3 text-xs text-muted-light">{keyFactLabels.heading}</dt>
                <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
                  {[
                    { label: keyFactLabels.model, value: product.model },
                    { label: keyFactLabels.category, value: displayCategory },
                    { label: keyFactLabels.materials, value: product.materials.slice(0, 2).join(" / ") },
                    { label: keyFactLabels.applications, value: product.applications[0] },
                  ].map((f) => (
                    <div key={f.label} className="bg-white p-3.5">
                      <dt className="text-[11px] font-medium text-muted">{f.label}</dt>
                      <dd className="mt-1 text-sm font-semibold leading-snug text-primary">{f.value}</dd>
                    </div>
                  ))}
                </div>
              </dl>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 mb-8">
                <a
                  href={`https://wa.me/${siteConfig.whatsapp}?text=Inquiry%20about%20${encodeURIComponent(product.name)}`}
                  target="_blank" rel="noopener noreferrer" className="btn-primary"
                >
                  {t("whatsapp")}
                </a>
                <Link href={`/contact?product=${product.slug}`} className="btn-secondary">
                  {t("getQuote")}
                </Link>
                {product.pdfUrl && (
                  <a href={product.pdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border border-primary/20 text-primary rounded-[10px] hover:bg-primary/5 transition-all">
                    <Icon name="download" className="w-4 h-4" />
                    {t("downloadPdf")}
                  </a>
                )}
              </div>

              {/* Features */}
              <h2 className="text-xl font-bold text-primary mb-4">{t("features")}</h2>
              <ul className="space-y-2 mb-8">
                {product.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <Icon name="check" className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>

              {/* Common Sizes */}
              {product.commonSizes && product.commonSizes.length > 0 && (
                <div className="mb-8">
                  <h2 className="text-xl font-bold text-primary mb-4">{t("commonSizes")}</h2>
                  <div className="card p-5">
                    <table className="w-full text-sm">
                      <tbody>
                        {product.commonSizes.map((s, i) => (
                          <tr key={i} className="border-b border-border last:border-0">
                            <td className="py-2.5 pr-4 text-muted font-medium w-32">{s.label}</td>
                            <td className="py-2.5 text-primary font-semibold">{s.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="text-xs text-muted mt-3">
                      {t("commonSizesNote")}
                    </p>
                  </div>
                </div>
              )}

              {/* Installation Notes */}
              {product.installationNotes && product.installationNotes.length > 0 && (
                <div className="mb-8">
                  <h2 className="text-xl font-bold text-primary mb-4">{t("installationNotes")}</h2>
                  <ul className="space-y-2">
                    {product.installationNotes.map((note, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted">
                        <span className="w-1.5 h-1.5 bg-accent rounded-full shrink-0 mt-2" />
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right: Image + Sidebar */}
            <div>
              {product.image && (
                <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-gray-50 border border-border mb-6 shadow-sm">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    className="object-contain p-6"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    priority
                  />
                </div>
              )}

              {/* Technical Parameters */}
              <div className="card p-6 md:p-8">
                <h2 className="text-xl font-bold text-primary mb-6">{t("technicalParams")}</h2>
                <table className="w-full text-sm">
                  <tbody>
                    {product.specs.map((spec, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="py-3 pr-4 text-muted font-medium w-36">{spec.label}</td>
                        <td className="py-3 text-primary font-semibold">{spec.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Graphite Technical Data (for seal rings) */}
              {isSealRing && (
                <div className="card p-6 md:p-8 mt-6">
                  <h2 className="text-xl font-bold text-primary mb-4">{t("graphiteParams")}</h2>
                  <table className="w-full text-sm">
                    <tbody>
                      <tr className="border-b border-border"><td className="py-2.5 text-muted">{getLocalized({ zh: "抗压强度", en: "Compressive Strength", vi: "Cường độ nén", th: "กำลังอัด", ru: "Прочность на сжатие", ja: "圧縮強さ", ko: "압축 강도" }, locale)}</td><td className="py-2.5 text-primary font-semibold">92 MPa</td></tr>
                      <tr className="border-b border-border"><td className="py-2.5 text-muted">{getLocalized({ zh: "碳含量", en: "Carbon Content", vi: "Hàm lượng Carbon", th: "ปริมาณคาร์บอน", ru: "Содержание углерода", ja: "炭素含有量", ko: "탄소 함량" }, locale)}</td><td className="py-2.5 text-primary font-semibold">99.9%</td></tr>
                      <tr className="border-b border-border"><td className="py-2.5 text-muted">{getLocalized({ zh: "抗折强度", en: "Flexural Strength", vi: "Cường độ uốn", th: "กำลังดัด", ru: "Прочность на изгиб", ja: "曲げ強さ", ko: "굽힘 강도" }, locale)}</td><td className="py-2.5 text-primary font-semibold">38 MPa</td></tr>
                      <tr className="border-b border-border"><td className="py-2.5 text-muted">{getLocalized({ zh: "肖氏硬度", en: "Shore Hardness", vi: "Độ cứng Shore", th: "ความแข็งโชร์", ru: "Твердость по Шору", ja: "ショア硬度", ko: "쇼어 경도" }, locale)}</td><td className="py-2.5 text-primary font-semibold">78 HS</td></tr>
                      <tr><td className="py-2.5 text-muted">{getLocalized({ zh: "灰分", en: "Ash Content", vi: "Hàm lượng tro", th: "ปริมาณเถ้า", ru: "Зольность", ja: "灰分", ko: "회분" }, locale)}</td><td className="py-2.5 text-primary font-semibold">0.002%</td></tr>
                    </tbody>
                  </table>
                  <p className="text-xs text-muted mt-3">
                    {t("graphiteParamsNote")}
                  </p>
                </div>
              )}

              {/* Available Materials */}
              <div className="card p-6 md:p-8 mt-6">
                <h2 className="text-xl font-bold text-primary mb-4">{t("materials")}</h2>
                <div className="flex flex-wrap gap-2">
                  {product.materials.map((m) => (
                    <span key={m} className="px-3 py-1.5 bg-gray-50 border border-border rounded text-sm">{m}</span>
                  ))}
                </div>
              </div>

              {/* Mating Materials (for seal rings) */}
              {isSealRing && (
                <div className="card p-6 md:p-8 mt-6">
                  <h2 className="text-xl font-bold text-primary mb-4">{t("matingMaterials")}</h2>
                  <p className="text-sm text-muted mb-3">
                    {t("matingMaterialsDesc")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(product.matingMaterials || defaultMating).map((m) => (
                      <span key={m} className="px-3 py-1.5 bg-accent/5 border border-accent/20 text-accent rounded text-sm font-medium">{m}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Applications */}
              <div className="card p-6 md:p-8 mt-6">
                <h2 className="text-xl font-bold text-primary mb-4">{t("applications")}</h2>
                <div className="flex flex-wrap gap-2">
                  {product.applications.map((app) => (
                    <span key={app} className="px-3 py-1.5 bg-accent/5 border border-accent/20 text-accent rounded text-sm font-medium">{app}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related internal links */}
      {relatedBlocks.length > 0 && (
        <section className="section-padding bg-gray-50">
          <div className="container-wide max-w-5xl">
            <h2 className="text-2xl font-bold text-primary mb-2">{relatedLabels.heading}</h2>
            <div className="industrial-divider" />
            <div className="mt-8 space-y-8">
              {relatedBlocks.map((block) => (
                <div key={block.title}>
                  <h3 className="text-sm font-bold uppercase tracking-[0.06em] text-muted mb-3">{block.title}</h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {block.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="card-static bg-white p-4 text-sm font-semibold leading-snug text-primary hover:text-accent transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {product.faq.length > 0 && (
        <section className="section-padding bg-gray-50">
          <div className="container-wide max-w-4xl">
            <h2 className="text-2xl font-bold text-primary mb-8 text-center">{t("faq")}</h2>
            <div className="space-y-4">
              {product.faq.map((item, i) => (
                <FAQAccordion key={i} title={item.q}>
                  <p className="text-sm text-muted leading-relaxed">{item.a}</p>
                </FAQAccordion>
              ))}
            </div>
          </div>
        </section>
      )}

      <CTASection
        title={t("ctaTitle", { product: product.name })}
        subtitle={t("ctaSubtitle")}
      />
    </>
  )
}
