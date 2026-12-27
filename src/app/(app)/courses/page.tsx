import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { listCourses } from "@/lib/learning";
import { CourseCard, Empty, Head, Pager } from "@/components/ui";
import { Filters } from "@/components/form";
export const metadata = { title: "Courses" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireUser(), p = await searchParams, r = await listCourses(u, { ...p, page: Number(p.page) || 1 }), cats = await q("select name from categories order by sort,name");
  return <><Head title="Courses" text={`${r.total} ${r.total === 1 ? "course" : "courses"}`} /><Filters><div className="min-w-56 flex-1"><label className="label" htmlFor="q">Search</label><input id="q" name="q" type="search" className="field" defaultValue={p.q} placeholder="Course name or topic" /></div><div className="w-[calc(50%-6px)] sm:w-64"><label className="label" htmlFor="category">Category</label><select id="category" name="category" className="field" defaultValue={p.category}><option value="">All categories</option>{cats.map((c) => <option key={c.name}>{c.name}</option>)}</select></div><div className="w-[calc(50%-6px)] sm:w-48"><label className="label" htmlFor="mine">Show</label><select id="mine" name="mine" className="field" defaultValue={p.mine}><option value="">All courses</option><option value="mandatory">Mandatory</option><option value="active">In progress</option><option value="done">Completed</option><option value="new">Not started</option></select></div></Filters>
    {r.rows.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{r.rows.map((c) => <CourseCard key={c.id} c={c} />)}</div> : <Empty title="No courses match">Try a different word or clear the filters.</Empty>}<Pager page={r.page} pages={r.pages} params={p} path="/courses" /></>;
}
