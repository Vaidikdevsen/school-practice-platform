import Link from "next/link";
import Image from "next/image";
import "@/styles/arc.css";
import Icon from "@/components/Icon";
import ArcFx from "@/components/landing/ArcFx";
import ArcHeader from "@/components/landing/ArcHeader";
import ArcBlocks from "@/components/landing/ArcBlocks";

const SCHOOL = "Chinmaya Vidyalaya, Bokaro Steel City";

const features = [
  {
    title: "Real CBSE papers",
    desc: "Previous-year papers for Class 10 and 12, organized by year and subject, ready on any phone.",
    img: "/landing/pyqs-preview.webp",
    w: 1200,
    h: 750,
    alt: "BoardPrep Previous-year papers screen showing CBSE year folders and Class 10 papers",
    tag: "PYQs",
  },
  {
    title: "Timed mock tests",
    desc: "Full papers under exam conditions with a live countdown timer, marked the moment you submit.",
    img: "/landing/mock-test-preview.webp",
    w: 1200,
    h: 750,
    alt: "BoardPrep full-screen timed mock test showing countdown timer, question palette, and MCQ card",
    tag: "Exam mode",
  },
  {
    title: "Ask the AI tutor",
    desc: "Stuck on a concept or numerical? Open Ask AI from any screen and get step-by-step explanations.",
    img: "/landing/ai-tutor-preview.webp",
    w: 1517,
    h: 948,
    alt: "BoardPrep Ask AI tutor panel open over the Previous-year papers page, with a glowing particle orb and prompt bar",
    tag: "AI tutor",
  },
  {
    title: "Doubts, answered by teachers",
    desc: "Pick your subject, post where you got stuck, and your teacher replies right there—nothing gets lost.",
    img: "/landing/doubts-preview.webp",
    w: 1200,
    h: 750,
    alt: "BoardPrep Doubts screen with subject selector pills and doubt submission form",
    tag: "Teacher Q&A",
  },
];

const steps = [
  { n: "1", h: "Teachers publish", p: "A mock test, a revision sheet or the question of the day, for a class, in minutes. AI can draft questions from a photo or PDF." },
  { n: "2", h: "Students practise", p: "Real papers and timed tests on any phone, with a daily streak and a class rank that reward showing up." },
  { n: "3", h: "The school sees progress", p: "Class averages, active students and weak chapters, as they happen." },
];

const chai = [
  { h: "Simple", p: "One menu and nothing to work out. A student opens it and knows where to start." },
  { h: "Always open", p: "Papers and tests wait for the student, on any evening or holiday before the exam." },
  { h: "Within everyone\u2019s reach", p: "It runs on the phone or laptop a student already has. Nothing to install." },
];

/* A clay kulhad of chai: steam rises, the chai shimmers, and the cup bobs gently. Still for reduced motion. */
function Kulhad() {
  return (
    <svg className="kulhad" viewBox="0 0 220 240" aria-hidden="true">
      <defs>
        <linearGradient id="kl-clay" x1="0" x2="1">
          <stop offset="0" stopColor="#8f3b22" />
          <stop offset="0.45" stopColor="#c4643d" />
          <stop offset="0.7" stopColor="#b2532f" />
          <stop offset="1" stopColor="#7a311b" />
        </linearGradient>
        <radialGradient id="kl-chai" cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#e3a467" />
          <stop offset="1" stopColor="#a9652f" />
        </radialGradient>
        <radialGradient id="kl-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="rgba(234,90,21,0.45)" />
          <stop offset="1" stopColor="rgba(234,90,21,0)" />
        </radialGradient>
      </defs>
      <ellipse className="kl-glow" cx="110" cy="150" rx="105" ry="80" fill="url(#kl-glow)" />
      <g className="kl-steam">
        <path className="s1" d="M86 78c-12-14 12-22 0-38s10-24 2-36" />
        <path className="s2" d="M110 74c-12-14 12-22 0-38s10-24 2-36" />
        <path className="s3" d="M134 78c-12-14 12-22 0-38s10-24 2-36" />
      </g>
      <g className="kl-cup">
        <ellipse cx="110" cy="214" rx="58" ry="9" fill="rgba(0,0,0,0.45)" />
        <path d="M52 96 L70 204 Q110 216 150 204 L168 96 Z" fill="url(#kl-clay)" />
        <path d="M58 132 Q110 142 162 132 L160 142 Q110 152 60 142 Z" fill="rgba(0,0,0,0.18)" />
        <path d="M66 176 Q110 184 154 176" stroke="rgba(255,220,190,0.18)" strokeWidth="2" fill="none" />
        <path d="M74 104 L84 196" stroke="rgba(255,230,210,0.22)" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="110" cy="96" rx="58" ry="13" fill="#9a4426" />
        <ellipse className="kl-chai" cx="110" cy="97" rx="50" ry="9.5" fill="url(#kl-chai)" />
        <ellipse className="kl-foam" cx="98" cy="95" rx="16" ry="3" fill="rgba(255,240,220,0.45)" />
      </g>
    </svg>
  );
}

