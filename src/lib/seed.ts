import { randomBytes } from "node:crypto";
import { entryActive } from "./entry-key";
import type { Q } from "./db";
import { hashPassword, tempPassword } from "./password";

export const UNITS = [
  ["agribusiness", "ACI Agribusiness", "Sales, agricultural marketing, distribution, product knowledge and field operations.", "/brand/agribusiness.png"],
  ["formulations", "ACI Formulations", "Production, quality control, technical knowledge and operational excellence.", null],
  ["logistics", "ACI Logistics", "Supply chain, inventory, merchandising, retail and distribution management.", "/brand/logistics.png"],
  ["consumer-brands", "Consumer Brands", "Brand management, marketing, sales, consumer behaviour and product development.", "/brand/consumer-brands.png"],
  ["pharmaceuticals", "ACI Pharmaceuticals", "Pharmaceutical knowledge, product training, compliance and professional development.", "/brand/pharmaceuticals.png"],
] as const;
const CATS = ["Sales & Distribution", "Marketing & Brand Management", "Leadership & Management", "Digital Skills", "Business Communication", "Finance & Excel", "Technical Training", "Professional Development"];
const A = "agribusiness", F = "formulations", L = "logistics", C = "consumer-brands", P = "pharmaceuticals", ALL = [A, F, L, C, P];
// title, category, units, one-line scope. Lessons, exams, instructors and durations are left for the Training Team.
export const COURSES: [string, string, string[], string][] = [
  ["Selling Skills", CATS[0], ALL, "Preparing for a call, understanding what the customer needs, and closing with confidence."],
  ["Behaviour Modeling", CATS[7], ALL, "Learning workplace behaviours by observing, practising and getting feedback."],
  ["ChatGPT for Productivity", CATS[3], ALL, "Using ChatGPT responsibly for everyday drafting, analysis and planning."],
  ["Leadership Skills", CATS[2], ALL, "Setting direction, coaching people and taking responsibility for a team's results."],
  ["Excel Learning", CATS[5], ALL, "Working with data in Excel: formulas, tables, charts and reports."],
  ["Fundamentals of Marketing Management", CATS[1], ALL, "The core ideas of marketing and how they fit into a company's plan."],
  ["Brand Management Essentials", CATS[1], [C, P, A], "What a brand manager does, and the tools used to look after a brand."],
  ["Strategic Brand Planning", CATS[1], [C, P], "Turning business goals into a long-term direction for a brand."],
  ["Consumer Behaviour & Insights", CATS[1], [C, L, A], "How people choose what they buy, and how to learn from it."],
  ["Market Research & Analysis", CATS[1], [C, P, A], "Asking the right question, gathering evidence and reading the results."],
  ["Digital Marketing Fundamentals", CATS[3], [C, P, L], "The main digital channels and what each is good for."],
  ["Social Media Marketing", CATS[3], [C, L], "Planning, publishing and measuring brand activity on social platforms."],
  ["Integrated Marketing Communications", CATS[1], [C, P], "Keeping one message consistent across every channel."],
  ["Marketing Campaign Development", CATS[1], [C, P, A], "Taking a campaign from brief to launch to review."],
  ["Product Management & Innovation", CATS[1], [C, F, P], "Managing a product through its life and developing new ones."],
  ["Marketing Analytics & KPIs", CATS[1], [C, P, L], "Choosing the measures that matter and acting on them."],
  ["Trade Marketing & Distribution", CATS[0], [C, L, A], "Working with trade partners so products are available and visible."],
  ["Retail & Shopper Marketing", CATS[0], [C, L], "Influencing the decision at the shelf."],
  ["Category Management", CATS[0], [C, L], "Managing a group of products as one business."],
  ["Merchandising Skills", CATS[0], [C, L, A], "Display, placement and stock presentation at the point of sale."],
  ["Pricing & Competitive Strategy", CATS[1], [C, P, A], "Setting a price with customers, costs and competitors in mind."],
  ["Customer Relationship Management", CATS[0], ALL, "Building lasting relationships with customers and trade partners."],
  ["Advertising & Creative Strategy", CATS[1], [C], "Writing a clear brief and judging creative work."],
  ["Brand Positioning & Differentiation", CATS[1], [C, P], "Deciding what a brand should stand for, and against whom."],
  ["Annual Brand Plan Development", CATS[1], [C, P, A], "Building the yearly plan: targets, activities, budget and calendar."],
];
const PATHS: [string, string, string[]][] = [
  ["Sales Executives", "From the first call to a lasting account.", ["Selling Skills", "Customer Relationship Management", "Trade Marketing & Distribution", "Merchandising Skills", "Excel Learning"]],
  ["Brand Executives", "The working knowledge of a brand team.", ["Fundamentals of Marketing Management", "Brand Management Essentials", "Consumer Behaviour & Insights", "Marketing Campaign Development"]],
  ["Marketing Executives", "Planning, running and measuring marketing activity.", ["Fundamentals of Marketing Management", "Digital Marketing Fundamentals", "Social Media Marketing", "Marketing Analytics & KPIs"]],
  ["Brand Managers", "Strategy, positioning and the annual plan.", ["Strategic Brand Planning", "Brand Positioning & Differentiation", "Pricing & Competitive Strategy", "Annual Brand Plan Development"]],
  ["Team Leaders", "A first step into leading people.", ["Behaviour Modeling", "Leadership Skills", "ChatGPT for Productivity"]],
  ["Department Managers", "Leading a function with better information.", ["Leadership Skills", "Excel Learning", "Marketing Analytics & KPIs"]],
  ["New Employees", "A common start for everyone who joins.", ["Behaviour Modeling", "Excel Learning", "ChatGPT for Productivity"]],
];
export const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const DEMO_VIDEO = "https://youtu.be/nESO_2jw98g";

