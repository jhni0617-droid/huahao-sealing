import { defineRouting } from "next-intl/routing"
import { createNavigation } from "next-intl/navigation"

export const routing = defineRouting({
  // 2026-12-17：vi / th 两个语种整体下线（proxy.ts 对旧地址返回 410）
  locales: ["en", "zh", "ru", "ja", "ko"],
  defaultLocale: "en",
  localePrefix: "always",
  localeDetection: false,
  // 页面和站点地图已按实际保留的语种生成 hreflang，避免响应头再列出已重定向的版本。
  alternateLinks: false,
})

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)
