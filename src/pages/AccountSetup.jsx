import { useContext, useEffect, useRef, useState } from "react";
import "../assets/css/pages/accsetup.css";

import testImg from "../assets/img/tigrdop.jpg";
import iconGuest from "../assets/img/icons/icon_account.svg";
import iconAdd from "../assets/img/icons/icon_add.svg";
import iconRemove from "../assets/img/icons/icon_remove.svg";
import { useNavigate } from "react-router-dom";
import { PopupContext } from "../providers/PopupProvider";
import LoadingPopup from "../popups/LoadingPopup";
import ErrorPopup from "../popups/ErrorPopup";
import request from "../util/api";
import Step2 from "./accountsetup/Step2";
import Step3 from "./accountsetup/Step3";
import Step4 from "./accountsetup/Step4";
import {
  buildEducationBody,
  buildExperienceBody,
  buildPersonalForm,
  buildScheduleBody,
  initialPersonalInput,
  PERSONAL_LINKS,
  validateEducation,
  validateExperience,
  validatePersonal,
} from "./accountsetup/helpers";

// same size options the register popup uses
const popupSize = { width: "fit-content", minWidth: "0px" };

// account setup page for students to put their data
export default function AccountSetup() {
  const { setPopup } = useContext(PopupContext);
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  // steps that were already sent to the API. The API can only add data (it has
  // no update/delete), so a saved step is shown read-only to avoid duplicates
  const [saved, setSaved] = useState({});
  const resumeId = useRef(null);

  // The input of every step lives here, so going back and forth between steps
  // never loses what was typed
  const [stepInputs, setStepInputs] = useState({
    1: initialPersonalInput,
    2: { entries: [] },
    3: { entries: [] },
    4: { schedule: null }, // null until the schedule has been created
  });

  // works like a normal setState (value or updater function) for a single step
  const setterFor = (n) => (update) =>
    setStepInputs((all) => ({
      ...all,
      [n]: typeof update === "function" ? update(all[n]) : update,
    }));

  const showError = (title, msg) => {
    setPopup({
      title,
      elements: <ErrorPopup params={{ msg }} />,
      ...popupSize,
    });
    return false;
  };

  // steps 2 and 3 need the id of the resume that step 1 created
  const getResumeId = async () => {
    if (resumeId.current) return resumeId.current;

    const res = await request("GET", "/user/setup/progress");
    resumeId.current = res?.id_resume ?? null;
    return resumeId.current;
  };

  // Sends one step to the API. makeBody returns the request body, or null when
  // the resume couldn't be found. Resolves to true when the step was saved.
  const saveStep = async (n, endpoint, makeBody) => {
    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      notDismissable: true,
      ...popupSize,
    });

    const body = await makeBody();
    if (!body)
      return showError(
        "Couldn't save your details",
        "We couldn't find your resume. Please complete the previous steps first.",
      );

    const res = await request("POST", endpoint, body);
    if (res?.error)
      return showError(
        "Couldn't save your details",
        "Something went wrong while saving. Please try again.",
      );

    setPopup({});
    setSaved((s) => ({ ...s, [n]: true }));
    return true;
  };

  const invalid = (msg) => showError("Please check your details", msg);

  const stepComponents = [
    {
      component: (
        <Step1
          stepInput={stepInputs[1]}
          setStepInput={setterFor(1)}
          locked={!!saved[1]}
        />
      ),
      onSubmit: async () => {
        if (saved[1]) return true;
        const error = validatePersonal(stepInputs[1]);
        if (error) return invalid(error);

        return saveStep(1, "/user/setup/1", async () =>
          buildPersonalForm(stepInputs[1]),
        );
      },
    },
    {
      component: (
        <Step2 stepInput={stepInputs[2]} setStepInput={setterFor(2)} />
      ),
      onSubmit: async () => {
        if (saved[2]) return true;
        const error = validateEducation(stepInputs[2].entries);
        if (error) return invalid(error);

        return saveStep(2, "/user/setup/2", async () => {
          const id_resume = await getResumeId();
          return id_resume
            ? buildEducationBody(id_resume, stepInputs[2].entries)
            : null;
        });
      },
    },
    {
      component: (
        <Step3 stepInput={stepInputs[3]} setStepInput={setterFor(3)} />
      ),
      onSubmit: async () => {
        if (saved[3]) return true;
        const entries = stepInputs[3].entries;
        const error = validateExperience(entries);
        if (error) return invalid(error);

        // work experience is optional: nothing to send when there are no entries
        if (entries.length < 1) return true;

        return saveStep(3, "/user/setup/3", async () => {
          const id_resume = await getResumeId();
          return id_resume ? buildExperienceBody(id_resume, entries) : null;
        });
      },
    },
    {
      component: (
        <Step4 stepInput={stepInputs[4]} setStepInput={setterFor(4)} />
      ),
      onSubmit: async () => {
        if (saved[4]) return true;
        if (stepInputs[4].schedule === null)
          return invalid("Please create your schedule first.");

        return saveStep(4, "/user/profile/schedule", async () =>
          buildScheduleBody(stepInputs[4].schedule),
        );
      },
    },
  ];

  const handleContinue = async () => {
    if (submitting) return;

    setSubmitting(true);
    const success = await stepComponents[step - 1].onSubmit();
    setSubmitting(false);
    if (!success) return;

    if (step < stepComponents.length) setStep((s) => s + 1);
    else navigate("/explore");
  };

  return (
    <>
      <section className="page-container accsetup-parent">
        <div className="step-container">
          <div className="step-content">
            <fieldset className="step-fieldset" disabled={!!saved[step]}>
              {saved[step] ? (
                <p className="step-saved-note">
                  This step has already been saved.
                </p>
              ) : null}
              {stepComponents[step - 1].component}
            </fieldset>
          </div>

          <div className="step-controls">
            <button
              disabled={step === 1 || submitting}
              onClick={() => setStep((s) => s - 1)}
            >
              Previous
            </button>
            <div style={{ flexGrow: "1" }}></div>
            <p>
              Step {step}/{stepComponents.length}
            </p>
            <button disabled={submitting} onClick={handleContinue}>
              Continue
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function Step1({ stepInput, setStepInput, locked }) {
  const { setPopup } = useContext(PopupContext);
  const pictureInput = useRef(null);

  const [titleInput, setTitleInput] = useState("");
  const [skillInput, setSkillInput] = useState({ inputting: false, value: "" });
  const skillInputField = useRef(null);

  useEffect(() => {
    if (skillInput.inputting) skillInputField.current.focus();
  }, [skillInput]);

  const addTitle = () => {
    const title = titleInput.trim();
    if (title && !stepInput.title.includes(title)) {
      setStepInput((s) => ({ ...s, title: [...s.title, title] }));
      setTitleInput("");
    }
  };

  const addSkill = () => {
    const skill = skillInput.value.trim();
    if (skill && !stepInput.skill.includes(skill))
      setStepInput((si) => ({ ...si, skill: [...si.skill, skill] }));
    setSkillInput({ inputting: false, value: "" });
  };

  const choosePicture = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024)
      return setPopup({
        title: "Can't use that picture",
        elements: (
          <ErrorPopup params={{ msg: "Please choose an image up to 5 MB." }} />
        ),
        width: "fit-content",
        minWidth: "0px",
      });

    if (stepInput.picturePreview) URL.revokeObjectURL(stepInput.picturePreview);
    setStepInput((si) => ({
      ...si,
      picture: file,
      picturePreview: URL.createObjectURL(file),
    }));
  };

  return (
    <>
      <h1>Tell us about yourself</h1>

      <p>Personal Details</p>
      <div className="personal-details-container">
        <div className="input">
          <input
            placeholder="Personal email address"
            value={stepInput.email}
            onChange={(e) =>
              setStepInput((si) => ({
                ...si,
                email: e.target.value,
              }))
            }
          />
          <input
            placeholder="Date of Birth"
            type={stepInput.date_of_birth ? "date" : "text"}
            onFocus={(e) => {
              e.target.type = "date";
              e.target.showPicker();
            }}
            onClick={(e) => e.target.showPicker()}
            onBlur={(e) => {
              if (!e.target.value) e.target.type = "text";
            }}
            value={stepInput.date_of_birth}
            onChange={(e) =>
              setStepInput({ ...stepInput, date_of_birth: e.target.value })
            }
          />
          <textarea
            placeholder="Address"
            style={{ resize: "none", flexGrow: "1" }}
            value={stepInput.address}
            onChange={(e) =>
              setStepInput({ ...stepInput, address: e.target.value })
            }
          />

          <p>Skillset</p>
          <textarea
            placeholder="Describe yourself"
            style={{ resize: "none", flexGrow: "1" }}
            value={stepInput.description}
            onChange={(e) =>
              setStepInput({ ...stepInput, description: e.target.value })
            }
          />

          <div className="title-add">
            <input
              placeholder="Input New Job Title"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTitle();
                }
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <img
                style={{ width: "100%", height: "auto", cursor: "pointer" }}
                src={iconAdd}
                onClick={addTitle}
              />
            </div>
          </div>
          {stepInput.title.map((t, i) => (
            <div className="title-add" key={i}>
              <input placeholder="Job Title" value={t} readOnly />
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <img
                  style={{
                    width: "100%",
                    height: "auto",
                    cursor: "pointer",
                  }}
                  src={iconRemove}
                  onClick={() =>
                    setStepInput((s) => ({
                      ...s,
                      title: s.title.filter((tt) => tt !== t),
                    }))
                  }
                />
              </div>
            </div>
          ))}

          <div className="skills-container">
            {stepInput.skill.map((s, i) => (
              <button
                onClick={() =>
                  setStepInput((si) => ({
                    ...si,
                    skill: si.skill.filter((ss) => ss !== s),
                  }))
                }
                key={i}
              >
                {s}
              </button>
            ))}
            {skillInput.inputting ? (
              <button>
                <input
                  ref={skillInputField}
                  className="nostyle"
                  placeholder="Type skill"
                  value={skillInput.value}
                  onChange={(e) =>
                    setSkillInput({ ...skillInput, value: e.target.value })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                />
              </button>
            ) : null}
            <button
              className="add"
              onClick={() => setSkillInput({ ...skillInput, inputting: true })}
            >
              + Add Skill
            </button>
          </div>

          <p>Personal Links (optional)</p>
          <div className="links-grid">
            {PERSONAL_LINKS.map(({ key, label }) => (
              <input
                key={key}
                placeholder={`${label} link`}
                aria-label={`${label} link`}
                value={stepInput[key]}
                onChange={(e) =>
                  setStepInput((si) => ({ ...si, [key]: e.target.value }))
                }
              />
            ))}
          </div>
        </div>
        <div className="picture-change">
          <img
            src={stepInput.picturePreview ?? iconGuest}
            onClick={() => !locked && pictureInput.current.click()}
          />
          <p onClick={() => !locked && pictureInput.current.click()}>
            Edit Picture
          </p>
          <input
            ref={pictureInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              choosePicture(e.target.files[0]);
              e.target.value = ""; // allows picking the same file again
            }}
          />
        </div>
      </div>
    </>
  );
}
