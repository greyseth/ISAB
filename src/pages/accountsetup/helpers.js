// Validation and request bodies for the account setup steps.
// The bodies follow the API README (POST /user/setup/1, /2 and /3).

let idCounter = 0;
export const uid = () => `entry-${++idCounter}`;

const CURRENT_YEAR = new Date().getFullYear();
const MIN_YEAR = 1950;

export const EDUCATION_LEVELS = [
  "High School",
  "Diploma",
  "Bachelor's",
  "Master's",
  "Doctorate",
  "Course / Certification",
];
export const WORK_TYPES = [
  "internship",
  "freelance",
  "full-time",
  "part-time",
  "contract",
];

// the design asks for years only ("YYYY"); the API stores full dates
const yearToDate = (year) => `${year}-01-01`;

// Returns an error message, or null when the period is fine.
function validatePeriod(start, end, current, maxEndYear) {
  const startYear = Number(start);
  if (!/^\d{4}$/.test(start) || startYear < MIN_YEAR || startYear > CURRENT_YEAR)
    return "enter a valid start year (YYYY)";

  if (!current) {
    const endYear = Number(end);
    if (!/^\d{4}$/.test(end) || endYear < startYear || endYear > maxEndYear)
      return "enter a valid end year (YYYY, not before the start year)";
  }
  return null;
}

/* ------------------------------ step 1 ------------------------------ */

// optional personal links (they are saved in the resume table)
export const PERSONAL_LINKS = [
  { key: "linkedin_url", label: "LinkedIn" },
  { key: "x_url", label: "X" },
  { key: "instagram_url", label: "Instagram" },
  { key: "youtube_url", label: "YouTube" },
  { key: "website_url", label: "Personal website" },
];

// "" -> "", "linkedin.com/in/me" -> "https://linkedin.com/in/me", not a link -> null
export function normalizeLink(value) {
  const link = value.trim();
  if (!link) return "";

  const withProtocol = /^https?:\/\//i.test(link) ? link : `https://${link}`;
  try {
    const url = new URL(withProtocol);
    // "hello world" or "abc" are not links, a real one has a domain like "x.com"
    if (!url.hostname.includes(".") || /\s/.test(link)) return null;
    return withProtocol;
  } catch {
    return null;
  }
}

export const initialPersonalInput = {
  email: "",
  date_of_birth: "",
  address: "",
  description: "",
  picture: undefined, // File
  picturePreview: undefined, // object URL used to show the chosen picture
  title: [],
  skill: [],
  ...Object.fromEntries(PERSONAL_LINKS.map(({ key }) => [key, ""])),
};

export function validatePersonal(input) {
  if (!/^\S+@\S+\.\S+$/.test(input.email.trim()))
    return "Enter a valid personal email address.";
  if (!input.date_of_birth) return "Enter your date of birth.";
  if (new Date(input.date_of_birth) > new Date())
    return "Your date of birth can't be in the future.";
  if (!input.address.trim()) return "Enter your address.";
  // the API can't save an empty title/skill list, so at least one of each is needed
  if (input.title.length < 1) return "Add at least one job title.";
  if (input.skill.length < 1) return "Add at least one skill.";

  for (const { key, label } of PERSONAL_LINKS)
    if (normalizeLink(input[key]) === null)
      return `The ${label} link isn't a valid link.`;
  return null;
}

// multipart body (the picture is a file)
export function buildPersonalForm(input) {
  const form = new FormData();
  form.append("email", input.email.trim());
  form.append("date_of_birth", input.date_of_birth);
  form.append("address", input.address.trim());
  form.append("description", input.description.trim());
  form.append("title", JSON.stringify(input.title));
  form.append("skill", JSON.stringify(input.skill));
  if (input.picture) form.append("profile", input.picture);
  PERSONAL_LINKS.forEach(({ key }) => {
    const link = normalizeLink(input[key]);
    if (link) form.append(key, link);
  });
  return form;
}

/* ------------------------------ step 2 ------------------------------ */

export const newEducation = () => ({
  id: uid(),
  institution: "",
  level: "",
  start: "",
  end: "",
  current: false,
});

export function validateEducation(entries) {
  if (entries.length < 1) return "Please add at least one education entry.";

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const name = e.institution.trim() || `Education entry ${i + 1}`;

    if (!e.institution.trim()) return `${name}: enter the institution name.`;
    if (!e.level) return `${name}: choose your level of education.`;

    const periodError = validatePeriod(e.start, e.end, e.current, CURRENT_YEAR + 10);
    if (periodError) return `${name}: ${periodError}.`;
  }
  return null;
}

export function buildEducationBody(id_resume, entries) {
  return {
    id_resume,
    // the API reads these keys in this exact order
    education: JSON.stringify(
      entries.map((e) => ({
        institution: e.institution.trim(),
        level: e.level,
        start_date: yearToDate(e.start),
        end_date: e.current ? null : yearToDate(e.end),
      })),
    ),
  };
}

/* ------------------------------ step 3 ------------------------------ */

export const newExperience = () => ({
  id: uid(),
  institution: "", // company or project name
  type: "",
  role: "",
  location: "",
  start: "",
  end: "",
  current: false,
  description: "",
  skills: [],
  skillDraft: "",
});

// Work experience is optional, so an empty list is fine
export function validateExperience(entries) {
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const name = e.institution.trim() || `Work experience ${i + 1}`;

    if (!e.institution.trim()) return `${name}: enter the company or project name.`;
    if (!e.type) return `${name}: choose the type of work.`;
    if (!e.role.trim()) return `${name}: enter your role.`;

    const periodError = validatePeriod(e.start, e.end, e.current, CURRENT_YEAR);
    if (periodError) return `${name}: ${periodError}.`;
  }

  // the API can't save work experience when none of the entries has a skill
  if (entries.length > 0 && !entries.some((e) => e.skills.length > 0))
    return "Add at least one skill to one of your work experiences.";

  return null;
}

export function buildExperienceBody(id_resume, entries) {
  // The API breaks when the last entry has no skills, so entries with skills go last
  const ordered = [...entries].sort(
    (a, b) => (a.skills.length > 0) - (b.skills.length > 0),
  );

  return {
    id_resume,
    // the API reads these keys in this exact order, with "skills" last
    experience: JSON.stringify(
      ordered.map((e) => ({
        institution: e.institution.trim(),
        type: e.type,
        role: e.role.trim(),
        description: e.description.trim(),
        location: e.location.trim(),
        start_date: yearToDate(e.start),
        end_date: e.current ? null : yearToDate(e.end),
        skills: JSON.stringify(e.skills),
      })),
    ),
  };
}

/* ------------------------------ step 4 ------------------------------ */

// POST /user/profile/schedule. The API reads "schedule" through ::jsonb, which
// only works when it is sent as a JSON string (not as an actual array)
export function buildScheduleBody(schedule) {
  return { schedule: JSON.stringify(schedule) };
}
