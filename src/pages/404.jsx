import { useNavigate } from "react-router-dom";
import "../assets/css/pages/404.css";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <section className="page-container notfound-parent">
      <h1>404</h1>
      <p>Seems like that route doesn't exist...</p>
      <button onClick={() => navigate("/")}>BACK TO APP</button>
    </section>
  );
}
