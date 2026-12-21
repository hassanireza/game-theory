import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/page.css";
import "./styles/reader.css";
import "./styles/library.css";
import "./styles/films.css";

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);

if ("serviceWorker" in navigator && location.protocol !== "file:" && !location.hostname.match(/^(localhost|127\.)/)) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => undefined));
}
