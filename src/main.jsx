import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./assets/css/index.css";
import App from "./App.jsx";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import LoginProvider from "./providers/LoginProvider.jsx";
import PopupProvider from "./providers/PopupProvider.jsx";
import AccountSetup from "./pages/AccountSetup.jsx";
import Auth from "./pages/Auth.jsx";
import Explore from "./pages/Explore.jsx";
import JobDetails from "./pages/JobDetails.jsx";
import Profile from "./pages/Profile.jsx";
import MyJobs from "./pages/MyJobs.jsx";
import Employer from "./pages/Employer.jsx";
import NotFound from "./pages/404.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        path: "/",
        element: <Auth />,
      },
      {
        path: "/explore",
        element: <Explore />,
      },
      {
        path: "/job/:id_job",
        element: <JobDetails />,
      },
      {
        path: "/profile",
        element: <Profile />,
      },
      {
        path: "/myjobs",
        element: <MyJobs />,
      },
      {
        path: "/employer",
        element: <Employer />,
      },
      {
        path: "/accountsetup",
        element: <AccountSetup />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFound />,
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LoginProvider>
      <PopupProvider>
        <RouterProvider router={router} />
      </PopupProvider>
    </LoginProvider>
  </StrictMode>,
);
