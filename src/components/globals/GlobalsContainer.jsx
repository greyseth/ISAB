import "../../assets/css/components/popups.css";

import { useContext } from "react";
import { PopupContext } from "../../providers/PopupProvider";
import PopupRenderer from "./PopupRenderer";
import { useState } from "react";
import { LoginContext } from "../../providers/LoginProvider";
import { useEffect } from "react";
import request from "../../util/api";
import ErrorPopup from "../../popups/ErrorPopup";
import { useLocation, useNavigate } from "react-router-dom";

export default function GlobalsContainer() {
  const { popup, setPopup } = useContext(PopupContext);
  const { loginData, setLoginData } = useContext(LoginContext);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    async function getVerif() {
      const verif = await request("GET", "/user/profile/validate");
      if (verif.error)
        setPopup({
          elements: <ErrorPopup />,
          title: "Failed to validate identity",
          msg: "Some features may not work correctly",
          width: "fit-content",
          minWidth: "400px",
        });
      else {
        setLoginData(verif);
        if (location.pathname === "/") navigate("/explore");
      }
    }

    if (!window.localStorage.getItem("auth_token")) navigate("/");
    else getVerif();
  }, []);

  return (
    <>
      {popup.elements ? (
        <PopupRenderer params={popup}>{popup.elements}</PopupRenderer>
      ) : null}
    </>
  );
}
