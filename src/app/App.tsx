import { useEffect } from "react";
import { useStore } from "../lib/Store";
import { Library } from "../ui/Library";
import { Reader } from "../ui/Reader";
import { FilmsPage } from "../ui/films/FilmsPage";
import { router } from "./services";

export function App() {
  const route = useStore(router);
  useEffect(() => { if (route.name === "library" || route.name === "films") window.scrollTo(0, 0); }, [route.name]);
  if (route.name === "read") return <Reader initialKey={route.key} />;
  if (route.name === "films") return <FilmsPage routeId={route.id} routeCode={Boolean(route.code)} />;
  return <Library />;
}
