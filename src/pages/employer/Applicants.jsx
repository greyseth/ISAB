import { useContext, useState } from "react";
import { PopupContext } from "../../providers/PopupProvider";
import LoadingPopup from "../../popups/LoadingPopup";
import ErrorPopup from "../../popups/ErrorPopup";
import SchedulePopup from "../../popups/SchedulePopup";
import ResumePopup from "../../popups/ResumePopup";
import request from "../../util/api";
import { applicationKey, formatDateTime } from "./helpers";

const popupSize = { width: "fit-content", minWidth: "0px" };
const FILTERS = [
  { id: "all", label: "All applicants" },
  { id: "read", label: "Read" },
  { id: "unread", label: "Unread" },
  { id: "rejected", label: "Rejected" },
];

// Applications to the jobs of the company. Which ones were read / rejected is
// kept in localStorage (see helpers.js), the API has no endpoint for that.
export default function Applicants({
  applications,
  statuses,
  updateStatuses,
  jobFilter,
  setJobFilter,
  onAccepted,
}) {
  const { setPopup } = useContext(PopupContext);
  const [filter, setFilter] = useState("all");
  const [order, setOrder] = useState("recent");

  const isRejected = (a) => !!statuses.rejected[applicationKey(a)];
  const isRead = (a) => !!statuses.read[applicationKey(a)];

  const setFlag = (type, a, value) =>
    updateStatuses((s) => {
      const next = { ...s[type] };
      if (value) next[applicationKey(a)] = true;
      else delete next[applicationKey(a)];
      return { ...s, [type]: next };
    });

  // jobs that have applications, for the "sort by job" dropdown
  const jobs = [
    ...new Map(applications.map((a) => [a.id_job, a.role])).entries(),
  ];

  const shown = applications
    .filter((a) => jobFilter === "all" || String(a.id_job) === jobFilter)
    .filter((a) => {
      if (filter === "rejected") return isRejected(a);
      if (isRejected(a)) return false; // rejected ones only show in their own section
      if (filter === "read") return isRead(a);
      if (filter === "unread") return !isRead(a);
      return true;
    })
    .sort((a, b) => {
      const diff = new Date(b.applied_date) - new Date(a.applied_date);
      return order === "recent" ? diff : -diff;
    });

  const showError = (title, msg) =>
    setPopup({
      title,
      elements: <ErrorPopup params={{ msg }} />,
      ...popupSize,
    });

  // Accepting also stops the job from taking new applications, so ask first.
  // Only possible when the API sends the application id.
  const confirmAccept = (a) =>
    setPopup({
      title: "Accept applicant?",
      elements: (
        <ErrorPopup
          params={{
            msg: `Accepting ${a.applicant_name} will stop "${a.role}" from accepting new applications.`,
            actions: [
              { label: "Accept", onAction: () => accept(a) },
              { label: "Cancel", onAction: () => setPopup({}) },
            ],
          }}
        />
      ),
      ...popupSize,
    });

  const accept = async (a) => {
    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      notDismissable: true,
      ...popupSize,
    });

    const res = await request(
      "POST",
      `/company/application/accept/${a.id_application}`,
    );
    if (res?.error)
      return showError(
        "Couldn't accept the applicant",
        "Something went wrong. Please try again.",
      );

    await onAccepted();
    setPopup({});
  };

  const viewResume = (a) => {
    setFlag("read", a, true);
    setPopup({
      title: a.applicant_name,
      width: "min(700px, 90vw)",
      elements: <ResumePopup params={{ id_user: a.id_applicant }} />,
    });
  };

  const viewSchedule = async (a) => {
    setFlag("read", a, true);
    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      notDismissable: true,
      ...popupSize,
    });

    const res = await request(
      "GET",
      `/user/profile/schedule/${a.id_applicant}`,
    );
    if (!Array.isArray(res))
      return showError(
        "Couldn't load the schedule",
        "Something went wrong while loading it.",
      );

    setPopup({
      hideHeader: true,
      width: "min(1000px, 90vw)",
      elements: (
        <SchedulePopup
          params={{
            title: `${a.applicant_name}'s Schedule`,
            subtitle:
              "The times this applicant is available and not available.",
            startData: res,
            editable: false,
          }}
        />
      ),
    });
  };

  return (
    <>
      <h1>Incoming Applicants</h1>

      <div className="pill-row">
        {FILTERS.map((f) => (
          <button
            type="button"
            key={f.id}
            className={f.id === filter ? "pill active" : "pill"}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <label className="sort-row">
        Sort by Job
        <select
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
        >
          <option value="all">All Jobs</option>
          {jobs.map(([id, role]) => (
            <option key={id} value={String(id)}>
              {role}
            </option>
          ))}
        </select>
      </label>

      <label className="sort-row">
        Sort by date
        <select value={order} onChange={(e) => setOrder(e.target.value)}>
          <option value="recent">Most recent</option>
          <option value="oldest">Oldest first</option>
        </select>
      </label>

      {shown.length < 1 ? (
        <p className="employer-note">
          {filter === "rejected"
            ? "You haven't rejected any applicants."
            : "No applicants to show."}
        </p>
      ) : (
        <div className="employer-list">
          {shown.map((a) => (
            <div className="applicant-card" key={applicationKey(a)}>
              <div className="applicant-avatar">
                {a.applicant_name.trim().charAt(0).toUpperCase()}
              </div>

              <div className="applicant-info">
                <p>
                  <b>{a.applicant_name}</b>
                </p>
                <p>
                  Applied for <b>{a.role}</b> ({a.work_type})
                </p>
                <p className="muted">
                  Applied on {formatDateTime(a.applied_date)}
                </p>
                {a.accepted ? <p className="accepted-tag">Accepted</p> : null}
              </div>

              <div className="applicant-actions">
                <button type="button" onClick={() => viewResume(a)}>
                  View Resume
                </button>
                <button type="button" onClick={() => viewSchedule(a)}>
                  View Schedule
                </button>
                <button
                  type="button"
                  className="read-toggle"
                  title="Click to change"
                  onClick={() => setFlag("read", a, !isRead(a))}
                >
                  {isRead(a) ? "Read" : "Unread"}
                </button>
              </div>

              <div className="applicant-bottom">
                {!isRejected(a) &&
                !a.accepted &&
                a.id_application !== undefined ? (
                  <button type="button" onClick={() => confirmAccept(a)}>
                    Accept
                  </button>
                ) : null}
                {isRejected(a) ? (
                  <button
                    type="button"
                    onClick={() => setFlag("rejected", a, false)}
                  >
                    Restore
                  </button>
                ) : (
                  <button
                    type="button"
                    className="reject"
                    onClick={() => setFlag("rejected", a, true)}
                  >
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