type SeedQ = [string, string, string, string[], number[], string];
const Q_SELL: SeedQ[] = [
  ["single", "", "What is the main purpose of asking open questions early in a sales call?", ["To understand the customer's needs", "To fill time before presenting", "To close immediately", "To avoid discussing price"], [0], "Open questions let the customer describe the need in their own words."],
  ["truefalse", "", "An objection from a customer always means the sale is lost.", ["True", "False"], [1], "An objection often shows interest and tells you what still needs an answer."],
  ["multiple", "", "Which of these belong to preparing for a sales call? Select all that apply.", ["Reviewing past orders", "Setting an objective for the call", "Promising a discount in advance", "Checking product availability"], [0, 1, 3], "A discount should not be promised before the need is understood."],
  ["single", "A shop owner says your product is priced higher than a competitor's.", "What is the best first response?", ["Ask what they are comparing and listen", "Criticise the competitor", "Offer the lowest price at once", "End the visit"], [0], "Understand the comparison before you answer it."],
  ["single", "", "A benefit differs from a feature because it describes…", ["what the product is made of", "what the customer gains", "how it is packed", "where it is made"], [1], "Features describe the product. Benefits describe the result for the customer."],
  ["truefalse", "", "Following up after a sale is part of the selling process.", ["True", "False"], [0], "Follow-up builds the relationship and future orders."],
];
const Q_XL: SeedQ[] = [
  ["single", "", "Which function adds a range of numbers?", ["COUNT", "SUM", "MAX", "LEN"], [1], "SUM adds the values in a range."],
  ["single", "", "What does the $ sign do in the reference $A$1?", ["Formats the cell as currency", "Keeps the reference fixed when copied", "Hides the cell", "Rounds the number"], [1], "It makes the reference absolute."],
  ["truefalse", "", "A PivotTable can summarise data without writing formulas.", ["True", "False"], [0], "PivotTables group and total data for you."],
  ["multiple", "", "Which of these are chart types in Excel? Select all that apply.", ["Column", "Line", "Paragraph", "Pie"], [0, 1, 3], "Paragraph is a text setting, not a chart."],
  ["single", "", "Which symbol starts every formula?", ["#", "=", "&", "%"], [1], "Every formula starts with an equals sign."],
];

