import { useState } from "react";
import "../assets/css/components/popups/register-popup.css";
import PasswordInput from "../components/PasswordInput";
import { useContext } from "react";
import { PopupContext } from "../providers/PopupProvider";
import LoadingPopup from "./LoadingPopup";
import ErrorPopup from "./ErrorPopup";
import request from "../util/api";
import SuccessPopup from "./SuccessPopup";
import { useNavigate } from "react-router-dom";
import { LoginContext } from "../providers/LoginProvider";

export default function RegisterPopup({ params }) {
  // params: {type: 'student'/'employer'}

  const { popup, setPopup } = useContext(PopupContext);
  const { loginData, setLoginData } = useContext(LoginContext);
  let navigate = useNavigate();

  const [type, setType] = useState(params.type);
  const [inputs, setInputs] = useState({});

  const handleRegister = async () => {
    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      width: "fit-content",
      minWidth: "0px",
    });

    const res = await request("POST", "/user/register", {
      ...inputs,
      role: type,
    });
    if (res.error)
      return setPopup({
        elements: <ErrorPopup />,
        // hideHeader: true,
        width: "fit-content",
        minWidth: "0px",
      });

    window.localStorage.setItem("auth_token", res.auth_token);
    const verif = await request("GET", "/user/profile/validate");
    if (verif.error)
      setPopup({
        elements: <ErrorPopup />,
        title: "Failed to validate identity",
        msg: "Some features may not work correctly",
      });
    else setLoginData(verif);

    setPopup({
      title: "Successfully Registered",
      elements: <SuccessPopup />,
      width: "fit-content",
      minWidth: "0px",
      onClose:
        type === "student"
          ? () => navigate("/accountsetup")
          : () => navigate("/employer"),
    });
  };

  return (
    <>
      <div className="type-chooser">
        <button
          className={type === "student" ? "selected" : ""}
          onClick={() => {
            setInputs({});
            setType("student");
          }}
        >
          STUDENT
        </button>
        <button
          className={type === "employer" ? "selected" : ""}
          onClick={() => {
            setInputs({});
            setType("employer");
          }}
        >
          EMPLOYER
        </button>
      </div>

      <div className="input-form">
        {type == "student" ? (
          <>
            <input
              type="text"
              placeholder="Student NIM"
              value={inputs.nim ?? ""}
              onChange={(e) => setInputs({ ...inputs, nim: e.target.value })}
            />
            <PasswordInput
              placeholder="Password"
              value={inputs.password ?? ""}
              onChange={(e) =>
                setInputs({ ...inputs, password: e.target.value })
              }
            />
            <PasswordInput
              placeholder="Confirm Password"
              value={inputs.confPassword ?? ""}
              onChange={(e) =>
                setInputs({ ...inputs, confPassword: e.target.value })
              }
            />
          </>
        ) : (
          <>
            <div
              style={{
                width: "100%",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: ".5rem",
                marginBottom: ".5rem",
              }}
            >
              <input
                type="text"
                placeholder="First name"
                value={inputs.first_name ?? ""}
                onChange={(e) =>
                  setInputs({ ...inputs, first_name: e.target.value })
                }
              />
              <input
                type="text"
                placeholder="Last name"
                value={inputs.last_name ?? ""}
                onChange={(e) =>
                  setInputs({ ...inputs, last_name: e.target.value })
                }
              />
            </div>
            <input
              type="text"
              placeholder="Email"
              value={inputs.email ?? ""}
              onChange={(e) => setInputs({ ...inputs, email: e.target.value })}
            />
            <input
              type="text"
              placeholder="Phone Number"
              value={inputs.phone ?? ""}
              onChange={(e) => setInputs({ ...inputs, phone: e.target.value })}
            />
            <input
              type="text"
              placeholder="Company Name"
              value={inputs.company ?? ""}
              onChange={(e) =>
                setInputs({ ...inputs, company: e.target.value })
              }
            />
            <PasswordInput
              placeholder="Password"
              value={inputs.password ?? ""}
              onChange={(e) =>
                setInputs({ ...inputs, password: e.target.value })
              }
            />
            <PasswordInput
              placeholder="Confirm Password"
              value={inputs.confPassword ?? ""}
              onChange={(e) =>
                setInputs({ ...inputs, confPassword: e.target.value })
              }
            />
          </>
        )}
      </div>

      <button
        className="h-prim"
        style={{ width: "100%" }}
        onClick={handleRegister}
      >
        REGISTER
      </button>
    </>
  );
}
