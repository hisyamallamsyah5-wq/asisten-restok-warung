// Halaman peran tanpa cookie sesi diarahkan ke /login (FE-31). Pemilik: Haykal.
// Next.js 16 memakai nama proxy.ts (dulu middleware.ts).
// Pemeriksaan sungguhan dilakukan backend (401).
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!request.cookies.has("sesi")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/kasir", "/agen/:path*", "/pengelola/:path*"] };
