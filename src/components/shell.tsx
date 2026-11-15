"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Monitor, Plus, X } from "lucide-react";
import { BrandMark } from "./art";
import { RollLabel } from "./motion";
import { useWorkspace } from "./workspace";

const links = [
  ["/tools", "Discover"],
  ["/reports", "My reports"],
  ["/account", "Account"],
];

export function Header() {
  const path = usePathname(),
    [menuPath, setMenuPath] = useState<string | null>(null),
    header = useRef<HTMLElement>(null),
    menuButton = useRef<HTMLButtonElement>(null);
  const open = menuPath === path;
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    let frame = 0,
      last = window.scrollY,
      travel = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY,
        delta = y - last;
      last = y;
      if (Math.sign(delta) !== Math.sign(travel)) travel = 0;
      travel += delta;
      el.classList.toggle("scrolled", y > 16);
      if (y < 64 || travel < -12 || open || el.contains(document.activeElement))
        el.classList.remove("nav-away");
      else if (travel > 36) el.classList.add("nav-away");
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [open]);
  const navigation = links.map(([href, label]) => (
    <Link
      key={href}
      href={href}
      aria-current={path.startsWith(href) ? "page" : undefined}
      onClick={() => setMenuPath(null)}
    >
      {label}
    </Link>
  ));
  return (
    <header
      ref={header}
      className="site-header"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setMenuPath(null);
          menuButton.current?.focus();
        }
      }}
    >
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="nav-wrap">
        <Link
          href="/tools"
          className="brand"
          aria-label="EduX home"
          onClick={() => setMenuPath(null)}
        >
          <BrandMark />
          EduX
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation}
        </nav>
        <div className="nav-actions">
          <Link
            href="/submit"
            className="btn dark compact"
            onClick={() => setMenuPath(null)}
          >
            <Plus size={15} />
            <RollLabel>Submit a tool</RollLabel>
          </Link>
          <button
            ref={menuButton}
            className="menu-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setMenuPath(open ? null : path)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          className="mobile-nav"
          id="mobile-menu"
          aria-label="Mobile navigation"
        >
          {navigation}
        </nav>
      )}
    </header>
  );
}
function Appearance() {
  const select = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const sync = () => {
      if (select.current)
        select.current.value =
          document.documentElement.dataset.theme || "system";
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  return (
    <label className="appearance">
      <Monitor size={15} />
      <select
        ref={select}
        aria-label="Appearance"
        defaultValue="system"
        onChange={(e) => {
          const mode = e.target.value;
          if (mode === "system") delete document.documentElement.dataset.theme;
          else document.documentElement.dataset.theme = mode;
          try {
            localStorage.setItem("edux-appearance", mode);
          } catch {
            /* The selection still applies to this page. */
          }
        }}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      <ChevronDown size={13} />
    </label>
  );
}
export function Footer() {
  const { notice, user } = useWorkspace();
  return (
    <footer className="footer">
      <div className="footer-row wide-width">
        <Link className="brand" href="/tools">
          <BrandMark />
          EduX
        </Link>
        <div>
          <Link href="/guide">Evaluation guide</Link>
          {user?.role === "reviewer" && (
            <Link href="/review">Assigned reviews</Link>
          )}
          {user?.role === "moderator" && (
            <Link href="/moderation">Moderation</Link>
          )}
          <Appearance />
        </div>
      </div>
      {notice && <p role="status">{notice}</p>}
    </footer>
  );
}
