"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth, UserButton } from "@clerk/nextjs";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/calculators", label: "Calculator" },
  { href: "/feedback", label: "Feedback" },
];

export default function AppHeader() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-200/10 bg-[rgba(4,18,24,0.82)] backdrop-blur-xl">
      <div className="container-frame flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 md:py-4">
        <Link href="/" className="flex items-center gap-3">
          <span className="pill max-sm:hidden!">Clinician Workspace</span>
          <span className="display-title text-lg text-cyan-50">
            Clinical Reasoning Assistant
          </span>
        </Link>

        <nav aria-label="Main" className="order-last flex w-full gap-1 overflow-x-auto md:order-none md:ml-auto md:w-auto md:gap-2">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`shrink-0 rounded-full px-3 py-2 text-sm transition-colors md:px-4 ${
                  isActive
                    ? "bg-cyan-400/14 text-cyan-50 ring-1 ring-cyan-300/35"
                    : "text-cyan-100/75 hover:bg-cyan-400/10 hover:text-cyan-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {isLoaded && !isSignedIn ? (
          <Link href="/login" className="rounded-full px-4 py-2 text-sm text-cyan-100/75 hover:bg-cyan-400/10 hover:text-cyan-50">
            Sign In
          </Link>
        ) : null}
        {isLoaded && isSignedIn ? <UserButton /> : null}
      </div>
    </header>
  );
}
