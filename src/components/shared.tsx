import Link from "next/link";
import { ArrowLeft, ArrowRight, ClipboardList } from "lucide-react";
import type { ReactNode } from "react";

export function Back({
  href = "/tools",
  children = "Tool catalogue",
}: {
  href?: string;
  children?: ReactNode;
}) {
  return (
    <Link href={href} className="back">
      <ArrowLeft size={15} />
      {children}
    </Link>
  );
}
export function PageIntro({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-intro">
      <div>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {children}
    </div>
  );
}
export function Empty({
  title,
  text,
  label = "Discover tools",
  href = "/tools",
  pageTitle = false,
}: {
  pageTitle?: boolean;
  title: string;
  text: string;
  label?: string;
  href?: string;
}) {
  const Heading = pageTitle ? "h1" : "h2";
  return (
    <div className="empty">
      <ClipboardList size={28} />
      <Heading>{title}</Heading>
      <p>{text}</p>
      <Link href={href} className="btn dark">
        {label}
        <ArrowRight size={15} />
      </Link>
    </div>
  );
}
export function dateLabel(raw: string) {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(raw));
}
