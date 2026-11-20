"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEMO_TEACHER } from "@/lib/reviews";
import "./avatar.css";

/** The signed-in reviewer (a demo account): a circle with initials that opens their profile. */
export function ProfileAvatar({ className }: { className?: string }) {
  const here = usePathname()?.startsWith("/me") ?? false;
  return (
    <Link
      href="/me"
      className={`avatar${className ? ` ${className}` : ""}`}
      aria-label={`${DEMO_TEACHER.name}: your tools and reviews`}
      aria-current={here ? "page" : undefined}
      title="Your profile"
    >
      {DEMO_TEACHER.initials}
    </Link>
  );
}
