export type Video = { kind: "youtube"; id: string } | { kind: "file"; src: string } | { kind: "frame"; src: string } | null;
export function parseVideo(url: string): Video {
  let u: URL; try { u = new URL(url, "https://local.invalid"); } catch { return null; }
  if (!url) return null;
  if (u.hostname === "local.invalid") return url.startsWith("/files/") ? { kind: "file", src: url } : null;
  if (u.protocol !== "https:") return null;
  const h = u.hostname.replace(/^www\.|^m\./, "");
  if (h === "youtu.be" || h === "youtube.com" || h === "youtube-nocookie.com") { const id = h === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v") ?? u.pathname.split("/").pop() ?? ""; return /^[\w-]{11}$/.test(id) ? { kind: "youtube", id } : null; }
  const vm = h === "vimeo.com" && u.pathname.match(/^\/(\d+)(?:\/(\w+))?/); if (vm) return { kind: "frame", src: `https://player.vimeo.com/video/${vm[1]}${vm[2] ? `?h=${vm[2]}` : ""}` };
  if (h === "player.vimeo.com") return { kind: "frame", src: u.toString() };
  return /\.(mp4|webm|m4v)$/i.test(u.pathname) ? { kind: "file", src: u.toString() } : null;
}