export async function seed(q: Q) {
  for (const [i, u] of UNITS.entries()) await q("insert into business_units(id,name,focus,logo,sort) values($1,$2,$3,$4,$5)", [...u, i]);
  for (const [i, c] of CATS.entries()) await q("insert into categories(name,sort) values($1,$2)", [c, i]);
  for (const [i, [t, cat, units, d]] of COURSES.entries()) {
    const [{ id }] = await q("insert into courses(slug,title,description,category_id,published,sort) values($1,$2,$3,(select id from categories where name=$4),true,$5) returning id", [slugify(t), t, d, cat, i + 1]);
    for (const u of units) await q("insert into course_units(course_id,unit_id) values($1,$2)", [id, u]);
    await q("insert into lessons(course_id,sort,title,description,video_url,is_demo) values($1,1,'Demonstration video','DEMO LESSON. Placeholder video supplied for testing. The Training Team will replace it with the real lesson.',$2,true)", [id, DEMO_VIDEO]);
  }
  for (const [i, [n, d, cs]] of PATHS.entries()) {
    const [{ id }] = await q("insert into paths(name,description,sort) values($1,$2,$3) returning id", [n, d, i]);
    for (const [k, c] of cs.entries()) await q("insert into path_courses select $1,id,$3 from courses where title=$2", [id, c, k]);
  }
  const prod = process.env.NODE_ENV === "production";
  // Without ADMIN_PASSWORD, and while the one-time entry link is open, the account starts with a password nobody knows.
  const admin = process.env.ADMIN_PASSWORD?.trim() || (prod && !process.env.DEMO_MODE ? "" : "Admin-2027") || (entryActive() ? randomBytes(32).toString("base64url") : "");
  if (!admin) throw new Error("ADMIN_PASSWORD is not set. Add it to the environment before the first start (see docs/SETUP.md).");
  await q("insert into users(staff_id,name,role,designation,department,password_hash,must_change) values('ADMIN','Platform Administrator','super_admin','Super Admin','Training & Development',$1,$2)", [await hashPassword(admin), !process.env.DEMO_MODE]);
  if (process.env.SKIP_DEMO_DATA !== "1") await seedDemo(q);
}

