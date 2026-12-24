import { invariant } from "@eoussama/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./components/layout/app/App.tsx";

import "./styles/main.css";



const root = document.getElementById("root");

invariant(root, "The page has no root element to render the editor into");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
