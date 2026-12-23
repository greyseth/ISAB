import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import request from "../util/api.js";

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
  const [selectedPicture, setSelectedPicture] = useState(null);
  const [picturePreview, setPicturePreview] = useState(null);
  const [editDetails, setEditDetails] = useState({
    email: "",
    address: "",
    description: "",
    date_of_birth: "",
  });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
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
        setEditDetails({
          email: resumeResponse.personal_email || profileResponse?.email || "",
          address: resumeResponse.address || "",
          description: resumeResponse.description || "",
          date_of_birth: resumeResponse.date_of_birth
            ? String(resumeResponse.date_of_birth).slice(0, 10)
            : "",
        });
      }

      if (pictureResponse && !pictureResponse.error) {
        setPicture(pictureResponse.picture || resumeResponse?.picture || null);
      } else if (resumeResponse && !resumeResponse.error) {
        setPicture(resumeResponse.picture || null);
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

  function handleDetailChange(event) {
    const { name, value } = event.target;
    setEditDetails((current) => ({ ...current, [name]: value }));
    setSaveMessage("");
  }

  function handlePictureChange(event) {
    const file = event.target.files?.[0] || null;
    setSelectedPicture(file);
    setSaveMessage("");

    if (picturePreview) URL.revokeObjectURL(picturePreview);
    setPicturePreview(file ? URL.createObjectURL(file) : null);
  }

  useEffect(() => {
    return () => {
      if (picturePreview) URL.revokeObjectURL(picturePreview);
    };
  }, [picturePreview]);

  async function handleSaveDetails(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaveMessage("");

    // The current student profile endpoint accepts multipart/form-data.
    // Its API contract requires a profile image alongside the editable fields.
    if (!selectedPicture) {
      setError(
        "Please choose a profile picture before saving. The current API requires a profile file.",
      );
      setSaving(false);
      return;
    }

    const formData = new FormData();
    formData.append("email", editDetails.email);
    formData.append("address", editDetails.address);
    formData.append("description", editDetails.description);
    formData.append("date_of_birth", editDetails.date_of_birth);
    formData.append("profile", selectedPicture);

    try {
      const token = window.localStorage.getItem("auth_token");
      const response = await fetch(
        `${import.meta.env.VITE_APIHOST}/user/profile`,
        {
          method: "PUT",
          headers: {
            authorization: token ? `Bearer ${token}` : "",
            accept: "application/json",
          },
          body: formData,
        },
      );

      if (!response.ok) {
        let responseBody = null;
        try {
          responseBody = await response.json();
        } catch {
          // The API may return an empty status response.
        }

        throw new Error(
          getErrorMessage(
            responseBody,
            `Unable to save your details (HTTP ${response.status}).`,
          ),
        );
      }

      const pictureResponse = await request("GET", "/user/profile/validate");
      if (pictureResponse && !pictureResponse.error) {
        setPicture(pictureResponse.picture || null);
      }

      setSelectedPicture(null);
      setPicturePreview(null);
      setResume((current) => ({
        ...current,
        personal_email: editDetails.email,
        address: editDetails.address,
        description: editDetails.description,
        date_of_birth: editDetails.date_of_birth,
      }));
      setSaveMessage("Your profile details have been saved.");
    } catch (saveError) {
      setError(saveError.message || "Unable to save your details.");
    } finally {
      setSaving(false);
    }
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
    ? `${import.meta.env.VITE_APIHOST}/img/${encodeURIComponent(picture)}`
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

        .profile-fields input,
        .profile-fields textarea,
        .profile-description-input {
          display: block;
          width: 100%;
          min-width: 0;
          padding: 0.45rem 0.55rem;
          border: 1px solid var(--secondary-col);
          border-radius: 8px;
          background: #fff;
          color: #111;
          font: inherit;
          font-size: 0.78rem;
          resize: vertical;
        }

        .profile-fields input {
          min-height: 34px;
        }

        .profile-description-input {
          min-height: 90px;
        }

        .profile-picture-upload {
          color: var(--primary-col);
          font-size: 0.7rem;
          cursor: pointer;
          text-align: center;
          text-decoration: underline;
        }

        .profile-picture-upload input {
          display: block;
          width: 100%;
          max-width: 130px;
          margin-top: 0.3rem;
          color: #777;
          font-size: 0.65rem;
        }

        .profile-save-actions {
          display: flex;
          justify-content: flex-end;
          margin-top: 0.8rem;
        }

        .profile-save-actions button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .profile-save-success {
          margin-top: 0.6rem;
          color: var(--primary-col);
          font-size: 0.8rem;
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
                <form
                  className="profile-edit-form"
                  onSubmit={handleSaveDetails}
                >
                  <div className="profile-personal-top">
                    <div className="profile-picture-area">
                      {picturePreview || profilePictureUrl ? (
                        <img
                          className="profile-picture"
                          src={picturePreview || profilePictureUrl}
                          alt="Profile"
                        />
                      ) : (
                        <div className="profile-picture" />
                      )}
                      <label className="profile-picture-upload">
                        Change Picture
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePictureChange}
                        />
                      </label>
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
                      <div className="profile-field full">
                        <label htmlFor="profile-email">Email Address</label>
                        <input
                          id="profile-email"
                          name="email"
                          type="email"
                          value={editDetails.email}
                          onChange={handleDetailChange}
                          required
                        />
                      </div>
                      <ProfileValue
                        label="Phone Number"
                        value={profile?.phone}
                      />
                      <div className="profile-field">
                        <label htmlFor="profile-dob">Date of Birth</label>
                        <input
                          id="profile-dob"
                          name="date_of_birth"
                          type="date"
                          value={editDetails.date_of_birth}
                          onChange={handleDetailChange}
                          required
                        />
                      </div>
                      <div className="profile-field full">
                        <label htmlFor="profile-address">Address</label>
                        <textarea
                          id="profile-address"
                          name="address"
                          value={editDetails.address}
                          onChange={handleDetailChange}
                          rows={3}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <h2 className="profile-section-title">Your Skillset</h2>
                  <textarea
                    className="profile-value profile-multiline profile-description-input"
                    name="description"
                    aria-label="Your skillset"
                    placeholder="Describe what you can do"
                    value={editDetails.description}
                    onChange={handleDetailChange}
                    rows={4}
                    required
                  />

                  {error && <p className="profile-error">{error}</p>}
                  {saveMessage && (
                    <p className="profile-save-success">{saveMessage}</p>
                  )}

                  <div className="profile-save-actions">
                    <button type="submit" className="h-prim" disabled={saving}>
                      {saving ? "Saving..." : "Save Details"}
                    </button>
                  </div>
                </form>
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
