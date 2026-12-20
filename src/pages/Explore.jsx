import { useEffect, useState } from "react";
import request from "../util/api.js";
import { useNavigate } from "react-router-dom";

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
    hour: "2-digit",
    minute: "2-digit",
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

      <h2 className="explore-heading">Open Job Positions</h2>

      {error && <p className="explore-status explore-error">{String(error)}</p>}
      {applicationMessage && (
        <p className="explore-status explore-success">{applicationMessage}</p>
      )}

      <div className="explore-job-list">
        {loading ? (
          <div className="explore-empty">Loading available jobs...</div>
        ) : jobs.length > 0 ? (
          jobs.map((job) => {
            const skills = getSkills(job.skills);

            return (
              <article
                className="explore-job-card"
                key={job.id_job}
                onClick={() => navigate(`/job/${job.id_job}`)}
                style={{ cursor: "pointer" }}
              >
                <div className="explore-job-main">
                  <h3 className="explore-job-title">{job.role}</h3>
                  <p className="explore-job-company">{job.company_name}</p>
                  <p className="explore-job-salary">
                    {formatSalary(job.salary)}
                  </p>

                  <div className="explore-job-tags">
                    {job.location && <span>{job.location}</span>}
                    {job.work_type && <span>{job.work_type}</span>}
                  </div>

                  {skills.length > 0 && (
                    <div className="explore-job-skills">
                      {skills.map((skill) => (
                        <span key={skill}>{skill}</span>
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
          })
        ) : (
          <div className="explore-empty">
            No jobs found. Try a different search.
          </div>
        )}
      </div>
    </section>
  );
}
