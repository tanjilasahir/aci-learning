import "server-only";
import { one } from "./db";
import { UserError } from "./auth";
const OK: Record<string, string[]> = {
  image: ["image/png", "image/jpeg", "image/webp"], video: ["video/mp4", "video/webm"],
  doc: ["application/pdf", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-powerpoint", "application/msword", "application/vnd.ms-excel", "text/csv"],
};
export const MAX_MB = Number(process.env.MAX_UPLOAD_MB || 4);
export const isFile = (f: unknown): f is File => f instanceof File && f.size > 0;
export async function saveFile(f: File, kinds: string[], visibility: "public" | "member", by: number) {
  if (f.size > MAX_MB * 1048576) throw new UserError(`That file is larger than ${MAX_MB} MB. For bigger files, paste a link instead.`);
  if (!kinds.some((k) => OK[k].includes(f.type))) throw new UserError(`That type of file is not accepted here. Use ${kinds.map((k) => ({ image: "PNG, JPG or WebP", video: "MP4 or WebM", doc: "PDF, Word, Excel or PowerPoint" })[k]).join(", ")}.`);
  return (await one("insert into files(name,mime,size,data,visibility,created_by) values($1,$2,$3,$4,$5,$6) returning id", [f.name.slice(0, 200), f.type, f.size, Buffer.from(await f.arrayBuffer()), visibility, by]))!.id as string;
}
