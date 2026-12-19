import { siteConfig, enSiteConfig } from "./constants"
import { routing } from "@/i18n/routing"
import { keptLocalesForPath } from "./seo/consolidation"
import { isPathIndexable } from "./seo/translation-index"

export function generateMeta({
  title,
  description,
  path,
  locale,
  image,
}: {
  title: string
  description: string
  path?: string
  locale?: string
  image?: string
}) {
  const cfg = locale && locale !== "zh" ? enSiteConfig : siteConfig
  const ogImage = image || `${cfg.website}/images/og-banner.jpg`
  const fullTitle = `${title} | ${cfg.name}`
  // localePrefix: "always" —— 所有语言（含默认语言 en）的规范 URL 都带语言前缀，
  // 如 https://hhseal.cn/en/about。无前缀 URL 会 307 重定向到带前缀版本，不能作为 canonical。
  const url = path
    ? locale
      ? `${cfg.website}/${locale}${path}`
      : `${cfg.website}${path}`
    : cfg.website

  // 页面级 alternates 会覆盖 layout 级的 alternates（Next.js 合并规则），
  // 因此这里必须为每个页面生成完整的 hreflang languages，否则子页面会丢失 hreflang。
  //
  // 注意两点（2026-12-02 修正）：
  // 1. 以前把默认语种 en 直接顶替成 x-default，导致 en 页面完全没有 hreflang="en"，
  //    Google 无法把英文页对应到语言集群。现在 x-default 与 en 两个键都保留。
  // 2. 被 URL 收敛掉的语种不能再出现在 hreflang 里，否则指向的是 301 地址。
  const languages = path
    ? (() => {
        const rest = path === "/" ? "" : path
        const map: Record<string, string> = {
          "x-default": `${cfg.website}/${routing.defaultLocale}${rest}`,
        }
        for (const l of keptLocalesForPath(rest)) {
          map[l] = `${cfg.website}/${l}${rest}`
        }
        return map
      })()
    : undefined

  // 机器翻译语种（ru/ja/ko）里 GSC 零曝光的页面：noindex，避免薄翻译页继续稀释整站
  const indexable = !locale || isPathIndexable(locale, path ?? "/")

  return {
    title: fullTitle,
    description,
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: cfg.name,
      type: "website" as const,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: fullTitle,
      description,
      images: [ogImage],
    },
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
  }
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(" ")
}
