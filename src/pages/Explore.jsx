import { useEffect, useState } from "react";
import request from "../util/api.js";
import { useNavigate } from "react-router-dom";
import {
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  WORK_TYPE_OPTIONS,
  filterJobs,
  filtersChanged,
  sortJobs,
  splitRecommended,
} from "../util/jobFilters.js";

function formatSalary(salary) {
  if (salary === null || salary === undefined || salary === "") {
    return "Salary not specified";
  }

  const amount = Number(salary);
  if (Number.isNaN(amount)) return salary;

  return `IDR ${amount.toLocaleString("id-ID")} / month`;
}

function formatPostedDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

  return parsedDate.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getSkills(skills) {
  if (Array.isArray(skills)) return skills;
  if (typeof skills !== "string" || !skills.trim()) return [];

  return skills
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

export default function Explore() {
  const [jobs, setJobs] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [applyingJob, setApplyingJob] = useState(null);
  const [applicationMessage, setApplicationMessage] = useState("");

  const navigate = useNavigate();

  // Load all available jobs when the Explore page is first mounted.
  useEffect(() => {
    let isMounted = true;

    async function loadJobs() {
      setLoading(true);
      setError("");

      const response = await request("POST", "/job/search", { search: "" });

      if (!isMounted) return;

      if (Array.isArray(response)) {
        setJobs(response);
      } else {
        setError(
          response?.error?.details ||
            response?.error ||
            "Unable to load jobs. Please check that you are logged in and the API is running.",
        );
      }

      setLoading(false);
    }

    loadJobs();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleSearch(event) {
    event.preventDefault();
    setSearching(true);
    setError("");
    setApplicationMessage("");

    const response = await request("POST", "/job/search", {
      search: searchQuery.trim(),
    });

    if (Array.isArray(response)) {
      setJobs(response);
    } else {
      setError(
        response?.error?.details ||
          response?.error ||
          "Unable to search jobs. Please try again.",
      );
    }

    setSearching(false);
  }

  async function handleApply(idJob) {
    setApplyingJob(idJob);
    setApplicationMessage("");
    setError("");

    const response = await request("POST", `/job/apply/${idJob}`, {});

    if (response?.error) {
      setError(
        response.error.details ||
          "Your application could not be submitted. Please try again.",
      );
    } else {
      setApplicationMessage("Application submitted successfully.");
    }

    setApplyingJob(null);
  }

  const setFilter = (key) => (event) =>
    setFilters((f) => ({ ...f, [key]: event.target.value }));

  // work types and locations that exist in the loaded jobs (for the filter inputs)
  const workTypes = [
    ...new Set([
      ...WORK_TYPE_OPTIONS,
      ...jobs.map((job) => String(job.work_type ?? "").toLowerCase()).filter(Boolean),
    ]),
  ];
  const locations = [...new Set(jobs.map((job) => job.location).filter(Boolean))];

  const visibleJobs = sortJobs(filterJobs(jobs, filters), filters.sort);
  const { recommended, others } = splitRecommended(visibleJobs);
  const salaryRangeInvalid =
    filters.minSalary !== "" &&
    filters.maxSalary !== "" &&
    Number(filters.minSalary) > Number(filters.maxSalary);

  function renderJob(job) {
    const skills = getSkills(job.skills);
    const matched = Array.isArray(job.matched_skills) ? job.matched_skills : [];
    const workingDays = parseInt(job.working_days);

    return (
      <article
        className="explore-job-card"
        key={job.id_job}
        onClick={() => navigate(`/job/${job.id_job}`)}
        style={{ cursor: "pointer" }}
      >
        <div className="explore-job-main">
          <h3 className="explore-job-title">
            {job.role}
            {job.recommended ? (
              <span className="explore-match">
                {Math.round(job.match_score * 100)}% match
              </span>
            ) : null}
          </h3>
          <p className="explore-job-company">{job.company_name}</p>
          <p className="explore-job-salary">{formatSalary(job.salary)}</p>

          <div className="explore-job-tags">
            {job.location && <span>{job.location}</span>}
            {job.work_type && <span>{job.work_type}</span>}
            {workingDays > 0 && (
              <span>
                {workingDays} day{workingDays > 1 ? "s" : ""} / week
              </span>
            )}
          </div>

          {skills.length > 0 && (
            <div className="explore-job-skills">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className={matched.includes(skill) ? "matched" : ""}
                  title={matched.includes(skill) ? "You have this skill" : undefined}
                >
                  {skill}
                </span>
              ))}
            </div>
          )}

          <p className="explore-job-posted">
            Posted on {formatPostedDate(job.date_created)}
          </p>
        </div>

        <div className="explore-job-actions">
          <button
            type="button"
            disabled={parseInt(job.has_applied) || applyingJob === job.id_job}
            onClick={(event) => {
              event.stopPropagation();

              if (!parseInt(job.has_applied)) {
                handleApply(job.id_job);
              }
            }}
          >
            {parseInt(job.has_applied)
              ? "Already Applied"
              : applyingJob === job.id_job
                ? "Applying..."
                : "Send Application"}
          </button>
        </div>
      </article>
    );
  }

  return (
    <section className="page-container explore-page">
      <style>{`
        .explore-page {
          width: 100%;
          padding: 1.25rem 2rem 2rem;
          background: #fff;
          color: #111;
        }

        .explore-search {
          display: flex;
          width: 100%;
          margin-bottom: 1.5rem;
          border: 2px solid var(--primary-col);
          border-radius: 8px;
          overflow: hidden;
        }

        .explore-search input {
          min-width: 0;
          flex: 1;
          border: 0 !important;
          border-radius: 0 !important;
          padding: 0.65rem 0.8rem !important;
          font-size: 0.95rem !important;
        }

        .explore-search input:focus {
          outline: none;
          border: 0 !important;
        }

        .explore-search button {
          border-radius: 0;
          padding: 0.45rem 1.25rem;
          font-size: 0.95rem;
          background: var(--secondary-col);
        }

        .explore-heading {
          font-family: "lalezar";
          font-size: 1.6rem;
          margin-bottom: 0.75rem;
        }

        .explore-job-list {
          display: flex;
          flex-direction: column;
          gap: 0.7rem;
        }

        .explore-job-card {
          display: flex;
          justify-content: space-between;
          gap: 1.25rem;
          padding: 0.65rem;
          min-height: 175px;
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
          cursor:pointerl;
          transition: background-color 0.2s;
        }

        .explore-job-card:hover {
          background-color: #f8faf6;
        }

        .explore-job-main {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          min-width: 0;
          flex: 1;
        }

        .explore-job-title {
          color: var(--primary-col);
          font-size: 1.2rem;
          line-height: 1.35;
          margin-bottom: 0.45rem;
        }

        .explore-job-company,
        .explore-job-salary {
          font-size: 0.85rem;
          margin-bottom: 0.45rem;
        }

        .explore-job-tags,
        .explore-job-skills {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          margin-top: 0.15rem;
        }

        .explore-job-tags span {
          color: white;
          background: var(--secondary-col);
          border-radius: 4px;
          padding: 0.3rem 0.55rem;
          font-size: 0.78rem;
        }

        .explore-job-skills {
          margin-top: 0.55rem;
        }

        .explore-job-skills span {
          color: var(--primary-col);
          background: var(--tertiary-col);
          border-radius: 999px;
          padding: 0.28rem 0.55rem;
          font-size: 0.76rem;
        }

        .explore-job-posted {
          color: #777;
          font-size: 0.75rem;
          margin-top: auto;
          padding-top: 0.8rem;
        }

        .explore-job-actions {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          justify-content: center;
          gap: 0.4rem;
          flex-shrink: 0;
          min-width: 135px;
        }

        .explore-job-actions button {
          width: 100%;
          font-size: 0.78rem;
          font-weight: normal;
          padding: 0.45rem 0.55rem;
        }

        .explore-job-actions button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .explore-status {
          margin: 0 0 0.8rem;
          font-size: 0.85rem;
        }

        .explore-error {
          color: #a12622;
        }

        .explore-success {
          color: var(--primary-col);
        }

        .explore-empty {
          padding: 2rem 1rem;
          border: 1px dashed var(--secondary-col);
          border-radius: 8px;
          text-align: center;
          color: #666;
        }

        .explore-filters {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
          align-items: end;
          gap: 0.75rem;
          margin-bottom: 1rem;
        }

        .explore-filters label {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          font-size: 0.78rem;
          color: var(--primary-col);
          font-weight: bold;
        }

        .explore-filters select,
        .explore-filters input {
          padding: 0.4rem 0.5rem;
          font-size: 0.85rem;
          font-weight: normal;
        }

        .explore-filters select {
          background: white;
          border: 2px solid var(--primary-col);
          border-radius: 10px;
        }

        .explore-salary-range {
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }

        .explore-reset {
          padding: 0.45rem 0.8rem;
          font-size: 0.8rem;
          font-weight: normal;
          background: transparent;
          color: var(--secondary-col);
          border: 1px solid var(--secondary-col);
        }

        .explore-reset:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .explore-section-sub {
          margin: -0.4rem 0 0.75rem;
          font-size: 0.82rem;
          color: #666;
        }

        .explore-list-gap {
          margin-bottom: 1.5rem;
        }

        .explore-match {
          margin-left: 0.6rem;
          padding: 0.15rem 0.5rem;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: normal;
          vertical-align: middle;
          color: white;
          background: var(--secondary-col);
        }

        .explore-job-skills span.matched {
          color: white;
          background: var(--secondary-col);
        }

        @media (max-width: 650px) {
          .explore-page {
            padding: 1rem;
          }

          .explore-job-card {
            flex-direction: column;
          }

          .explore-job-actions {
            flex-direction: row;
            align-items: center;
            justify-content: flex-start;
            width: 100%;
          }

          .explore-job-actions button {
            width: auto;
          }
        }
      `}</style>

      <form className="explore-search" onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Search job roles..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          aria-label="Search available jobs"
        />
        <button type="submit" disabled={searching}>
          {searching ? "Searching..." : "Search"}
        </button>
      </form>

      <div className="explore-filters">
        <label>
          Sort by
          <select value={filters.sort} onChange={setFilter("sort")}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Work type
          <select value={filters.workType} onChange={setFilter("workType")}>
            <option value="all">All types</option>
            {workTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label>
          Location
          <input
            list="explore-locations"
            placeholder="Any location"
            value={filters.location}
            onChange={setFilter("location")}
          />
          <datalist id="explore-locations">
            {locations.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </label>

        <label>
          Salary range (IDR / month)
          <div className="explore-salary-range">
            <input
              type="number"
              min="0"
              placeholder="Min"
              aria-label="Minimum salary"
              value={filters.minSalary}
              onChange={setFilter("minSalary")}
            />
            <span>-</span>
            <input
              type="number"
              min="0"
              placeholder="Max"
              aria-label="Maximum salary"
              value={filters.maxSalary}
              onChange={setFilter("maxSalary")}
            />
          </div>
        </label>

        <button
          type="button"
          className="explore-reset"
          disabled={!filtersChanged(filters)}
          onClick={() => setFilters(DEFAULT_FILTERS)}
        >
          Reset filters
        </button>
      </div>

      {salaryRangeInvalid && (
        <p className="explore-status explore-error">
          The minimum salary is higher than the maximum.
        </p>
      )}
      {error && <p className="explore-status explore-error">{String(error)}</p>}
      {applicationMessage && (
        <p className="explore-status explore-success">{applicationMessage}</p>
      )}

      {loading ? (
        <>
          <h2 className="explore-heading">Open Job Positions</h2>
          <div className="explore-empty">Loading available jobs...</div>
        </>
      ) : visibleJobs.length < 1 ? (
        <>
          <h2 className="explore-heading">Open Job Positions</h2>
          <div className="explore-empty">
            {jobs.length > 0
              ? "No jobs match your filters. Try changing or resetting them."
              : "No jobs found. Try a different search."}
          </div>
        </>
      ) : (
        <>
          {recommended.length > 0 && (
            <>
              <h2 className="explore-heading">Recommended for you</h2>
              <p className="explore-section-sub">Based on the skills in your resume</p>
              <div className="explore-job-list explore-list-gap">
                {recommended.map(renderJob)}
              </div>
            </>
          )}

          {others.length > 0 && (
            <>
              <h2 className="explore-heading">
                {recommended.length > 0 ? "All other jobs" : "Open Job Positions"}
              </h2>
              <div className="explore-job-list">{others.map(renderJob)}</div>
            </>
          )}
        </>
      )}
    </section>
  );
}
