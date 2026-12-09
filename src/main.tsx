import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Securite : si l'app plante, on affiche l'erreur au lieu d'une page blanche
window.addEventListener("error", (e) => {
  const el = document.getElementById("root");
  if (el && !el.innerHTML) {
    el.innerHTML = "<div style='font-family:system-ui;padding:24px'>Erreur de chargement : " + String(e.message || e.error || "inconnue") + "<br/>Ouvre F12 > Console pour voir le detail.</div>";
  }
});

const rootEl = document.getElementById("root");
if (!rootEl) {
  document.body.innerHTML = "<div style='font-family:system-ui;padding:24px'>Erreur : div id=root introuvable dans index.html. Il faut &lt;div id=\"root\"&gt;&lt;/div&gt; dans index.html.</div>";
} else {
  createRoot(rootEl).render(<React.StrictMode><App /></React.StrictMode>);
}
