// Helpers for the employer dashboard.

const pad = (n) => String(n).padStart(2, "0");

// 5000000 -> "IDR 5,000,000 / month"
export const formatSalary = (salary) =>
  salary === null || salary === undefined
    ? "Salary not specified"
    : `IDR ${Number(salary).toLocaleString("en-US")} / month`;

// "dd/mm/yyyy at hh:mm"
export function formatDateTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// -> "yyyy-mm-dd", the format date inputs use
export function toInputDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const yearOf = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.getFullYear();
};

/* ---- read / rejected applications are kept in localStorage (per company) ---- */

export const emptyStatuses = { read: {}, rejected: {} };

const storageKey = (id_company) => `isab_applicants_${id_company}`;

export function loadStatuses(id_company) {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(storageKey(id_company)),
    );
    return { read: saved?.read ?? {}, rejected: saved?.rejected ?? {} };
  } catch {
    return emptyStatuses;
  }
}

export function saveStatuses(id_company, statuses) {
  try {
    window.localStorage.setItem(
      storageKey(id_company),
      JSON.stringify(statuses),
    );
  } catch {
    // storage full or blocked: the statuses just won't persist
  }
}

// The API doesn't return an application id here, so job + applicant identifies one
export const applicationKey = (a) => `${a.id_job}-${a.id_applicant}`;

/* ---- "you already have a similar job open" check for the new job form ---- */

const STOP_WORDS = new Set(["a", "an", "and", "or", "of", "the", "for", "to", "in", "at", "with"]);
// words that describe the seniority, not the kind of work
const LEVEL_WORDS = new Set([
  "intern", "internship", "trainee", "junior", "jr", "senior", "sr", "lead",
  "staff", "principal", "entry", "level", "fresh", "graduate",
]);
const SYNONYMS = {
  engineer: "developer",
  programmer: "developer",
  dev: "developer",
  fe: "frontend",
  be: "backend",
};

// "Senior Full-Stack Web Developers" -> ["fullstack", "web", "developer"]
export function roleWords(role) {
  const cleaned = String(role ?? "")
    .toLowerCase()
    .replace(/full[\s-]*stack/g, "fullstack")
    .replace(/front[\s-]*end/g, "frontend")
    .replace(/back[\s-]*end/g, "backend");

  const words = [];
  for (let word of cleaned.split(/[^a-z0-9+#]+/)) {
    if (!word || STOP_WORDS.has(word) || LEVEL_WORDS.has(word)) continue;
    if (word.length > 3 && word.endsWith("s")) word = word.slice(0, -1); // designers -> designer
    words.push(SYNONYMS[word] ?? word);
  }
  return [...new Set(words)];
}

// true when the words are the same or one typo apart ("developper" / "developer")
function sameWord(a, b) {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;

  // one substitution, insertion or deletion
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.slice(i) === long.slice(i + 1);
}

// share of the words two roles have in common, 0 to 1
export function roleSimilarity(a, b) {
  const wa = roleWords(a);
  const wb = roleWords(b);
  if (wa.length === 0 || wb.length === 0) return 0;

  const free = [...wb];
  let shared = 0;
  wa.forEach((word) => {
    const at = free.findIndex((other) => sameWord(word, other));
    if (at !== -1) {
      shared++;
      free.splice(at, 1);
    }
  });
  return shared / Math.max(wa.length, wb.length);
}

const SIMILAR_ROLE = 0.6;

// The open jobs of the company whose role is similar to the role being typed.
// jobs: [{ role, accepting_status }] from GET /company/job
export function findSimilarJobs(role, jobs) {
  if (String(role ?? "").trim().length < 3) return [];

  return jobs.filter(
    (job) => job.accepting_status !== false && roleSimilarity(role, job.role) >= SIMILAR_ROLE,
  );
}

// -> 'You already have "Web Developer" posting open!', or "" when there is no warning
export function similarJobsWarning(role, jobs) {
  const similar = findSimilarJobs(role, jobs);
  if (similar.length === 0) return "";

  const names = similar.slice(0, 3).map((job) => `"${job.role}"`);
  return similar.length === 1
    ? `You already have ${names[0]} posting open!`
    : `You already have similar postings open: ${names.join(", ")}!`;
}
