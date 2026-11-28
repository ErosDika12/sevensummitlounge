import { NextResponse, type NextRequest } from "next/server";

/**
 * Albanian is the default language and lives at "/" (internally /sq/...).
 * English lives at "/en/...". "/sq/..." redirects to the clean URL.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/sq" || pathname.startsWith("/sq/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/en" || pathname.startsWith("/en/")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/sq${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    "/((?!api|admin|_next|uploads|favicon.ico|icon.svg|apple-icon.png|apple-touch-icon.png|site.webmanifest|manifest.webmanifest|robots.txt|sitemap.xml|opengraph-image|og|.*\\.[a-z0-9]+$).*)",
  ],
};
