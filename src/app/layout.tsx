import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/standard.css";
import "@fontsource/hind-siliguri/bengali-400.css";
import "@fontsource/hind-siliguri/bengali-600.css";
import "./globals.css";
import { Pwa } from "@/components/pwa";
export const metadata: Metadata = { title: { default: "ACI Learning", template: "%s · ACI Learning" }, description: "Learn. Grow. Lead. The learning and assessment platform for ACI employees.", icons: { icon: "/favicon.png", apple: "/apple-touch-icon.png" }, appleWebApp: { capable: true, title: "ACI Learning", statusBarStyle: "default" }, robots: { index: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b2347" };
export const dynamic = "force-dynamic";
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}<Pwa /></body></html>; }