/** Fictional records. Every row is flagged is_demo, or belongs to a flagged user, and is removed by Settings → Remove demo data. */
async function seedDemo(q: Q) {
  // Demo accounts can only sign in when DEMO_MODE is on; otherwise they get a random password nobody knows.
  const hash = await hashPassword(process.env.DEMO_MODE === "1" ? "Demo-2027" : tempPassword() + tempPassword());
  let s = 41; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)];
  const add = async (sid: string, name: string, role: string, unit: string | null, dept: string, des: string, mgr: number | null) =>
    (await q("insert into users(staff_id,name,role,unit_id,department,designation,manager_id,password_hash,must_change,is_demo) values($1,$2,$3,$4,$5,$6,$7,$8,false,true) returning id", [sid, `${name} (DEMO)`, role, unit, dept, des, mgr, hash]))[0].id as number;
  await add("DEMO-ADMIN", "Training Team", "training_admin", null, "Training & Development", "Training Admin", null);
  const M = ["Rahim Uddin", "Salma Khatun", "Imran Hossain", "Nadia Rahman", "Kamal Ahmed"];
  const E = ["Farhana Akter", "Tareq Hasan", "Mitu Sarker", "Jahid Islam", "Rumana Begum", "Sohel Rana", "Shirin Sultana", "Arif Chowdhury", "Nusrat Jahan", "Babul Mia", "Sumaiya Islam", "Rakib Hasan", "Tania Haque", "Mehedi Hasan", "Lamia Karim", "Shafiqul Alam", "Priya Das", "Anik Roy", "Sadia Afrin", "Masud Parvez"];
  const D: Record<string, string[]> = { [A]: ["Sales", "Field Operations"], [F]: ["Production", "Quality Control"], [L]: ["Supply Chain", "Retail"], [C]: ["Brand", "Sales"], [P]: ["Medical Promotion", "Compliance"] };
  const people: { id: number; unit: string }[] = [];
  for (const [i, u] of UNITS.entries()) {
    const m = await add(`DEMO-20${i + 1}`, M[i], "manager", u[0], D[u[0]][0], "Manager", null); people.push({ id: m, unit: u[0] });
    for (let k = 0; k < 4; k++) people.push({ id: await add(`DEMO-10${String(i * 4 + k + 1).padStart(2, "0")}`, E[i * 4 + k], "employee", u[0], D[u[0]][k % 2], k % 2 ? "Officer" : "Senior Officer", m), unit: u[0] });
  }
  const exam = async (title: string, qs: SeedQ[]) => {
    const [{ id }] = await q("insert into exams(course_id,title,instructions,duration_min,pass_mark,published,is_demo) select id,$2,'DEMO EXAMINATION. Example questions for testing the system. The Training Team will replace them.',10,60,true,true from courses where title=$1 returning id", [title, `${title}: example examination (DEMO)`]);
    for (const x of qs) await q("insert into questions(exam_id,type,scenario,prompt,options,correct,explanation) values($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7)", [id, x[0], x[1], x[2], JSON.stringify(x[3]), JSON.stringify(x[4]), x[5]]);
  };
  await exam("Selling Skills", Q_SELL); await exam("Excel Learning", Q_XL);
  const courses = await q("select c.id,c.title,(select id from lessons where course_id=c.id limit 1) lesson,(select id from exams where course_id=c.id) exam,array(select unit_id from course_units where course_id=c.id) units from courses c order by sort");
  for (const [ix, p] of people.entries()) {
    const open = courses.filter((c) => c.units.includes(p.unit));
    const take = open.filter((c, i) => (i < 5 ? R() < 0.62 : R() < 0.24));
    for (const c of take) {
      if (ix === 1 && c.title === "Selling Skills") continue;
      const age = Math.floor(R() * 165) + 2, done = R() < 0.56, wait = Math.min(age, 1 + Math.floor(R() * 14));
      let pct: number | null = null, passed = done;
      if (c.exam && done) {
        const qs = await q("select id,options,correct from questions where exam_id=$1 order by id", [c.exam]); const ans: Record<string, number[]> = {}; let sc = 0;
        for (const x of qs) { const ok = R() < 0.76; ans[x.id] = ok ? x.correct : [(x.correct[0] + 1) % x.options.length]; if (ok) sc++; }
        pct = Math.round((sc / qs.length) * 100); passed = pct >= 60;
        await q("insert into attempts(exam_id,user_id,started_at,expires_at,submitted_at,paper,answers,score,total,percent,passed,consent_at) values($1,$2,now()-make_interval(days=>$3,mins=>8),now()-make_interval(days=>$3),now()-make_interval(days=>$3),$4::jsonb,$5::jsonb,$6,$7,$8,$9,now()-make_interval(days=>$3))",
          [c.exam, p.id, age - wait, JSON.stringify(qs.map((x) => ({ q: x.id, o: x.options.map((_: string, i: number) => i) }))), JSON.stringify(ans), sc, qs.length, pct, passed]);
      }
      await q("insert into enrollments(user_id,course_id,enrolled_at,completed_at,last_lesson_id,last_viewed) values($1,$2,now()-make_interval(days=>$3),case when $5 then now()-make_interval(days=>$4) end,$6,now()-make_interval(days=>$4))", [p.id, c.id, age, age - wait, passed, c.lesson]);
      const n = done ? 60 : Math.floor(R() * 40);
      await q("insert into lesson_progress(user_id,lesson_id,buckets,position,duration,completed_at,updated_at) values($1,$2,(select coalesce(array_agg(g),'{}') from generate_series(0,$3-1) g),$3*5,300,case when $4 then now()-make_interval(days=>$5) end,now()-make_interval(days=>$5))", [p.id, c.lesson, n, done, age - wait]);
      if (passed) {
        await q("insert into points(user_id,kind,ref,points,at) values($1,'course',$2,100,now()-make_interval(days=>$3)),($1,'lesson',$2,10,now()-make_interval(days=>$3))", [p.id, String(c.id), age - wait]);
        await q("insert into certificates(code,user_id,course_id,percent,issued_at) values($1,$2,$3,$4,now()-make_interval(days=>$5))", [`ACI-DEMO-${String(p.id).padStart(3, "0")}${String(c.id).padStart(3, "0")}`, p.id, c.id, pct, age - wait]);
      }
    }
  }
  await q("insert into announcements(unit_id,title,body,is_demo) values(null,'Welcome to ACI Learning (DEMO)','This is a sample announcement. The Training Team can post to one business unit or to all five.',true)");
  for (const u of UNITS) await q("insert into announcements(unit_id,title,body,is_demo) values($1,$2,'Sample unit announcement. Replace it from the Training Team dashboard.',true)", [u[0], `${u[1]}: learning update (DEMO)`]);
  await q("insert into events(title,kind,starts_at,ends_at,place,details,unit_id,is_demo) values('Selling Skills workshop (DEMO)','Workshop',date_trunc('hour',now())+interval '5 days',date_trunc('hour',now())+interval '5 days 3 hours','Training room','Sample session.',null,true),('Brand planning webinar (DEMO)','Webinar',date_trunc('hour',now())+interval '11 days',date_trunc('hour',now())+interval '11 days 1 hour','Online','Sample session.','consumer-brands',true),('Selling Skills examination window (DEMO)','Examination',date_trunc('hour',now())+interval '19 days',null,'Online','Sample session.',null,true)");
  await q("update course_units set mandatory=true, due_date=current_date+21 where course_id in(select id from courses where title in('Behaviour Modeling','Selling Skills'))");
}
