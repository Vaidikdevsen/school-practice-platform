import Link from "next/link";
import Logo from "@/components/Logo";

/*
 * The top bar for the landing and team pages: the logo sits in a tab with rounded top corners and a soft inside
 * corner that joins a single underline, and only three links stay: the idea, the team, and login.
 */
export default function LandingHeader({ active }: { active?: "idea" | "team" }) {
  return (
    <header className="land-top">
      <div className="land-wrap land-top-in">
        <Link href="/" className="land-tab" aria-label="BoardPrep home">
          <Logo />
          <b>BoardPrep</b>
        </Link>
        <nav className="land-nav" aria-label="Main">
          <Link href="/#idea" aria-current={active === "idea" ? "page" : undefined} className={active === "idea" ? "is-now" : undefined}>
            The idea
          </Link>
          <Link href="/team" aria-current={active === "team" ? "page" : undefined} className={active === "team" ? "is-now" : undefined}>
            Team
          </Link>
          <Link href="/login" className="land-login keep">Log in</Link>
        </nav>
      </div>
    </header>
  );
}
