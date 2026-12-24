import "../assets/css/components/header.css";
import uinLogo from "../assets/img/uinlogo.png";
import testPfp from "../assets/img/tigrdop.jpg";
import guestIcon from "../assets/img/icons/icon_account.svg";
import { useContext } from "react";
import { LoginContext } from "../providers/LoginProvider";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Header() {
  const { loginData, setLoginData } = useContext(LoginContext);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    {
      label: "Explore",
      route: "/explore",
      student: true,
    },
    {
      label: "My Jobs",
      route: "/myjobs",
      student: true,
    },
    {
      label: "For Employers",
      route: "/employer",
      student: false,
    },
  ];

  return (
    <header>
      <img src={uinLogo} />
      <h1>Internship Sharing Board</h1>

      <div className="flex-fullgap"></div>

      {loginData ? (
        <>
          <div className="navbar-container">
            {navItems
              .filter((n) => n.student === loginData?.is_student)
              .map((n, i) => (
                <Link
                  key={i}
                  to={n.route}
                  style={{
                    textDecoration: "none",
                    fontWeight:
                      location.pathname.toLowerCase() === n.route
                        ? "bold"
                        : "normal",
                  }}
                >
                  {n.label}
                </Link>
              ))}
          </div>

          <img
            onClick={() => navigate("/profile")}
            className="pfp"
            src={
              loginData?.picture
                ? import.meta.env.VITE_APIHOST + "/img/" + loginData.picture
                : guestIcon
            }
          />
        </>
      ) : null}
    </header>
  );
}
