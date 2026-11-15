import { BookOpen, Fingerprint, ShieldCheck } from "lucide-react";
import { dimensions, type Badge, type Status } from "@/lib/rubric";
export const dimensionIcons = [ShieldCheck, Fingerprint, BookOpen];
export function tone(status: Status) {
  return status === "Meets standard"
    ? "good"
    : status === "Concerns found"
      ? "concern"
      : "missing";
}
export function BadgeList({ badges }: { badges: Badge[] }) {
  return (
    <ul className="badge-list">
      {badges.map((b) => {
        const Icon = dimensionIcons[dimensions.indexOf(b.dimension)];
        return (
          <li key={b.dimension}>
            <span>
              <Icon size={15} />
              {b.dimension}
            </span>
            <span className={"small-status " + tone(b.status)}>
              <i />
              {b.status}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
