import Link from "next/link";
import Logo from "@/components/Logo";

/* The landing page's floating pill navigation. */
export default function ArcHeader() {
  return (
    <header className="arc-nav-wrap">
      <nav className="arc-nav" aria-label="Main">
        <Link href="/" className="arc-brand" aria-label="BoardPrep home">
          <Logo />
          <b>BoardPrep</b>
        </Link>
        <ul className="arc-links">
          <li><a href="#features">Features</a></li>
          <li><a href="#how">How it works</a></li>
          <li><a href="#school">Our school</a></li>
        </ul>
        <Link href="/team" className="arc-meet">Meet the team</Link>
        <Link href="/login" className="arc-pill">Log in</Link>
      </nav>
    </header>
  );
}
