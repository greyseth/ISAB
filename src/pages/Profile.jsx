import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import request from "../util/api.js";

const API_BASE = import.meta.VITE_APIHOST;

const profileSections = [
  { id: "personal", label: "Personal Details", icon: "♟" },
  { id: "education", label: "Education History", icon: "◆" },
  { id: "work", label: "Work History", icon: "▣" },
  { id: "projects", label: "Personal Projects", icon: "⚒" },
  { id: "settings", label: "Application Settings", icon: "⚙" },
];

function formatDate(value) {
  if (!value) return "Not provided";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not provided";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(response, fallback) {
  const error = response?.error;

  if (typeof error === "string") return error;
  if (error?.details) {
    return typeof error.details === "string" ? error.details : fallback;
  }
  if (error?.message) return error.message;

  return fallback;
}

function ProfileValue({ label, value, multiline = false }) {
  return (
    <div className={`profile-field${multiline ? " full" : ""}`}>
      <label>{label}</label>
      <div className={`profile-value${multiline ? " profile-multiline" : ""}`}>
        {value || "Not provided"}
      </div>
    </div>
  );
}

function ExperienceList({ items, emptyMessage }) {
  if (!items.length) {
    return <p className="profile-muted">{emptyMessage}</p>;
  }

  return (
    <div className="profile-list">
      {items.map((item, index) => (
        <article
          className="profile-list-item"
          key={item.id_resume_experience || index}
        >
          <h3>{item.role || item.institution || "Untitled entry"}</h3>
          {item.institution && <p>{item.institution}</p>}
          {item.location && <p>{item.location}</p>}
          <p className="profile-muted">
            {formatDate(item.start_date)} – {formatDate(item.end_date)}
          </p>
          {item.description && <p>{item.description}</p>}
          {Array.isArray(item.skills) && item.skills.length > 0 && (
            <div className="profile-skills">
              {item.skills.map((skill) => (
                <span className="profile-skill" key={skill}>
                  {skill}
                </span>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

export default function Profile() {
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState("personal");
  const [profile, setProfile] = useState(null);
  const [resume, setResume] = useState(null);
  const [picture, setPicture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setLoading(true);
      setError("");

      const [profileResponse, resumeResponse, pictureResponse] =
        await Promise.all([
          request("GET", "/user/profile"),
          request("GET", "/user/profile/resume"),
          request("GET", "/user/profile/validate"),
        ]);

      if (!isMounted) return;

      if (profileResponse?.error || !profileResponse) {
        setError(
          getErrorMessage(profileResponse, "Unable to load your profile."),
        );
      } else {
        setProfile(profileResponse);
      }

      if (resumeResponse && !resumeResponse.error) {
        setResume(resumeResponse);
      }

      if (pictureResponse && !pictureResponse.error) {
        setPicture(pictureResponse.picture || null);
      }

      setLoading(false);
    }

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  function handleLogout() {
    window.localStorage.removeItem("auth_token");
    navigate("/", { replace: true });
  }

  const experiences = Array.isArray(resume?.experience)
    ? resume.experience
    : [];

  const projects = experiences.filter((item) =>
    String(item.type || "")
      .toLowerCase()
      .includes("project"),
  );

  const workHistory = experiences.filter(
    (item) =>
      !String(item.type || "")
        .toLowerCase()
        .includes("project"),
  );

  const profilePictureUrl = picture
    ? `${API_BASE}/img/${encodeURIComponent(picture)}`
    : null;

  return (
    <section className="page-container profile-page">
      <style>{`
        .profile-page {
          width: 100%;
          padding: 1.1rem 2rem 2rem;
          background: #fff;
          color: #111;
        }

        .profile-layout {
          width: min(100%, 770px);
          margin: 0 auto;
          display: grid;
          grid-template-columns: minmax(210px, 0.72fr) minmax(0, 1.5fr);
          align-items: start;
          gap: 0.7rem;
        }

        .profile-sidebar {
          display: flex;
          flex-direction: column;
          gap: 0.7rem;
        }

        .profile-nav {
          overflow: hidden;
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
        }

        .profile-nav button,
        .profile-logout {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          width: 100%;
          padding: 0.55rem 0.65rem;
          color: var(--primary-col);
          background: white;
          border: 0;
          border-radius: 0;
          border-bottom: 1px solid #777;
          text-align: left;
          font-size: 0.8rem;
          font-weight: normal;
        }

        .profile-nav button:last-child {
          border-bottom: 0;
        }

        .profile-nav button:hover,
        .profile-nav button.active,
        .profile-logout:hover {
          background: #f1f5ed;
        }

        .profile-nav-icon {
          width: 1rem;
          color: var(--tertiary-col);
          font-size: 1rem;
          text-align: center;
        }

        .profile-logout {
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
          cursor: pointer;
        }

        .profile-main {
          overflow: hidden;
          border: 1px solid #555;
          border-radius: 8px;
          min-height: 560px;
        }

        .profile-banner {
          height: 125px;
          background: #d8d8d8;
          border-bottom: 1px solid var(--secondary-col);
        }

        .profile-content {
          padding: 1rem 0.35rem 1.25rem;
        }

        .profile-personal-top {
          display: grid;
          grid-template-columns: 80px minmax(0, 1fr);
          gap: 0.65rem;
          align-items: start;
        }

        .profile-picture-area {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.4rem;
        }

        .profile-picture {
          width: 80px;
          height: 80px;
          object-fit: cover;
          border-radius: 50%;
          background: #d8d8d8;
        }

        .profile-picture-caption {
          color: #aaa;
          font-size: 0.7rem;
          text-align: center;
        }

        .profile-fields {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.55rem;
        }

        .profile-field {
          min-width: 0;
        }

        .profile-field.full {
          grid-column: 1 / -1;
        }

        .profile-field label {
          display: block;
          margin: 0 0 0.25rem 0.1rem;
          color: #777;
          font-size: 0.7rem;
        }

        .profile-value {
          min-height: 34px;
          padding: 0.45rem 0.55rem;
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
          overflow-wrap: anywhere;
          font-size: 0.78rem;
        }

        .profile-multiline {
          min-height: 90px;
          white-space: pre-wrap;
        }

        .profile-section-title {
          margin: 1.1rem 0 0.6rem;
          color: var(--primary-col);
          font-size: 1rem;
        }

        .profile-list {
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }

        .profile-list-item {
          padding: 0.7rem;
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
        }

        .profile-list-item h3 {
          margin-bottom: 0.25rem;
          color: var(--primary-col);
          font-size: 0.9rem;
        }

        .profile-list-item p {
          margin-top: 0.2rem;
          font-size: 0.78rem;
          line-height: 1.5;
          white-space: pre-wrap;
        }

        .profile-muted {
          color: #777;
          font-size: 0.78rem;
        }

        .profile-skills {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
          margin-top: 0.45rem;
        }

        .profile-skill {
          padding: 0.25rem 0.5rem;
          border-radius: 999px;
          background: var(--tertiary-col);
          color: var(--primary-col);
          font-size: 0.72rem;
        }

        .profile-loading,
        .profile-error {
          padding: 1rem;
          font-size: 0.85rem;
        }

        .profile-error {
          color: #a12622;
        }

        @media (max-width: 650px) {
          .profile-page {
            padding: 1rem;
          }

          .profile-layout {
            grid-template-columns: 1fr;
          }

          .profile-sidebar {
            gap: 0.5rem;
          }

          .profile-main {
            min-height: 420px;
          }
        }

        @media (max-width: 430px) {
          .profile-personal-top {
            grid-template-columns: 1fr;
          }

          .profile-picture-area {
            flex-direction: row;
            justify-content: flex-start;
          }

          .profile-fields {
            grid-template-columns: 1fr;
          }

          .profile-field.full {
            grid-column: auto;
          }
        }
      `}</style>

      <div className="profile-layout">
        <aside className="profile-sidebar">
          <nav className="profile-nav" aria-label="Profile sections">
            {profileSections.map((section) => (
              <button
                type="button"
                key={section.id}
                className={activeSection === section.id ? "active" : ""}
                onClick={() => setActiveSection(section.id)}
              >
                <span className="profile-nav-icon" aria-hidden="true">
                  {section.icon}
                </span>
                {section.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="profile-logout"
            onClick={handleLogout}
          >
            <span className="profile-nav-icon" aria-hidden="true">
              ⇥
            </span>
            Log Out
          </button>
        </aside>

        <main className="profile-main">
          <div className="profile-banner" />

          {loading ? (
            <p className="profile-loading">Loading profile...</p>
          ) : error && !profile ? (
            <p className="profile-error">{String(error)}</p>
          ) : (
            <div className="profile-content">
              {activeSection === "personal" && (
                <>
                  <div className="profile-personal-top">
                    <div className="profile-picture-area">
                      {profilePictureUrl ? (
                        <img
                          className="profile-picture"
                          src={profilePictureUrl}
                          alt="Profile"
                        />
                      ) : (
                        <div className="profile-picture" />
                      )}
                      <span className="profile-picture-caption">
                        Profile Picture
                      </span>
                    </div>

                    <div className="profile-fields">
                      <ProfileValue
                        label="First Name"
                        value={profile?.first_name}
                      />
                      <ProfileValue
                        label="Last Name"
                        value={profile?.last_name}
                      />
                      <ProfileValue
                        label="Email Address"
                        value={profile?.email}
                      />
                      <ProfileValue
                        label="Phone Number"
                        value={profile?.phone}
                      />
                      <ProfileValue
                        label="Date of Birth"
                        value={formatDate(resume?.date_of_birth)}
                        multiline
                      />
                      <ProfileValue
                        label="Address"
                        value={resume?.address}
                        multiline
                      />
                    </div>
                  </div>

                  <h2 className="profile-section-title">Your Skillset</h2>
                  <div className="profile-value profile-multiline">
                    {resume?.description || "No personal description provided."}
                  </div>
                </>
              )}

              {activeSection === "education" && (
                <>
                  <h2 className="profile-section-title">Education History</h2>
                  {Array.isArray(resume?.education) &&
                  resume.education.length ? (
                    <div className="profile-list">
                      {resume.education.map((item, index) => (
                        <article
                          className="profile-list-item"
                          key={item.id_resume_education || index}
                        >
                          <h3>{item.institution}</h3>
                          <p>{item.level}</p>
                          <p className="profile-muted">
                            {formatDate(item.start_date)} –{" "}
                            {formatDate(item.end_date)}
                          </p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="profile-muted">
                      No education history available.
                    </p>
                  )}
                </>
              )}

              {activeSection === "work" && (
                <>
                  <h2 className="profile-section-title">Work History</h2>
                  <ExperienceList
                    items={workHistory}
                    emptyMessage="No work history available."
                  />
                </>
              )}

              {activeSection === "projects" && (
                <>
                  <h2 className="profile-section-title">Personal Projects</h2>
                  <ExperienceList
                    items={projects}
                    emptyMessage="No personal projects available."
                  />
                </>
              )}

              {activeSection === "settings" && (
                <>
                  <h2 className="profile-section-title">
                    Application Settings
                  </h2>
                  <p className="profile-muted">
                    Application settings will be available here in a future
                    update.
                  </p>
                </>
              )}
            </div>
          )}
        </main>
      </div>
    </section>
  );
}
