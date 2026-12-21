import type { ReactNode } from "react";
import { LogoMark } from "./Brand";
import { Icon } from "./Icon";

export function Colophon({ repo, label, children }: { repo: string; label: string; children?: ReactNode }) {
  return (
    <footer className="colophon">
      <LogoMark size={36} />
      <p>ساخته‌شده در <b>Atelier Aura</b> · حروف: وزیرمتن (OFL)</p>
      <a href={repo} rel="noopener" className="gh"><Icon name="github" size={18} /><span>{label}</span></a>
      {children}
    </footer>
  );
}
