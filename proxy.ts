import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import createIntlMiddleware from "next-intl/middleware"
import { routing } from "./i18n/routing"
import {
  isPathKept,
  resolveBlogTarget,
  stripLocale,
} from "./lib/seo/consolidation"

const intlMiddleware = createIntlMiddleware(routing)

// 已下线的语种（2026-12-17）：整体移除。旧地址返回 410 而不是 301——
// 零曝光的机器翻译页不值得把权重导到英文站，也不该让 Google 继续抓取。
const REMOVED_LOCALES = ["vi", "th"] as const

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // ── API 路由统一放行（询盘表单、埋点） ──
  if (pathname.startsWith("/api/")) {
    return NextResponse.next()
  }

  // ── 已下线语种：返回 410 Gone ──
  if (REMOVED_LOCALES.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) {
    return new NextResponse(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>410 Gone</title></head><body><p>This language version has been permanently removed. Visit <a href="https://hhseal.cn/en">https://hhseal.cn/en</a>.</p></body></html>`,
      { status: 410, headers: { "content-type": "text/html; charset=utf-8" } }
    )
  }

  // ── 缺少语种前缀的旧地址：用 301 永久重定向到默认语种 ──
  // 之前交给 next-intl 处理会返回 307（临时），Google 不传递权重，
  // 旧 URL 会一直留在索引里跟规范 URL 抢排名（GSC「网页会自动重定向」29 条）。
  const hasLocalePrefix = routing.locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  )
  if (!hasLocalePrefix) {
    const url = request.nextUrl.clone()
    url.pathname = `/${routing.defaultLocale}${pathname === "/" ? "" : pathname}`
    return NextResponse.redirect(url, 301)
  }

  // ── 博客收敛：把零搜索意图的博客页 301 掉 ──
  // 背景见 lib/seo/consolidation.ts：博客 1,001 页占全站 66%，
  // 是 URL 稀释的主因。小语种不保留博客，en/zh 只保留 29 篇白名单。
  const activeLocale = routing.locales.find(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  )
  if (activeLocale) {
    const rest = stripLocale(pathname, activeLocale)
    if (!isPathKept(activeLocale, rest)) {
      const url = request.nextUrl.clone()
      url.pathname = resolveBlogTarget(rest)
      url.search = ""
      return NextResponse.redirect(url, 301)
    }
  }

  // ── 其余路由：i18n（语种识别、cookie、重定向） ──
  return intlMiddleware(request)
}

export const config = {
  matcher: [
    // Match all routes except Next.js internals and static files with extensions
    "/((?!_next|_vercel|favicon.ico|.*\\..*).*)",
  ],
}
