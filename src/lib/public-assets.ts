/**
 * public/ 静态资源白名单（与仓库 public/ 目录一致）。
 * 扩展名放行仅限此集合，避免任意 *.ext 绕过鉴权。
 */
export const PUBLIC_STATIC_FILES: ReadonlySet<string> = new Set([
  "/manifest.webmanifest",
  "/icon.png",
  "/apple-icon.png",
]);

/** /brand/ 下仅放行单层安全文件名（禁止任何点号穿越、编码字符或路径分隔符）。 */
const BRAND_SAFE_FILENAME =
  /^[a-zA-Z0-9_-]+\.(?:png|svg|jpe?g|webp|ico|gif|woff2?)$/i;

export function isPublicStaticAsset(pathname: string): boolean {
  if (PUBLIC_STATIC_FILES.has(pathname)) {
    return true;
  }
  if (!pathname.startsWith("/brand/")) {
    return false;
  }
  const rest = pathname.slice("/brand/".length);
  return BRAND_SAFE_FILENAME.test(rest);
}
