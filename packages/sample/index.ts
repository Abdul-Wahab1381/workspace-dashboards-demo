/*
  Demo data for the Workspace analytics dashboards (two example school networks).
  Everything here is generated: districts are real Punjab district names, but schools, users and numbers are made up.
  The numbers are deterministic (same on every run) and always run up to yesterday.
*/

export type Profile = {
  key: string;
  seed: string;
  /** Target number of licensed accounts across all districts. */
  licensed: number;
  schools: number;
  /** First day of data (YYYY-MM-DD). */
  start: string;
  /** Overall adoption strength (0.6 = weaker rollout, 1.2 = stronger). */
  adoption: number;
  districts: string[];
};

export const PUNJAB_DISTRICTS = [
  'Attock', 'Bahawalnagar', 'Bahawalpur', 'Bhakkar', 'Chakwal', 'Chiniot', 'Dera Ghazi Khan', 'Faisalabad', 'Gujranwala', 'Gujrat',
  'Hafizabad', 'Jhang', 'Jhelum', 'Kasur', 'Khanewal', 'Khushab', 'Lahore', 'Layyah', 'Lodhran', 'Mandi Bahauddin', 'Mianwali',
  'Multan', 'Muzaffargarh', 'Nankana Sahib', 'Narowal', 'Okara', 'Pakpattan', 'Rahim Yar Khan', 'Rajanpur', 'Rawalpindi', 'Sahiwal',
  'Sargodha', 'Sheikhupura', 'Sialkot', 'Toba Tek Singh', 'Vehari',
];

