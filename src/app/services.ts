import { Router } from "../lib/Router";
import { ProgressStore } from "../services/ProgressStore";
import { FilmsStore } from "../services/FilmsStore";
import { SettingsStore } from "../services/SettingsStore";

/** Application singletons (composition root for runtime services). */
export const settings = new SettingsStore();
export const progress = new ProgressStore();
export const router = new Router();
export const films = new FilmsStore();