export default function HomePage() {
  return (
    <main className="arc">
      <ArcFx />
      <ArcHeader />

      {/* hero */}
      <section id="top" className="arc-hero" aria-labelledby="hero-h">
        <div className="arc-grid" aria-hidden="true" />
        <ArcBlocks />
        <div className="arc-wrap arc-hero-in">
          <a className="arc-badge" href="#features">
            <em>New</em>
            <span>Ask the AI tutor with a photo or PDF</span>
            <Icon name="chevron" size={14} />
          </a>
          <h1 id="hero-h">Know how ready your board class is</h1>
          <p className="arc-lead">
            BoardPrep is one platform where Class 10 and 12 students practise real CBSE papers every day, teachers publish
            tests in minutes, and school leaders see where every class stands.
          </p>
          <div className="arc-cta">
            <Link className="arc-pill big" href="/login">
              Log in <Icon name="chevron" size={16} />
            </Link>
            <a className="arc-ghost" href="#how">See how it works</a>
          </div>
        </div>

        <figure className="arc-app arc-wrap" aria-label="BoardPrep student study dashboard">
          <div className="arc-app-shot">
            <Image
              src="/landing/dashboard-preview.webp"
              width={1890}
              height={945}
              quality={90}
              priority
              sizes="(max-width: 960px) 100vw, 1150px"
              alt="BoardPrep student dashboard showing Question of the Day, practice cards, and Ask AI"
            />
          </div>
        </figure>
      </section>

      {/* features */}
      <section id="features" className="arc-sec" aria-labelledby="feat-h">
        <div className="arc-wrap">
          <div className="arc-head" data-arc>
            <h2 id="feat-h">The core of BoardPrep</h2>
            <p>Four things, done simply.</p>
          </div>
          <div className="arc-bento">
            {features.map((f) => (
              <article key={f.title} className="arc-card" data-arc>
                <div className="arc-viz shot">
                  <Image
                    src={f.img}
                    width={f.w}
                    height={f.h}
                    quality={90}
                    sizes="(max-width: 960px) 100vw, 640px"
                    alt={f.alt}
                  />
                </div>
                <div className="arc-card-foot">
                  <div>
                    <span className="arc-card-tag">{f.tag}</span>
                    <h3>{f.title}</h3>
                    <p>{f.desc}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="arc-sec" aria-labelledby="how-h">
        <div className="arc-wrap">
          <div className="arc-head" data-arc>
            <h2 id="how-h">How it works</h2>
          </div>
          <ol className="arc-steps3">
            {steps.map((s) => (
              <li key={s.n} data-arc>
                <span className="arc-num">{s.n}</span>
                <h3>{s.h}</h3>
                <p>{s.p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* the chai pitch */}
      <section id="chai" className="arc-sec" aria-labelledby="chai-h">
        <div className="arc-wrap">
          <div className="arc-chai" data-arc>
            <div className="arc-chai-text">
              <span className="arc-num">Our pitch</span>
              <h2 id="chai-h">The chai stall of board-exam practice</h2>
              <p>
                Think of the chai stall at the corner of your street. No appointment, no membership, no manual. You walk up,
                get what you came for, and carry on with your day. Board-exam practice should feel the same.
              </p>
              <ul>
                {chai.map((q) => (
                  <li key={q.h}><b>{q.h}</b><span>{q.p}</span></li>
                ))}
              </ul>
            </div>
            <Kulhad />
          </div>
        </div>
      </section>

      {/* proof: it is running at our school */}
      <section id="school" className="arc-sec" aria-labelledby="school-h">
        <div className="arc-wrap">
          <div className="arc-school-card" data-arc>
            <Image src="/chinmaya-logo.webp" width={280} height={480} sizes="(max-width: 700px) 96px, 150px" alt="Chinmaya Vidyalaya crest" />
            <div>
              <h2 id="school-h">Already in use at {SCHOOL}</h2>
              <p>
                Class 10 and Class 12 students and teachers sign in with their school email and registration number or Employee ID.
                It was built by students of the school with a mentor, in a steel town, for the students who will build what comes next.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* closing call to action */}
      <section className="arc-wrap arc-end" aria-label="Get started">
        <div className="arc-cta-card" data-arc>
          <h2>Want to see it working?</h2>
          <p>Log in with your school email and registration number or Employee ID. It is free for the school&rsquo;s students and teachers.</p>
          <div className="arc-cta center">
            <Link className="arc-pill big white" href="/login">
              Log in <Icon name="chevron" size={16} />
            </Link>
            <Link className="arc-ghost light" href="/team">Let&rsquo;s collaborate</Link>
          </div>
        </div>
      </section>

      <footer className="arc-foot">
        <div className="arc-wrap arc-foot-in">
          <div className="arc-foot-brand">
            <b>BoardPrep</b>
            <p>Board practice for Class 10 and Class 12.</p>
          </div>
          <nav aria-label="Footer">
            <div><h4>Product</h4><a href="#features">Features</a><a href="#how">How it works</a></div>
            <div><h4>School</h4><a href="#school">Our school</a><Link href="/team">Team</Link></div>
            <div><h4>Legal</h4><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></div>
            <div><h4>Account</h4><Link href="/login">Log in</Link></div>
          </nav>
        </div>
        <div className="arc-wrap arc-copy">© 2026 BoardPrep. Built at {SCHOOL}.</div>
      </footer>
    </main>
  );
}