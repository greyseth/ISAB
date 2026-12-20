import { useState } from "react";
import "../assets/css/components/popups/register-popup.css";
import PasswordInput from "../components/PasswordInput";
import request from "../util/api";
import { useContext } from "react";
import { PopupContext } from "../providers/PopupProvider";
import LoadingPopup from "./LoadingPopup";
import ErrorPopup from "./ErrorPopup";
import SuccessPopup from "./SuccessPopup";
import { useNavigate } from "react-router-dom";
import { LoginContext } from "../providers/LoginProvider";

export default function LoginPopup({ params }) {
  // params: {type: 'student'/'company'}

  const { popup, setPopup } = useContext(PopupContext);
  const { loginData, setLoginData } = useContext(LoginContext);
  let navigate = useNavigate();

  const [type, setType] = useState(params.type);
  const [inputs, setInputs] = useState({});

  const handleLogin = async () => {
    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      width: "fit-content",
      minWidth: "0px",
    });

    const res = await request("POST", "/user/login", { ...inputs, role: type });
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
      title: "Successfully Logged In",
      elements: <SuccessPopup />,
      width: "fit-content",
      minWidth: "0px",
      onClose: () => navigate(type === "student" ? "/explore" : "/employer"),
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
          className={type === "company" ? "selected" : ""}
          onClick={() => {
            setInputs({});
            setType("company");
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
          </>
        ) : (
          <>
            <input
              type="text"
              placeholder="Email"
              value={inputs.email ?? ""}
              onChange={(e) => setInputs({ ...inputs, email: e.target.value })}
            />
            <PasswordInput
              placeholder="Password"
              value={inputs.password ?? ""}
              onChange={(e) =>
                setInputs({ ...inputs, password: e.target.value })
              }
            />
          </>
        )}
      </div>

      <button
        className="h-prim"
        style={{ width: "100%" }}
        onClick={handleLogin}
      >
        LOG IN
      </button>
    </>
  );
}
