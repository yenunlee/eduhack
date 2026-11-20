import { SessionShell } from "@/components/session/shell";

/** Every product route shares the shell: the conversation, the orb, the header and the pill. */
export default function SessionLayout({ children }: { children: React.ReactNode }) {
  return <SessionShell>{children}</SessionShell>;
}
