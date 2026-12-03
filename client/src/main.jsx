import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";
import "./about.css";
import "./home.css";
import "./contact.css";
import "./footer.css";
import "./admin.css";
import "./admin-appointments.css";
import "./admin-settings.css";
import "./theme.css";
import "./typography.css";
import "./schedule-editor.css";
import "./service-pages.css";
import "./page-builder.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>
);