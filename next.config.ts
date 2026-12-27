import type { NextConfig } from "next";
const dev = process.env.NODE_ENV !== "production";
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://www.youtube.com https://s.ytimg.com`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://i.ytimg.com", "media-src 'self' blob: https:", "font-src 'self' data:", `connect-src 'self'${dev ? " ws:" : ""}`, "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join("; ");
export default {
  output: process.env.STANDALONE ? "standalone" : undefined, poweredByHeader: false, turbopack: { root: __dirname },
  serverExternalPackages: ["@electric-sql/pglite", "exceljs", "pg"],
  outputFileTracingIncludes: { "/api/**": ["./assets/**", "./public/brand/**"] },
  experimental: { serverActions: { bodySizeLimit: `${Number(process.env.MAX_UPLOAD_MB || 4) + 0.5}mb` as any } },
  headers: async () => [{ source: "/(.*)", headers: [{ key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" }, ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }])] }, { source: "/media/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] }],
} satisfies NextConfig;
