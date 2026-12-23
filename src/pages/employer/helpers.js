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
