import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import request from "../util/api.js";
import { useContext } from "react";
import { PopupContext } from "../providers/PopupProvider.jsx";
import LoadingPopup from "../popups/LoadingPopup.jsx";
import ErrorPopup from "../popups/ErrorPopup.jsx";
import SchedulePopup from "../popups/SchedulePopup.jsx";

function formatSalary(salary) {
  if (salary === null || salary === undefined || salary === "") {
    return "Salary not specified";
  }

  const amount = Number(salary);

  return Number.isNaN(amount)
    ? salary
    : `Rp. ${amount.toLocaleString("id-ID")} / month`;
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function JobDetails() {
  const { id_job } = useParams();
  const { popup, setPopup } = useContext(PopupContext);
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applying, setApplying] = useState(false);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [scheduleNotice, setScheduleNotice] = useState(false);

  // Retrieve job details whenever the URL parameter changes.
  useEffect(() => {
    let isMounted = true;

    async function loadJob() {
      setLoading(true);
      setPopup({
        elements: <LoadingPopup />,
        hideHeader: true,
        width: "fit-content",
        minWidth: "0px",
      });
      setError("");

      const response = await request("GET", `/job/${id_job}`);

      if (!isMounted) return;

      if (response && !response.error) {
        setJob(response);
        if (parseInt(response.has_applied)) setApplicationSubmitted(true);
      } else {
        setError(
          response?.error?.details ||
            response?.error?.message ||
            "Unable to retrieve job details.",
        );
      }

      setPopup({});
      setLoading(false);
    }

    loadJob();

    return () => {
      isMounted = false;
    };
  }, [id_job]);

  async function handleApply() {
    if (!job || applying || applicationSubmitted) return;

    setApplying(true);
    setError("");

    const response = await request("POST", `/job/apply/${id_job}`, {});

    if (response?.error) {
      setError(
        response.error.details ||
          response.error.message ||
          "Unable to submit your application.",
      );
    } else {
      setApplicationSubmitted(true);
    }

    setApplying(false);
  }

  if (loading) {
    return (
      <section className="page-container job-details-page">
        <p>Loading job details...</p>
      </section>
    );
  }

  if (error && !job) {
    return (
      <section className="page-container job-details-page">
        <button onClick={() => navigate("/explore")}>Back to Explore</button>
        <p className="job-error">{error}</p>
      </section>
    );
  }

  if (!job) return null;

  const company = job.company_details || {};
  const skills = Array.isArray(job.skills) ? job.skills : [];

  return (
    <section className="page-container job-details-page">
      <style>{`
        .job-details-page {
          padding: 1.25rem 2rem;
          color: #111;
          background-color: white;
        }

        .job-back {
          display: inline-block;
          margin-bottom: 1rem;
          color: var(--primary-col);
          font-size: 0.85rem;
          font-weight: bold;
          cursor: pointer;
        }

        .job-details-card {
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
          padding: 0.65rem;
        }

        .job-top {
          display: flex;
          justify-content: space-between;
          gap: 1rem;
        }

        .job-information {
          flex: 1;
          min-width: 0;
        }

        .job-title {
          color: var(--primary-col);
          font-size: 1.2rem;
          margin-bottom: 0.5rem;
        }

        .job-salary {
          color: var(--primary-col);
          font-size: 1.2rem;
          margin-bottom: 0.5rem;
        }

        .job-meta {
          font-size: 0.85rem;
          margin-bottom: 0.45rem;
        }

        .job-actions {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          width: 190px;
          flex-shrink: 0;
        }

        .job-actions button {
          font-size: 0.8rem;
          font-weight: normal;
          width: 100%;
        }

        .job-actions button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .job-posted {
          color: #777;
          font-size: 0.8rem;
          margin-top: 1.8rem;
          margin-bottom: 0.8rem;
        }

        .job-skills {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          margin-bottom: 1.5rem;
        }

        .job-skill {
          background: var(--tertiary-col);
          color: var(--primary-col);
          padding: 0.3rem 0.6rem;
          border-radius: 999px;
          font-size: 0.8rem;
        }

        .job-content {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 180px;
          gap: 1rem;
        }

        .job-section {
          margin-bottom: 1.5rem;
        }

        .job-section h2 {
          color: var(--primary-col);
          font-size: 1.15rem;
          margin-bottom: 0.7rem;
        }

        .job-description {
          font-size: 0.85rem;
          line-height: 1.6;
          white-space: pre-wrap;
        }

        .job-company-info {
          display: flex;
          gap: 1.2rem;
          align-items: flex-start;
        }

        .job-company-info > div {
          flex: 1;
          min-width: 0;
        }

        .job-company-info p {
          font-size: 0.85rem;
          margin-bottom: 0.6rem;
        }

        .job-company-name {
          font-weight: bold;
        }

        .job-schedule {
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
          padding: 0.5rem;
          text-align: center;
          align-self: stretch;
        }

        .job-schedule button {
          width: 100%;
          font-size: 0.75rem;
          font-weight: normal;
          margin-top: 0.4rem;
        }

        .job-schedule-notice {
          font-size: 0.75rem;
          color: #777;
          margin-top: 0.5rem;
        }

        .job-error {
          color: #a12622;
          margin-top: 0.75rem;
          font-size: 0.85rem;
        }

        .job-success {
          color: var(--primary-col);
          font-size: 0.85rem;
        }

        @media (max-width: 650px) {
          .job-details-page {
            padding: 1rem;
          }

          .job-top {
            flex-direction: column;
          }

          .job-actions {
            width: 100%;
          }

          .job-content {
            grid-template-columns: 1fr;
          }

          .job-schedule {
            min-height: auto;
          }
        }
      `}</style>

      <a className="job-back" onClick={() => navigate("/explore")}>
        ← &nbsp; Back to Explore
      </a>

      <div className="job-details-card">
        {/* Job overview */}
        <div className="job-top">
          <div className="job-information">
            <h1 className="job-title">{job.role}</h1>

            <h2 className="job-salary">{formatSalary(job.salary)}</h2>

            <p className="job-meta">
              {company.company_name || job.company_name}
              {" - "}
              {company.company_address || job.location}
            </p>

            <p className="job-meta">{job.work_type}</p>

            <p className="job-meta">
              {job.accepting_status
                ? "Currently accepting applications"
                : "No longer accepting applications"}
            </p>
          </div>

          <div className="job-actions">
            <button
              disabled={
                applying || applicationSubmitted || !job.accepting_status
              }
              onClick={handleApply}
            >
              {applicationSubmitted
                ? "Application Submitted"
                : applying
                  ? "Applying..."
                  : job.accepting_status
                    ? "Send Application"
                    : "Applications Closed"}
            </button>
          </div>
        </div>

        <p className="job-posted">Posted on {formatDate(job.date_created)}</p>

        {skills.length > 0 && (
          <div className="job-skills">
            {skills.map((skill) => (
              <span className="job-skill" key={skill}>
                {skill}
              </span>
            ))}
          </div>
        )}

        {error && <p className="job-error">{error}</p>}

        {applicationSubmitted && (
          <p className="job-success">
            Your application has been submitted successfully!
          </p>
        )}

        {/* Job description and company information */}
        <div className="job-content">
          <div>
            <section className="job-section">
              <h2>Jobdesk Details</h2>

              <p className="job-description">
                {job.description || "No description provided."}
              </p>
            </section>

            <section className="job-section">
              <h2>About The Employer</h2>

              <div className="job-company-info">
                <div>
                  <p className="job-company-name">
                    {company.company_name || "Unknown Company"}
                  </p>

                  <p>
                    Based in {company.company_address || "Location unavailable"}
                  </p>

                  <p>
                    Formed in{" "}
                    {company.company_founded_date
                      ? formatDate(company.company_founded_date).split(
                          " at ",
                        )[0]
                      : "Unknown"}
                  </p>

                  <p>
                    {company.company_description ||
                      "No company description available."}
                  </p>

                  {company.company_website && (
                    <p>
                      <a
                        href={company.company_website}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Company Website
                      </a>
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Schedule placeholder */}
          <aside className="job-schedule">
            <h2>Working Schedules</h2>

            <button
              type="button"
              onClick={async () => {
                setPopup({
                  elements: <LoadingPopup />,
                  hideHeader: true,
                  notDismissable: true,
                });

                const schedule = await request(
                  "GET",
                  `/job/${id_job}/schedule`,
                );
                if (schedule.error)
                  return setPopup({
                    elements: <ErrorPopup />,
                    title: "An error has occurred",
                    msg: "Failed to load schedule",
                  });

                setPopup({
                  hideHeader: true,
                  width: "min(1000px, 90vw)",
                  elements: (
                    <SchedulePopup
                      params={{
                        title: "Job Schedule",
                        subtitle: "Below is the required schedule for this job",
                        startData: schedule,
                        editable: false,
                      }}
                    />
                  ),
                });
              }}
            >
              Click to view full schedules
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
}
