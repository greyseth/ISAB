import { useContext, useEffect, useState } from "react";
import { PopupContext } from "../../providers/PopupProvider";
import LoadingPopup from "../../popups/LoadingPopup";
import ErrorPopup from "../../popups/ErrorPopup";
import SuccessPopup from "../../popups/SuccessPopup";
import SchedulePopup from "../../popups/SchedulePopup";
import request from "../../util/api";
import { WORK_TYPES } from "../accountsetup/helpers";
import { formatDateTime, formatSalary, similarJobsWarning } from "./helpers";

const popupSize = { width: "fit-content", minWidth: "0px" };

// The jobs of the company + a form to post a new one
export default function JobPostings({ company, applications, onViewApplicants }) {
  const { setPopup } = useContext(PopupContext);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  const showError = (title, msg) =>
    setPopup({ title, elements: <ErrorPopup params={{ msg }} />, ...popupSize });

  // GET /company/job: [{ id_job, role, salary, aplicants, date_created }]
  const loadJobs = async () => {
    const res = await request("GET", "/company/job");

    if (Array.isArray(res)) setJobs(res);
    else showError("Couldn't load your jobs", "Something went wrong while loading your jobs.");
    setLoading(false);
  };

  useEffect(() => {
    const load = async () => {
      await loadJobs();
    };
    load();
  }, []);

  // number of applicants (falls back to counting the applications we already have)
  const applicantCount = (j) =>
    Number(
      j.aplicants ??
        j.applicants ??
        applications.filter((a) => a.id_job === j.id_job).length,
    );

  const shown = jobs.filter((j) =>
    j.role.toLowerCase().includes(query.trim().toLowerCase()),
  );

  if (creating)
    return (
      <NewJobForm
        company={company}
        jobs={jobs}
        onCancel={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          setLoading(true);
          loadJobs();
        }}
      />
    );

  return (
    <>
      <h1>Post Jobs</h1>

      <input
        placeholder="Search job roles"
        aria-label="Search job roles"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div>
        <button type="button" className="employer-primary" onClick={() => setCreating(true)}>
          + Create New Job
        </button>
      </div>

      {loading ? (
        <p className="employer-note">Loading...</p>
      ) : shown.length < 1 ? (
        <p className="employer-note">No jobs found.</p>
      ) : (
        <div className="employer-list">
          {shown.map((j) => (
            <div className="job-card" key={j.id_job}>
              <div className="job-card-info">
                <h2>{j.role}</h2>
                <p>{company.name}</p>
                <p>{formatSalary(j.salary)}</p>
                <p className="muted">Posted on {formatDateTime(j.date_created)}</p>
              </div>

              <div className="job-card-actions">
                <p>{applicantCount(j)} applied</p>
                <button type="button" onClick={() => onViewApplicants(j.id_job)}>
                  View Applicants
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function NewJobForm({ company, jobs, onCancel, onCreated }) {
  const { setPopup } = useContext(PopupContext);
  const [form, setForm] = useState({
    role: "",
    salary: "",
    location: "",
    work_type: "",
    description: "",
  });
  const [skills, setSkills] = useState([]);
  const [skillDraft, setSkillDraft] = useState("");
  const [schedule, setSchedule] = useState([]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // warns (without blocking) when the company already has a similar job open
  const roleWarning = similarJobsWarning(form.role, jobs);

  const showError = (title, msg) =>
    setPopup({ title, elements: <ErrorPopup params={{ msg }} />, ...popupSize });

  const addSkill = () => {
    const skill = skillDraft.trim();
    if (skill && !skills.includes(skill)) setSkills((s) => [...s, skill]);
    setSkillDraft("");
  };

  const openSchedule = () =>
    setPopup({
      hideHeader: true,
      width: "min(1000px, 90vw)",
      elements: (
        <SchedulePopup
          params={{
            title: "Job Schedule",
            subtitle: "Draw the times this job takes place.",
            startData: schedule,
            editable: true,
            onSubmit: setSchedule,
          }}
        />
      ),
    });

  const validate = () => {
    if (!form.role.trim()) return "Enter the job role.";
    if (!/^\d+$/.test(form.salary.trim())) return "Enter the monthly salary as a number.";
    if (!form.location.trim()) return "Enter the job location.";
    if (!form.work_type) return "Choose the type of work.";
    if (!form.description.trim()) return "Describe the job.";
    // jobs without skills would not show up in the job list
    if (skills.length < 1) return "Add at least one required skill.";
    return null;
  };

  const submit = async () => {
    const error = validate();
    if (error) return showError("Please check your details", error);

    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      notDismissable: true,
      ...popupSize,
    });

    const res = await request("POST", "/job", {
      id_company: company.id_company,
      role: form.role.trim(),
      salary: Number(form.salary),
      location: form.location.trim(),
      description: form.description.trim(),
      published: true,
      work_type: form.work_type,
      // the API reads these two through JSON.parse / ::jsonb, so they go as strings
      schedule: JSON.stringify(schedule),
      skill: JSON.stringify(skills),
    });
    if (res?.error)
      return showError(
        "Couldn't post the job",
        "Something went wrong while posting. Please try again.",
      );

    setPopup({
      title: "Posted",
      elements: <SuccessPopup params={{ msg: "Your job was posted!" }} />,
      ...popupSize,
    });
    onCreated();
  };

  return (
    <>
      <h1>Create New Job</h1>

      <div className="form-row">
        <input placeholder="Job role" aria-label="Job role" value={form.role} onChange={set("role")} />
        <input
          type="number"
          min="0"
          placeholder="Salary (IDR / month)"
          aria-label="Salary"
          value={form.salary}
          onChange={set("salary")}
        />
      </div>
      {roleWarning ? (
        <p className="role-warning" role="alert">
          {roleWarning}
        </p>
      ) : null}
      <div className="form-row">
        <input placeholder="Location" aria-label="Location" value={form.location} onChange={set("location")} />
        <select aria-label="Type of work" value={form.work_type} onChange={set("work_type")}>
          <option value="" disabled>
            Type of work
          </option>
          {WORK_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <textarea
        placeholder="Describe the job"
        aria-label="Description"
        value={form.description}
        onChange={set("description")}
      />

      <div className="chip-row">
        {skills.map((s) => (
          <button
            type="button"
            className="chip"
            key={s}
            title="Click to remove"
            onClick={() => setSkills((list) => list.filter((x) => x !== s))}
          >
            {s}
          </button>
        ))}
        <input
          className="skill-draft"
          placeholder="+ Add required skill (press Enter)"
          aria-label="Add a required skill"
          value={skillDraft}
          onChange={(e) => setSkillDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkill();
            }
          }}
        />
      </div>

      <div className="form-row actions">
        <button type="button" onClick={openSchedule}>
          {schedule.length > 0 ? "Change job schedule" : "Set job schedule (optional)"}
        </button>
        {schedule.length > 0 ? (
          <p className="employer-note">{schedule.length} time slot(s) set</p>
        ) : null}
      </div>

      <div className="form-row actions">
        <button type="button" className="employer-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="employer-primary" onClick={submit}>
          Post job
        </button>
      </div>
    </>
  );
}
