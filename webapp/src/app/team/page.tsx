import Link from "next/link";
import type { Metadata } from "next";
import "@/styles/landing.css";
import AnimatedContent from "@/components/reactbits/AnimatedContent/AnimatedContent";
import LandingFx from "@/components/landing/LandingFx";
import LandingHeader from "@/components/landing/LandingHeader";
import TeamMap from "@/components/landing/TeamMap";

export const metadata: Metadata = {
  title: "Team | BoardPrep",
  description: "The student-led team and mentor behind BoardPrep.",
};

export default function TeamPage() {
  return (
    <main className="land">
      <LandingFx />
      <LandingHeader active="team" />

      <section className="land-team page" aria-labelledby="team-h">
        <div className="land-wrap">
          <AnimatedContent distance={40}>
            <h1 id="team-h" className="land-page-h">The people behind BoardPrep</h1>
            <p className="land-intro">A student-led team with a mentor.</p>
          </AnimatedContent>
          <AnimatedContent distance={40} scale={0.98}>
            <TeamMap />
          </AnimatedContent>
          <footer className="land-foot">
            <span>
              <Link href="/">Back to the idea</Link>
            </span>
            <span>
              <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link>
            </span>
          </footer>
        </div>
      </section>
    </main>
  );
}