/* ------------------------------------------------------------------ random + dates */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: string): () => number {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const DAY = 86_400_000;
const toMs = (s: string) => Date.parse(s + 'T00:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
function yesterdayMs() {
  const n = new Date();
  return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()) - DAY;
}

/* ------------------------------------------------------------------ app catalogue */
type SlugDef = [slug: string, perActiveUserDay: number, facultyShare: number];
export const APP_DEFS: Record<string, { appName: string; rate: number; tau: number; slugs: SlugDef[] }> = {
  gmail: { appName: 'Gmail', rate: 0.6, tau: 6, slugs: [['sent_emails', 2.4, 0.5], ['received_emails', 5.5, 0.5]] },
  drive: { appName: 'Drive', rate: 0.5, tau: 8, slugs: [['files_added', 1.2, 0.5], ['edits', 2.5, 0.5], ['views', 4, 0.5], ['downloads', 0.6, 0.4], ['external_shares', 0.15, 0.7], ['internal_shares', 0.5, 0.6], ['other_permission_changes', 0.1, 0.7]] },
  calendar: { appName: 'Calendar', rate: 0.36, tau: 9, slugs: [['calendars_created', 0.08, 0.6], ['calendar_shares', 0.15, 0.7], ['timezone_changes', 0.02, 0.5], ['renamed', 0.03, 0.5], ['deleted', 0.04, 0.5], ['other', 0.6, 0.5]] },
  classroom: { appName: 'Classroom', rate: 0.44, tau: 7, slugs: [['classrooms_created', 0.03, 0.95], ['classrooms_archived_deleted', 0.01, 0.95], ['assignments_created_published', 0.15, 0.93], ['announcements', 0.2, 0.93], ['grading_activity', 0.6, 0.93], ['submission_comments', 0.5, 0.6], ['enrollments', 0.1, 0.8], ['course_settings', 0.08, 0.93]] },
  meet: { appName: 'Meet', rate: 0.24, tau: 10, slugs: [['calls_ended', 0.5, 0.5], ['in_meeting_chat', 1.1, 0.4], ['reactions_hand_raises', 0.9, 0.4], ['presentations', 0.15, 0.7], ['captions_translation', 0.2, 0.4], ['invitations_ringing', 0.6, 0.5], ['recording_streaming', 0.08, 0.8], ['polls_qa', 0.1, 0.7]] },
  gemini: { appName: 'Gemini For Workspace', rate: 0.14, tau: 12, slugs: [['gemini_chat', 2.2, 0.62], ['docs', 0.6, 0.62], ['slides', 0.3, 0.62], ['forms', 0.15, 0.7], ['classroom', 0.25, 0.7], ['vids', 0.1, 0.6], ['gmail', 0.4, 0.62], ['workflows', 0.05, 0.7]] },
  forms: { appName: 'Google Forms', rate: 0.1, tau: 14, slugs: [['forms_created', 0.1, 0.9], ['edits', 0.4, 0.85], ['deleted', 0.02, 0.8], ['views', 0.8, 0.5], ['published', 0.05, 0.9], ['sharing', 0.12, 0.85]] },
  readalong: { appName: 'Read Along', rate: 0.32, tau: 9, slugs: [['pages_turned', 40, 0.08], ['books_opened', 3, 0.08], ['books_closed', 3, 0.08], ['attachment_books_opened', 1.2, 0.08]] },
  content_type: { appName: 'Drive', rate: 0.5, tau: 8, slugs: [['google_docs', 3, 0.5], ['google_sheets', 1, 0.55], ['google_slides', 1.2, 0.5], ['google_forms', 0.4, 0.7], ['google_sites', 0.1, 0.6], ['google_drawings', 0.1, 0.5], ['pdfs', 2, 0.5], ['folders', 0.5, 0.5], ['jpeg_images', 1, 0.45], ['png_images', 0.8, 0.45], ['ms_word', 0.3, 0.5], ['ms_excel', 0.2, 0.55], ['ms_powerpoint', 0.2, 0.5], ['mp4_videos', 0.4, 0.4], ['other_videos', 0.1, 0.4], ['text_files', 0.1, 0.5], ['html_files', 0.05, 0.5], ['shortcuts', 0.1, 0.5], ['other', 0.3, 0.5]] },
};
/** Apps shown on the main cards (name -> adoption rate). */
const CARD_APPS: [string, number, number][] = [
  ['Gmail', 0.6, 6], ['Drive', 0.5, 8], ['Calendar', 0.36, 9], ['Classroom', 0.44, 7], ['Meet', 0.24, 10],
  ['Chat', 0.2, 10], ['Gemini For Workspace', 0.14, 12], ['Read Along', 0.32, 9], ['Google Forms', 0.1, 14],
];
const RECORD_TYPES: [string, number][] = [
  ['gmail', 0.6], ['drive', 0.5], ['classroom', 0.44], ['calendar', 0.36], ['docs', 0.3], ['meet', 0.24], ['chat', 0.2], ['gemini_in_workspace_apps', 0.14],
];
const ROLES = ['Student', 'Faculty', 'Unknown'] as const;
/** Read Along, Classroom and Content Type call the third role 'Unmatched'. */
const UNMATCHED_APPS = new Set(['readalong', 'classroom', 'content_type']);

/* ------------------------------------------------------------------ world */
type School = { name: string; di: number; weight: number; students: number; faculty: number; loginRate: number };

export type World = {
  p: Profile;
  D: number;
  startMs: number;
  dates: string[];
  districts: string[];
  schools: School[];
  schoolsByDistrict: number[][];
  /** per district, per day */
  licensed: Float64Array[];
  ever: Float64Array[];
  students: Float64Array[];
  faculty: Float64Array[];
  /** per district: final number of schools */
  totalSchools: number[];
  /** per day factor for activity (weekends, school holidays) */
  dayFactor: Float64Array;
  /** per district strength multiplier */
  strength: number[];
  actives: Map<string, Float64Array[]>; // app key -> per district daily active users
};

const worlds = new Map<string, World>();

const SCHOOL_PREFIX = ['Government High School', 'Government Girls High School', 'Government Boys Elementary School', 'Government Girls Elementary School', 'Government Higher Secondary School', 'Government Model School', 'Government Primary School'];
const PLACES = ['Chak 12', 'Chak 45', 'Model Town', 'Satellite Town', 'Gulshan', 'Cantt', 'City', 'Rail Bazar', 'Mohallah Islamabad', 'Jinnah Colony', 'Allama Iqbal Town', 'Kot Rehmat', 'Basti Malook', 'Dera Adda', 'Bhatta Chowk', 'Sadar', 'Civil Lines', 'Green Town', 'Kamalia Road', 'Railway Road', 'Fateh Pur', 'Shahkot', 'Mian Channu Road', 'Thatta Nau', 'Ahmadpur', 'Chowk Azam', 'Jamal Pur', 'Pind Dadan', 'Noor Pur', 'Ghazi Abad'];

export function getWorld(p: Profile): World {
  const cacheKey = `${p.key}:${p.seed}:${iso(yesterdayMs())}`;
  const hit = worlds.get(cacheKey);
  if (hit) return hit;

  const startMs = toMs(p.start);
  const D = Math.max(30, Math.round((yesterdayMs() - startMs) / DAY) + 1);
  const dates = Array.from({ length: D }, (_, i) => iso(startMs + i * DAY));
  const r0 = rng(`${p.seed}-districts`);
  const districts = p.districts;
  const strength = districts.map(() => 0.55 + r0() * 0.9);
  const dWeight = districts.map((d) => (d === 'Lahore' || d === 'Faisalabad' || d === 'Rawalpindi' ? 2.2 : d === 'Multan' || d === 'Gujranwala' ? 1.8 : 0.6 + r0() * 1.1));
  const wSum = dWeight.reduce((a, b) => a + b, 0);

  // schools
  const schools: School[] = [];
  const schoolsByDistrict: number[][] = districts.map(() => []);
  const usedEmis = new Set<string>();
  districts.forEach((d, di) => {
    const n = Math.max(4, Math.round((dWeight[di] / wSum) * p.schools));
    const r = rng(`${p.seed}-schools-${d}`);
    const base = 35000000 + di * 120000;
    for (let i = 0; i < n; i++) {
      let emis = String(base + Math.floor(r() * 99000));
      while (usedEmis.has(emis)) emis = String(base + Math.floor(r() * 99000));
      usedEmis.add(emis);
      const name = `${emis}-${SCHOOL_PREFIX[Math.floor(r() * SCHOOL_PREFIX.length)]} ${PLACES[Math.floor(r() * PLACES.length)]} ${d.split(' ')[0]}`;
      const size = 60 + Math.pow(r(), 1.6) * 520;
      const students = Math.round(size * 0.88);
      schools.push({ name, di, weight: size, students, faculty: Math.max(3, Math.round(size * 0.12)), loginRate: 0.35 + r() * 0.6 });
      schoolsByDistrict[di].push(schools.length - 1);
    }
  });
  // scale so total licensed matches the profile
  const rawTotal = schools.reduce((a, s) => a + s.students + s.faculty, 0);
  const k = p.licensed / rawTotal;
  for (const s of schools) {
    s.students = Math.max(20, Math.round(s.students * k));
    s.faculty = Math.max(2, Math.round(s.faculty * k));
    s.weight = s.students + s.faculty;
  }

  // daily series per district
  const licensed: Float64Array[] = [], ever: Float64Array[] = [], students: Float64Array[] = [], faculty: Float64Array[] = [];
  districts.forEach((_, di) => {
    const L = new Float64Array(D), E = new Float64Array(D), S = new Float64Array(D), F = new Float64Array(D);
    const finalS = schoolsByDistrict[di].reduce((a, i) => a + schools[i].students, 0);
    const finalF = schoolsByDistrict[di].reduce((a, i) => a + schools[i].faculty, 0);
    const r = rng(`${p.seed}-series-${di}`);
    const rollout = 0.2 + r() * 0.5;            // share of accounts provisioned on day 0
    const speed = 0.006 + r() * 0.01;           // adoption speed
    const ceiling = Math.min(0.93, 0.3 + 0.38 * strength[di] * p.adoption * (0.8 + r() * 0.4));
    let prev = 0;
    for (let t = 0; t < D; t++) {
      const prov = rollout + (1 - rollout) * (1 - Math.exp(-t / (D * 0.45)));
      S[t] = Math.round(finalS * prov);
      F[t] = Math.round(finalF * Math.min(1, prov + 0.05));
      L[t] = S[t] + F[t];
      const raw = L[t] * ceiling * (1 - Math.exp(-speed * (t + 12)));
      prev = Math.max(prev, Math.round(raw + (r() - 0.5) * 2));
      E[t] = Math.min(L[t], prev);
    }
    licensed.push(L); ever.push(E); students.push(S); faculty.push(F);
  });

  // activity factor per day: weekend dip + summer vacation (Jun-Aug) + short winter break
  const dayFactor = new Float64Array(D);
  const rd = rng(`${p.seed}-days`);
  for (let t = 0; t < D; t++) {
    const d = new Date(startMs + t * DAY);
    const dow = d.getUTCDay();
    const m = d.getUTCMonth() + 1, day = d.getUTCDate();
    let f = dow === 0 ? 0.22 : dow === 6 ? 0.5 : 1;
    if (m >= 6 && m <= 8) f *= 0.3;
    else if (m === 12 && day > 24) f *= 0.5;
    else if (m === 1 && day < 6) f *= 0.6;
    dayFactor[t] = f * (0.92 + rd() * 0.16);
  }

  const world: World = {
    p, D, startMs, dates, districts, schools, schoolsByDistrict, licensed, ever, students, faculty,
    totalSchools: schoolsByDistrict.map((s) => s.length), dayFactor, strength, actives: new Map(),
  };
  worlds.set(cacheKey, world);
  return world;
}

/** Daily active users per district for one app (cached). */
function activeSeries(w: World, appKey: string, rate: number): Float64Array[] {
  const key = `${appKey}:${rate}`;
  const hit = w.actives.get(key);
  if (hit) return hit;
  const out = w.districts.map((_, di) => {
    const a = new Float64Array(w.D);
    const r = rng(`${w.p.seed}-act-${key}-${di}`);
    const mult = 0.7 + w.strength[di] * 0.35;
    for (let t = 0; t < w.D; t++) {
      // share of logged-in users active on a school day, around rate * 0.45
      a[t] = Math.max(0, Math.round(w.ever[di][t] * rate * 0.45 * mult * w.dayFactor[t] * (0.9 + r() * 0.2)));
    }
    return a;
  });
  w.actives.set(key, out);
  return out;
}

/* ------------------------------------------------------------------ helpers */
export type Params = { start: string; end: string; districts: string[] };
const clampIdx = (w: World, s: string, e: string): [number, number] => {
  let a = Math.round((toMs(s) - w.startMs) / DAY);
  let b = Math.round((toMs(e) - w.startMs) / DAY);
  a = Math.max(0, Math.min(w.D - 1, a)); b = Math.max(0, Math.min(w.D - 1, b));
  return a <= b ? [a, b] : [b, a];
};
const selDistricts = (w: World, ds: string[]) => (ds.length ? w.districts.map((d, i) => (ds.includes(d) ? i : -1)).filter((i) => i >= 0) : w.districts.map((_, i) => i));
const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/** Distinct users active in a period (monotone in period length, never above users who ever logged in). */
function distinctActive(w: World, appKey: string, rate: number, tau: number, di: number, a: number, b: number): number {
  const days = b - a + 1;
  const ev = w.ever[di][b];
  const avgSchoolDay = (() => {
    const series = activeSeries(w, appKey, rate)[di];
    let s = 0, n = 0;
    for (let t = a; t <= b; t++) if (w.dayFactor[t] > 0.6) { s += series[t]; n++; }
    return n ? s / n : series[b];
  })();
  const reach = ev * Math.min(0.97, rate * 1.25) * (1 - Math.exp(-days / tau));
  return Math.round(Math.min(ev, Math.max(avgSchoolDay, reach)));
}

/* ------------------------------------------------------------------ main data route */
export function dashboardData(p: Profile, params: Params) {
  const w = getWorld(p);
  const [a, b] = clampIdx(w, params.start, params.end);
  const sel = selDistricts(w, params.districts);
  const last = w.D - 1;

  const trend = w.dates.map((date, t) => {
    let L = 0, E = 0;
    for (let di = 0; di < w.districts.length; di++) { L += w.licensed[di][t]; E += w.ever[di][t]; }
    return { date, total_licensed: L, ever_logged_in: E, users_2sv_enrolled: Math.round(E * (0.06 + 0.1 * (t / w.D))), users_weak_password: Math.round(E * (0.11 - 0.05 * (t / w.D))) };
  });

  const districtTrend: any[] = [];
  for (let t = 0; t < w.D; t++) {
    for (let di = 0; di < w.districts.length; di++) {
      districtTrend.push({
        date: w.dates[t], district: w.districts[di], total_licensed: w.licensed[di][t], ever_logged_in: w.ever[di][t],
        num_students: w.students[di][t], num_faculty: w.faculty[di][t], total_schools: w.totalSchools[di],
      });
    }
  }

  // app engagement (record types) over time
  const appEngagement: any[] = [];
  const rEng = rng(`${p.seed}-eng`);
  for (let t = 0; t < w.D; t++) {
    let E = 0; for (let di = 0; di < w.districts.length; di++) E += w.ever[di][t];
    for (const [rt, rate] of RECORD_TYPES) {
      appEngagement.push({ date: w.dates[t], record_type: rt, approx_active_users: Math.round(E * rate * 0.45 * w.dayFactor[t] * (0.9 + rEng() * 0.2)) });
    }
  }

  const schoolsLatest = w.schools
    .map((s) => {
      const L = s.students + s.faculty;
      const prog = w.ever[s.di][last] / Math.max(1, w.licensed[s.di][last]);
      const E = Math.min(L, Math.round(L * Math.min(0.97, s.loginRate * (0.5 + prog))));
      const ratioS = s.students / L;
      const studentsIn = Math.min(s.students, Math.round(E * ratioS * 0.94));
      const facultyIn = Math.min(s.faculty, E - studentsIn);
      return { school_name: s.name, district: w.districts[s.di], total_licensed: L, ever_logged_in: E, num_students: s.students, num_faculty: s.faculty, students_logged_in: studentsIn, faculty_logged_in: facultyIn };
    })
    .sort((x, y) => (x.district < y.district ? -1 : x.district > y.district ? 1 : y.total_licensed - x.total_licensed));

  // app cards
  const appCardsSummary = CARD_APPS.map(([name, rate, tau]) => ({
    app_name: name,
    distinct_active_users: sel.reduce((acc, di) => acc + distinctActive(w, name, rate, tau, di, a, b), 0),
  }));

  // logins in period: fresh sign-ins (not same as ever logged in)
  const loginsByDistrict = w.districts.map((d, di) => {
    const days = b - a + 1;
    const ev = w.ever[di][b];
    return { district: d, distinctLogins: Math.round(ev * Math.min(0.97, 0.34 + 0.5 * (1 - Math.exp(-days / 25)))) };
  });
  const loginsInPeriod = sel.reduce((acc, di) => acc + loginsByDistrict[di].distinctLogins, 0);

  const gem = appCardsSummary.find((x) => x.app_name === 'Gemini For Workspace')!.distinct_active_users;
  const geminiSplit = [
    { bucket: 'standalone', activeUsers: Math.round(gem * 0.55) },
    { bucket: 'in_app', activeUsers: Math.round(gem * 0.72) },
    { bucket: 'in_app_only', activeUsers: Math.round(gem * 0.45) },
  ];

  return {
    kpis: trend[last],
    trend,
    districtTrend,
    appEngagement,
    schoolsLatest,
    appCardsSummary,
    loginsInPeriod,
    loginsByDistrict,
    geminiSplit,
  };
}

/* ------------------------------------------------------------------ app usage route */
export function appUsage(p: Profile, params: Params) {
  const w = getWorld(p);
  const [a, b] = clampIdx(w, params.start, params.end);
  const sel = selDistricts(w, params.districts);
  const filtered = params.districts.length > 0;
  const appUsageDistinct = CARD_APPS.map(([name, rate, tau]) => ({
    app: name,
    activeUsers: sel.reduce((acc, di) => acc + distinctActive(w, name, rate, tau, di, a, b), 0),
    orgWide: filtered && name === 'Chat' ? true : false,
  }));
  // daily series is network-wide (same as the original query, which ignores the district filter)
  const appDailyUsage: any[] = [];
  for (let t = a; t <= b; t++) {
    for (const [name, rate] of CARD_APPS) {
      const series = activeSeries(w, name, rate);
      let sum = 0; for (let di = 0; di < w.districts.length; di++) sum += series[di][t];
      appDailyUsage.push({ event_date: w.dates[t], app_name: name, distinct_active_users: sum });
    }
  }
  return { appUsageDistinct, appDailyUsage };
}

export function appEngagementOverview(p: Profile, params: Params) {
  const w = getWorld(p);
  const [a, b] = clampIdx(w, params.start, params.end);
  const last = w.D - 1;
  return {
    overall: CARD_APPS.map(([name, rate, tau]) => ({ app: name, activeUsers: w.districts.reduce((acc, _, di) => acc + distinctActive(w, name, rate, tau, di, a, b), 0) })),
    districtBreakdown: CARD_APPS.flatMap(([name, rate, tau]) => w.districts.map((d, di) => ({ app: name, district: d, activeUsers: distinctActive(w, name, rate, tau, di, a, b) }))),
    roster: w.districts.map((d, di) => ({ district: d, totalLicensed: w.licensed[di][last] })),
  };
}

/* ------------------------------------------------------------------ detail routes */
const FACULTY_ONLY_ROLE_SPLIT = (fac: number) => ({ Student: Math.max(0.01, 0.98 - fac), Faculty: fac, Unknown: 0.02 });

type Cell = Record<string, number>;
function addTo(map: Map<string, any>, keyField: string, key: string, slugName: string, v: number, extra?: Record<string, any>) {
  let e = map.get(key);
  if (!e) { e = { [keyField]: key, ...(extra || {}) }; map.set(key, e); }
  e[slugName] = (e[slugName] || 0) + Math.round(v);
}

/** Events of one slug per district for the period. */
function slugDistrictPeriod(w: World, appKey: string, slugIdx: number, di: number, a: number, b: number): number {
  const def = APP_DEFS[appKey];
  const act = activeSeries(w, appKey, def.rate)[di];
  const rate = def.slugs[slugIdx][1];
  let s = 0;
  for (let t = a; t <= b; t++) s += act[t];
  return s * rate;
}
function slugDistrictDay(w: World, appKey: string, slugIdx: number, di: number, t: number): number {
  const def = APP_DEFS[appKey];
  return activeSeries(w, appKey, def.rate)[di][t] * def.slugs[slugIdx][1];
}
const schoolShare = (w: World, si: number) => {
  const s = w.schools[si];
  const tot = w.schoolsByDistrict[s.di].reduce((acc, i) => acc + w.schools[i].weight * (0.6 + 0.8 * (hash(w.schools[i].name) % 1000) / 1000), 0);
  return (s.weight * (0.6 + 0.8 * (hash(s.name) % 1000) / 1000)) / tot;
};

export function detail(p: Profile, appKey: string, params: Params) {
  const w = getWorld(p);
  const def = APP_DEFS[appKey];
  const [a, b] = clampIdx(w, params.start, params.end);
  const sel = selDistricts(w, params.districts);
  const selSet = new Set(sel);
  const isGmail = appKey === 'gmail';

  const dailyMap = new Map<string, any>();
  const districtMap = new Map<string, any>();
  const schoolMap = new Map<string, any>();
  const roleMap = new Map<string, any>();

  const gmailName = (slugName: string) => slugName; // sent_emails / received_emails

  def.slugs.forEach(([slugName, , fac], si) => {
    const split = FACULTY_ONLY_ROLE_SPLIT(fac);
    for (const di of sel) {
      for (let t = a; t <= b; t++) addTo(dailyMap, 'event_date', w.dates[t], gmailName(slugName), slugDistrictDay(w, appKey, si, di, t));
      const total = slugDistrictPeriod(w, appKey, si, di, a, b);
      addTo(districtMap, 'district', w.districts[di], slugName, total);
      for (const sIdx of w.schoolsByDistrict[di]) {
        addTo(schoolMap, 'school_name', w.schools[sIdx].name, slugName, total * schoolShare(w, sIdx), { district: w.districts[di] });
      }
      for (const role of ROLES) addTo(roleMap, 'role', role === 'Unknown' && UNMATCHED_APPS.has(appKey) ? 'Unmatched' : role, slugName, total * split[role]);
    }
  });

  // fill zeros so every row has every slug
  const fill = (rows: any[]) => rows.map((r) => { for (const [sn] of def.slugs) if (r[sn] === undefined) r[sn] = 0; return r; });
  const sortBy = (rows: any[], key: string) => rows.sort((x, y) => (x[key] < y[key] ? -1 : x[key] > y[key] ? 1 : 0));
  const dailyTrend = fill(sortBy(Array.from(dailyMap.values()), 'event_date'));
  const byDistrict = fill(Array.from(districtMap.values()));
  const bySchool = fill(Array.from(schoolMap.values()));
  const byRole = fill(Array.from(roleMap.values()));

  if (isGmail) {
    return {
      dailyTrend: dailyTrend.map((r) => ({ event_date: r.event_date, distinct_active_users_sent: r.sent_emails, distinct_active_users_received: r.received_emails })),
      byDistrict, bySchool,
      byRole: byRole.map((r) => ({ user_role: r.role, sent_emails: r.sent_emails, received_emails: r.received_emails })),
    };
  }

  const out: any = { dailyTrend, byDistrict, bySchool, byRole };

  if (appKey === 'classroom') {
    // classroom rows carry distinct_classrooms + total_events; bySchool has no district
    const cls = (rows: any[], withTotals = true) => rows.map((r) => {
      const total = def.slugs.reduce((acc, [sn]) => acc + (r[sn] || 0), 0);
      return withTotals ? { ...r, total_events: total, distinct_classrooms: Math.max(1, Math.round(total / 55)) } : r;
    });
    out.dailyTrend = dailyTrend;
    out.byDistrict = cls(byDistrict);
    out.bySchool = cls(bySchool.map(({ district, ...rest }: any) => rest));
    out.byRole = cls(byRole);
    // teachers
    const teachers: any[] = [];
    for (const di of sel) {
      for (const sIdx of w.schoolsByDistrict[di]) {
        const s = w.schools[sIdx];
        const r = rng(`${p.seed}-teachers-${s.name}`);
        const n = Math.min(s.faculty, 6);
        for (let i = 0; i < n; i++) {
          const power = Math.pow(r(), 2.2);
          const slugTotal = slugDistrictPeriod(w, 'classroom', 2, di, a, b) * schoolShare(w, sIdx) / Math.max(1, n);
          teachers.push({
            teacher_email: `teacher${100000 + (hash(s.name + i) % 900000)}@demo-school.example`,
            district: w.districts[di], school_name: s.name,
            distinct_classrooms: Math.max(1, Math.round(1 + power * 9)),
            total_events: Math.max(1, Math.round(slugTotal * (0.3 + power * 3) * 5)),
          });
        }
      }
    }
    teachers.sort((x, y) => y.distinct_classrooms - x.distinct_classrooms || y.total_events - x.total_events);
    out.byTeacher = teachers.slice(0, 200);
    out.distinctActiveClassrooms = sel.reduce((acc, di) => acc + Math.round(distinctActive(w, 'classroom', def.rate, def.tau, di, a, b) * 0.35), 0);
  }

  if (appKey === 'forms') {
    out.activeUsers = sel.reduce((acc, di) => acc + distinctActive(w, 'forms', def.rate, def.tau, di, a, b), 0);
  }

  if (appKey === 'readalong') {
    const perf = (seedKey: string, volume: number) => {
      const r = rng(`${p.seed}-perf-${seedKey}`);
      return { avg_completion_pct: Math.round((58 + r() * 22) * 10) / 10, avg_accuracy_pct: Math.round((68 + r() * 20) * 10) / 10, total_mic_minutes: Math.round(volume / 14 * 10) / 10 };
    };
    const pages = def.slugs.findIndex(([sn]) => sn === 'pages_turned');
    out.performanceTrend = dailyTrend.map((r: any) => ({ event_date: r.event_date, ...perf(`d${r.event_date}`, r.pages_turned || 0) }));
    out.performanceByDistrict = byDistrict.map((r: any) => ({ district: r.district, ...perf(`di${r.district}`, r.pages_turned || 0) }));
    out.performanceBySchool = bySchool.map((r: any) => ({ school_name: r.school_name, district: r.district, ...perf(`s${r.school_name}`, r.pages_turned || 0) }));
    out.performanceByRole = byRole.map((r: any) => ({ role: r.role, ...perf(`r${r.role}`, r.pages_turned || 0) }));
    void pages;
  }

  return out;
}

/* ------------------------------------------------------------------ query helpers for routes */
export function readParams(url: string): { start: string; end: string; districts: string[] } {
  const u = new URL(url);
  const g = (k: string) => u.searchParams.get(k);
  const yday = iso(yesterdayMs());
  return {
    start: g('start_date') || g('start') || '2024-09-01',
    end: g('end_date') || g('end') || yday,
    districts: u.searchParams.getAll('district'),
  };
}
export const DETAIL_KEYS = Object.keys(APP_DEFS);
export { slug };

/* ------------------------------------------------------------------ Network B main data route */
export function pefData(p: Profile, params: Params) {
  const base = dashboardData(p, params);
  const w = getWorld(p);
  const [a, b] = clampIdx(w, params.start, params.end);
  const last = w.D - 1;
  const loginTrendByDistrict: any[] = [];
  for (let t = a; t <= b; t++) {
    w.districts.forEach((d, di) => {
      const r = rng(`${p.seed}-login-${di}-${t}`);
      const v = Math.round(w.ever[di][t] * 0.11 * w.dayFactor[t] * (0.85 + r() * 0.3));
      loginTrendByDistrict.push({ event_date: w.dates[t], district: d, distinctLogins: v });
    });
  }
  return {
    kpis: base.trend[last],
    trend: base.trend.map((r) => ({ ...r })),
    appEngagement: base.appEngagement,
    appCardsSummary: base.appCardsSummary,
    districtRankings: w.districts.map((d, di) => ({ district: d, total_licensed: w.licensed[di][last], ever_logged_in: w.ever[di][last] })),
    loginsInPeriod: base.loginsInPeriod,
    loginsByDistrict: base.loginsByDistrict,
    loginTrendByDistrict,
    geminiSplit: base.geminiSplit,
  };
}

/** Schools of one district (used by the drill-down). */
export function districtSchools(p: Profile, district: string) {
  const rows = dashboardData(p, { start: p.start, end: iso(yesterdayMs()), districts: [district] }).schoolsLatest;
  return rows
    .filter((r: any) => r.district === district)
    .map((r: any) => ({ school_name: r.school_name, total_licensed: r.total_licensed, ever_logged_in: r.ever_logged_in }))
    .sort((x: any, y: any) => y.ever_logged_in - x.ever_logged_in);
}
export { newsLabRows } from './newslab';
export type { NewsLabRow } from './newslab';
