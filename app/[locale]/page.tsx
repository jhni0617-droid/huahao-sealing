import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { getLocalized } from "@/lib/locale-data"
import { isPathIndexable } from "@/lib/seo/translation-index"
import HeroSection from "@/components/HeroSection"
import ProductCategoryRail from "@/components/home/ProductCategoryRail"
import ProductRail from "@/components/ProductRail"
import NewsSection from "@/components/NewsSection"
import FactoryQuality from "@/components/FactoryQuality"
import CustomOrderCTA from "@/components/CustomOrderCTA"
import ApplicationsSection from "@/components/ApplicationsSection"
import HomeCTA from "@/components/home/HomeCTA"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const meta = getLocalized({
    zh: {
      title: "华豪密封 | 高品质碳石墨密封解决方案",
      description: "成立于2006年，专业生产碳石墨密封环、碳石墨轴套/轴承、碳石墨三瓣环，按图纸定制加工，产品出口全球20个国家，应用于泵类、船舶、化工和工业领域。",
    },
    en: {
      title: "Huahao Sealing | High-Quality Carbon Graphite Sealing Solutions",
      description: "Founded in 2006, Huahao Sealing custom-machines carbon graphite seal rings, bushings and split rings to your drawings for pumps, marine, chemical and industrial use.",
    },
    vi: {
      title: "Huahao Sealing | Giải pháp làm kín than chì carbon chất lượng cao",
      description: "Nhà sản xuất vòng phớt, bạc lót/ổ trục và vòng chia than chì carbon cho bơm, hàng hải, hóa chất và công nghiệp.",
    },
    th: {
      title: "Huahao Sealing | โซลูชันซีลคาร์บอนกราไฟต์คุณภาพสูง",
      description: "ผู้ผลิตแหวนซีลคาร์บอนกราไฟต์ บูช/แบริ่ง และแหวนแยก สำหรับปั๊ม งานเรือ เคมี และอุตสาหกรรม",
    },
    ru: {
      title: "Huahao Sealing | Углерод-графитовые уплотнительные решения",
      description: "Производитель углерод-графитовых колец, втулок, подшипников и разрезных колец для насосов, судового, химического и промышленного оборудования.",
    },
    ja: {
      title: "Huahao Sealing | 高品質カーボングラファイトシールソリューション",
      description: "ポンプ、船舶、化学、産業用途向けのシールリング、ブッシング/軸受、分割リングの専門メーカー。",
    },
    ko: {
      title: "Huahao Sealing | 고품질 카본 그라파이트 씰링 솔루션",
      description: "펌프, 해양, 화학 및 산업용 카본 그라파이트 씰 링, 부싱/베어링, 분할 링 전문 제조업체.",
    },
  }, locale)
  return {
    ...meta,
    ...(isPathIndexable(locale, "/") ? {} : { robots: { index: false, follow: true } }),
  }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <>
      <HeroSection />
      <ProductCategoryRail />
      <ProductRail />
      <NewsSection />
      <FactoryQuality />
      <CustomOrderCTA />
      <ApplicationsSection />
      <HomeCTA />
    </>
  )
}
