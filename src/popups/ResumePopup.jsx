import { useEffect, useState } from "react";
import "../assets/css/pages/employer.css";
import request from "../util/api";
import { yearOf } from "../pages/employer/helpers";
import { PERSONAL_LINKS } from "../pages/accountsetup/helpers";
import accountIcon from "../assets/img/icons/icon_account.svg";

// Shows the contact details and resume of an applicant.
// Usage:
// setPopup({
//   title: "Applicant name",
//   width: "min(700px, 90vw)",
//   elements: <ResumePopup params={{ id_user: 3 }} />,
// });
export default function ResumePopup({ params }) {
  const [data, setData] = useState({ loading: true });

  useEffect(() => {
    const load = async () => {
      const [profile, resume] = await Promise.all([
        request("GET", `/user/profile/${params.id_user}`),
        request("GET", `/user/profile/resume/${params.id_user}`),
      ]);

      setData({
        loading: false,
        profile: profile?.error ? null : profile,
        resume: resume?.error ? null : resume,
      });
    };
    load();
  }, [params.id_user]);

  if (data.loading) return <p className="resume-message">Loading...</p>;
  const { profile, resume } = data;

  return (
    <div className="resume-popup">
      {profile ? (
        <section>
          <h3>Contact</h3>
          <p>{profile.email}</p>
          <p>{profile.phone}</p>
        </section>
      ) : null}

      {!resume ? (
        <p className="resume-message">
          This applicant hasn't added a resume yet.
        </p>
      ) : (
        <>
          <section>
            <h3>About</h3>
            <img
              src={
                resume.picture
                  ? `${import.meta.env.VITE_APIHOST}/img/${resume.picture}`
                  : accountIcon
              }
              className="pfp"
            />
            {resume.personal_email ? <p>{resume.personal_email}</p> : null}
            {resume.address ? <p>{resume.address}</p> : null}
            {resume.description ? <p>{resume.description}</p> : null}
          </section>

          {PERSONAL_LINKS.some(({ key }) => /^https?:\/\//i.test(resume[key] ?? "")) ? (
            <section>
              <h3>Links</h3>
              <div className="chip-row">
                {PERSONAL_LINKS.filter(({ key }) => /^https?:\/\//i.test(resume[key] ?? "")).map(
                  ({ key, label }) => (
                    <a
                      key={key}
                      className="resume-link"
                      href={resume[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {label}
                    </a>
                  ),
                )}
              </div>
            </section>
          ) : null}

          <section>
            <h3>Education</h3>
            {resume.education.length < 1 ? <p>No education added.</p> : null}
            {resume.education.map((e, i) => (
              <div className="resume-item" key={i}>
                <p>
                  <b>{e.institution}</b> ({e.level})
                </p>
                <p className="resume-sub">
                  {yearOf(e.start_date)} -{" "}
                  {e.end_date ? yearOf(e.end_date) : "Present"}
                </p>
              </div>
            ))}
          </section>

          <section>
            <h3>Work Experience</h3>
            {resume.experience.length < 1 ? (
              <p>No work experience added.</p>
            ) : null}
            {resume.experience.map((e, i) => (
              <div className="resume-item" key={i}>
                <p>
                  <b>{e.institution}</b> ({e.type})
                </p>
                <p>{e.role}</p>
                <p className="resume-sub">
                  {e.location ? `${e.location} · ` : ""}
                  {yearOf(e.start_date)} -{" "}
                  {e.end_date ? yearOf(e.end_date) : "Present"}
                </p>
                {e.description ? <p>{e.description}</p> : null}
                {e.skills?.length > 0 ? (
                  <div className="chip-row">
                    {e.skills.map((s) => (
                      <span className="chip" key={s}>
                        {s}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
