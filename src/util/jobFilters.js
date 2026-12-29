// Filters and sort options of the Explore page.
// Jobs come from POST /job/search: { role, salary, location, work_type,
// date_created, working_days, match_score, recommended, ... }

export const SORT_OPTIONS = [
  { value: "match", label: "Best match" },
  { value: "recent", label: "Date uploaded (newest)" },
  { value: "oldest", label: "Date uploaded (oldest)" },
  { value: "salary_desc", label: "Salary (highest)" },
  { value: "salary_asc", label: "Salary (lowest)" },
  { value: "days_asc", label: "Days working (fewest)" },
  { value: "days_desc", label: "Days working (most)" },
];

export const WORK_TYPE_OPTIONS = [
  "internship",
  "freelance",
  "full-time",
  "part-time",
  "contract",
];

export const DEFAULT_FILTERS = {
  sort: "match",
  workType: "all",
  location: "",
  minSalary: "",
  maxSalary: "",
};

export const filtersChanged = (filters) =>
  Object.keys(DEFAULT_FILTERS).some((k) => filters[k] !== DEFAULT_FILTERS[k]);

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
};

const timeOf = (job) => new Date(job.date_created).getTime() || 0;

// work type, location (contains) and salary range
export function filterJobs(jobs, filters) {
  const location = filters.location.trim().toLowerCase();
  const min = toNumber(filters.minSalary);
  const max = toNumber(filters.maxSalary);

  return jobs.filter((job) => {
    if (
      filters.workType !== "all" &&
      String(job.work_type ?? "").toLowerCase() !== filters.workType
    )
      return false;

    if (location && !String(job.location ?? "").toLowerCase().includes(location))
      return false;

    if (min !== null || max !== null) {
      const salary = toNumber(job.salary);
      if (salary === null) return false; // no salary -> can't be inside a range
      if (min !== null && salary < min) return false;
      if (max !== null && salary > max) return false;
    }

    return true;
  });
}

// compares two numbers, jobs without a value always go last
const byNumber = (a, b, direction) => {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === "asc" ? a - b : b - a;
};

// 0 working days means the job has no schedule, so it counts as "no value"
const daysOf = (job) => {
  const days = toNumber(job.working_days);
  return days ? days : null;
};

export function sortJobs(jobs, sort) {
  const sorted = [...jobs];

  sorted.sort((a, b) => {
    switch (sort) {
      case "oldest":
        return timeOf(a) - timeOf(b);
      case "salary_desc":
        return byNumber(toNumber(a.salary), toNumber(b.salary), "desc") || timeOf(b) - timeOf(a);
      case "salary_asc":
        return byNumber(toNumber(a.salary), toNumber(b.salary), "asc") || timeOf(b) - timeOf(a);
      case "days_desc":
        return byNumber(daysOf(a), daysOf(b), "desc") || timeOf(b) - timeOf(a);
      case "days_asc":
        return byNumber(daysOf(a), daysOf(b), "asc") || timeOf(b) - timeOf(a);
      case "match":
        return (
          (toNumber(b.match_score) ?? 0) - (toNumber(a.match_score) ?? 0) ||
          timeOf(b) - timeOf(a)
        );
      default: // "recent"
        return timeOf(b) - timeOf(a);
    }
  });

  return sorted;
}

// the "recommended" section and everything else
export function splitRecommended(jobs) {
  return {
    recommended: jobs.filter((job) => job.recommended),
    others: jobs.filter((job) => !job.recommended),
  };
}
