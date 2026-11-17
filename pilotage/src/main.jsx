import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { store } from "./lib/format.js";
import App from "./App.jsx";
import "./styles.css";

// Thème choisi appliqué avant le premier rendu (pas de flash clair → sombre)
const theme = store.get("pilotage-theme", null);
if (theme) document.documentElement.dataset.theme = theme;

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
