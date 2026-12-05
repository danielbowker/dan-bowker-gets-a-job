/* Sample data and stand-in connectors for the public demo of the HQ.
   Loaded only by the public page, before hq.js. Nothing here reaches Gmail, Calendar or Claude,
   and changes last until the page is reloaded. */
(function () {
"use strict";
const pad = n => String(n).padStart(2, "0");
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const JOBS = {
  northwind: { company: "Northwind Analytics", role: "Senior Implementation Consultant", stage: "interview", appliedDate: day(-12), added: day(-13), replied: true, hadBattle: true, battleDate: day(-2), lastContact: day(-2), nextDate: day(4), nextNote: "Panel interview, 10 a.m. MT. Prep notes are in the Overview doc.", salary: "$140,000-$165,000" },
  bluebird: { company: "Bluebird Labs", role: "Technical Account Manager", stage: "applied", appliedDate: day(-3), added: day(-4), salary: "$135,000-$155,000" },
  juniper: { company: "Juniper Cloud", role: "Onboarding Manager", stage: "applied", appliedDate: day(0), added: day(0), note: "Pay not posted." },
  quartz: { company: "Quartz Robotics", role: "Implementation Architect", stage: "applied", appliedDate: day(-9), added: day(-10) },
  orchard: { company: "Orchard Learning", role: "Technical Customer Success Manager", stage: "applied", appliedDate: day(-8), added: day(-9) },
  alder: { company: "Alder Payments", role: "Customer Success Engineer", stage: "applied", appliedDate: day(-10), added: day(-11), replied: true, lastContact: day(-6), note: "Recruiter screen requested." },
  kestrel: { company: "Kestrel Security", role: "Technical Account Manager", stage: "applied", appliedDate: day(-17), added: day(-18), replied: true, lastContact: day(-11) },
  cobalt: { company: "Cobalt Health", role: "Technical Customer Success Manager", stage: "lastlife", appliedDate: day(-16), added: day(-17), lastLife: { date: day(-3), from: "applied", name: "Riley Chen", title: "Recruiter", email: "riley@cobalt.example", channels: ["email", "linkedin"], profile: "", slots: [] } },
  ridgeline: { company: "Ridgeline Software", role: "Implementation Manager", stage: "lastlife", appliedDate: day(-22), added: day(-23), lastLife: { date: day(-8), from: "applied", name: "Jordan Park", title: "Head of Professional Services", email: "", channels: ["linkedin"], profile: "", slots: [] } },
  harbor: { company: "Harbor Learning", role: "Implementation Architect", stage: "closed", appliedDate: day(-20), added: day(-21), replied: true, hadBattle: true, battleDate: day(-12), closedDate: day(-5), rejected: { date: day(-5), note: "They went with another candidate", from: "interview" } },
  birch: { company: "Birch Logistics", role: "Onboarding Specialist", stage: "closed", appliedDate: day(-24), added: day(-25), closedDate: day(-14), rejected: { date: day(-14), note: "The role closed", from: "applied" } },
  pinecrest: { company: "Pinecrest Media", role: "Solutions Consultant", stage: "scouting", added: day(-1), found: day(-1), url: "https://jobs.example.com/pinecrest/solutions-consultant", salary: "$130,000-$150,000", location: "Remote, US", fit: "Customer-facing implementation work on a content platform. Strong match for rollout and training; light on presales.", flags: ["Base may start under my $135K floor"], rec: { call: "yours", why: "Good role match, but the range may start under the pay floor. Worth it only if base lands at $135K or more." } },
  lumen: { company: "Lumenworks", role: "Technical Account Manager", stage: "scouting", added: day(-2), found: day(-2), url: "https://jobs.example.com/lumenworks/tam", salary: "$140,000-$160,000", location: "Remote, US", fit: "Owns technical health for 15 enterprise accounts. Matches my seven-account Gainsight work and integration troubleshooting.", flags: ["Travel up to 20%"], rec: { call: "apply", why: "Core TAM role, pay above the floor and travel under the 30% limit." },
    package: { state: "ready", requested: day(-1), applyUrl: "https://jobs.example.com/lumenworks/tam/apply", overview: "", resume: { name: "Dan_Bowker_Lumenworks_Resume.pdf" }, cover: { name: "Dan_Bowker_Lumenworks_Cover_Letter.pdf" },
      checks: ["Confirm you've used their API before claiming it", "Pay expectation is your call"],
      answers: [
        { q: "Why are you interested in this role?", a: "I like being the person who knows how a customer's setup really works. At Gainsight I was the technical lead for about seven enterprise customers at once, and the best part was turning a messy environment into one their team actually used." },
        { q: "Describe a time you turned around an at-risk account.", a: "One customer had used the platform for a year mostly to log emails. I assessed what was getting in the way, rebuilt it around their daily priorities, tested it with their champions, and the relaunch reached every intended user. They bought more services afterward." },
        { q: "Are you authorized to work in the US?", a: "Yes.", mine: "Confirm before you submit." },
        { q: "Desired salary", a: "Open to the posted range.", mine: "Your number, your call." }
      ], requests: [] } },
  aspen: { company: "Aspen Analytics", role: "Implementation Consultant", stage: "scouting", added: day(0), found: day(0), url: "https://jobs.example.com/aspen/implementation", salary: "$135,000-$150,000", location: "Hybrid, Lehi, UT", fit: "Leads onboarding for mid-market customers, from kickoff to go-live. Close match to my onboarding years.", flags: [], rec: { call: "apply", why: "Onboarding role close to home with pay at or above the floor." } },
  mesa: { company: "Mesa Data", role: "Customer Success Engineer", stage: "dodged", added: day(-6), dodge: { date: day(-6), reason: "50% travel, over my 30% limit.", by: "the daily search", from: "scouting" } },
  summit: { company: "Summit Staffing", role: "Customer Success Manager", stage: "dodged", added: day(-4), dodge: { date: day(-4), reason: "Staffing agency with an unnamed employer. I only apply to direct employers.", by: "the daily search", from: "scouting" } }
};
let subs = [];
const snap = () => ({ metadata: { fromCache: false }, docs: Object.keys(JOBS).map(id => ({ id, data: () => JSON.parse(JSON.stringify(JOBS[id])) })) });
const emit = () => setTimeout(() => subs.forEach(cb => cb(snap())), 0);
const col = {
  onSnapshot(cb) { subs.push(cb); setTimeout(() => cb(snap()), 30); return () => { subs = subs.filter(x => x !== cb); }; },
  doc(id) { const key = id || "demo" + Date.now(); return { set: async b => { JOBS[key] = JSON.parse(JSON.stringify(b)); emit(); }, delete: async () => { delete JOBS[key]; emit(); } }; }
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const iso = (n, h) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const THREADS = {
  "t-orchard": [{ id: "m1", sender: "Sam Ortiz <sam@orchard.example>", date: iso(-1, 10), subject: "Your application at Orchard Learning", plaintextBody: "Hi Dan, thanks for applying. I'd like to set up a 30 minute call next week to talk about the role. What times work for you?", labelIds: ["INBOX"] }],
  r1: [{ id: "r1m", sender: "Talent Team <jobs.opportunity@freemail.example>", date: iso(-1, 9), subject: "Exciting remote role, reply today", plaintextBody: "Your profile is a great fit. Pay is $95/hour. Please move to WhatsApp for the interview and send your ID to start onboarding.", labelIds: ["INBOX"], addressDisplayNames: [{ emailAddress: "jobs.opportunity@freemail.example", displayName: "Talent Team" }] }],
  r2: [{ id: "r2m", sender: "Alex Rivera <alex@talentbridge.example>", date: iso(-2, 14), subject: "Opportunity with one of my clients", plaintextBody: "Hi Dan, I'm working with multiple clients looking for customer success leaders. Would you be open to a quick call?", labelIds: ["INBOX"], addressDisplayNames: [{ emailAddress: "alex@talentbridge.example", displayName: "Alex Rivera" }] }],
  r3: [{ id: "r3m", sender: "Priya Shah <priya@lumenworks.example>", date: iso(-3, 11), subject: "Technical Account Manager at Lumenworks", plaintextBody: "Hi Dan, I'm the recruiter for our Technical Account Manager team. Here's the full job description and pay range. Would you like to apply?", labelIds: ["INBOX"], addressDisplayNames: [{ emailAddress: "priya@lumenworks.example", displayName: "Priya Shah" }] }]
};
const mcp = {
  async callTool(server, tool, input) {
    await wait(350);
    if (tool === "search_threads") {
      const q = String(input.query || "");
      if (q.includes("in:inbox newer_than:7d")) return { payload: { threads: [{ id: "r1" }, { id: "r2" }, { id: "r3" }] } };
      if (q.includes("Orchard")) return { payload: { threads: [{ id: "t-orchard" }] } };
      return { payload: { threads: [] } };
    }
    if (tool === "get_thread") return { payload: { messages: THREADS[input.threadId] || [] } };
    if (tool === "list_events") return { payload: { events: [{ start: { dateTime: iso(2, 11) }, end: { dateTime: iso(2, 12) } }, { start: { dateTime: iso(3, 9) }, end: { dateTime: iso(3, 10) } }] } };
    if (tool === "create_draft") return { payload: {} };
    throw { code: "tool_error" };
  }
};
const items = p => { const line = String(p).trim().split("\n").pop(); try { return JSON.parse(line); } catch (_) { return []; } };
const sample = {
  async json(p) {
    await wait(700);
    const list = items(p);
    if (p.includes("You check a job seeker's email")) return list.map(it => /Orchard/.test(it.company)
      ? { id: it.id, status: "heard", message: 1, summary: "The recruiter asked to set up a 30 minute call next week." }
      : { id: it.id, status: "nothing", message: null, summary: "" });
    if (p.includes("You screen a job seeker's email")) return list.map(it => {
      const s = it.subject || "";
      if (/remote role/i.test(s)) return { id: it.id, type: "scam", first_name: "", reason: "Free email address, asks for ID and to move to WhatsApp." };
      if (/clients/i.test(s)) return { id: it.id, type: "vague", first_name: "Alex", reason: "No company, title or pay; mentions multiple clients." };
      return { id: it.id, type: "real", first_name: "Priya", reason: "Named company, full job description and a company email." };
    });
    return [];
  }
};
/* Crafting Bench stand-in: a queued package "builds" in a few seconds. */
function onQueue(id) {
  const j = JOBS[id]; if (!j || !j.package) return;
  const later = (ms, fn) => setTimeout(() => { if (JOBS[id]) { fn(JOBS[id]); emit(); } }, ms);
  if (j.package.state === "queued") {
    later(2500, x => { x.package.state = "building"; });
    later(6000, x => { const co = x.company.replace(/\W+/g, "_");
      Object.assign(x.package, { state: "ready", applyUrl: x.url ? x.url + "/apply" : "", resume: { name: "Dan_Bowker_" + co + "_Resume.pdf" }, cover: { name: "Dan_Bowker_" + co + "_Cover_Letter.pdf" },
        checks: ["One requirement needs your confirmation"],
        answers: [{ q: "Why " + x.company + "?", a: "Their customers need onboarding that sticks, and that's the work I like most: figuring out what a team needs, building it, and teaching them to run it." },
                  { q: "Desired salary", a: "Open to the posted range.", mine: "Your number, your call." }] }); });
  } else if (j.package.state === "changes") {
    later(4000, x => { x.package.state = "ready"; x.package.requests = (x.package.requests || []).map(r => r.state === "done" ? r : Object.assign({}, r, { state: "done", note: "updated" })); });
  }
}
/* 1-Up people finder stand-in: a queued job "researches" in a few seconds and comes back with one made-up person. */
const looking = {};
function onLife(id) {
  const j = JOBS[id]; if (!j || !j.lifeFind || j.lifeFind.state !== "queued" || looking[id]) return;
  looking[id] = true;
  const later = (ms, fn) => setTimeout(() => { if (JOBS[id] && JOBS[id].lifeFind) { fn(JOBS[id]); emit(); } }, ms);
  later(2000, x => { x.lifeFind.state = "searching"; });
  later(5500, x => { looking[id] = false; const dom = x.company.toLowerCase().replace(/\W+/g, "") + ".example";
    Object.assign(x.lifeFind, { state: "ready", done: day(0),
      people: [
        { name: "Morgan Lee", title: "Senior Technical Recruiter", confidence: "high",
          why: "Recruits for the post-sales team and posted this opening.", profile: "", sources: [{ label: "Company careers page", url: "https://" + dom + "/careers" }] }],
      liNote: "Hey Morgan, I applied for the " + x.role + " role on " + x.appliedDate + ". I led technical delivery for about seven enterprise customers at once. Open to a quick chat? Would love to connect.",
      note: "Demo: this person is made up." }); });
}
window.HQ_DEMO = { db: { collection: () => col }, mcp, sample, onQueue, onLife };
})();
