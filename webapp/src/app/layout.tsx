import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import OfflineGate from "@/components/OfflineGate";
import EntryIntro from "@/components/EntryIntro";
import RegisterSW from "@/components/RegisterSW";
import FxLoader, { LazyBgDoodles } from "@/components/FxLoader";
import InspectLock from "@/components/InspectLock";
import ThemeGate from "@/components/ThemeGate";
import "@/styles/tokens.css";
import "@/styles/globals.css";
import "@/styles/lite.css";
import "@/styles/failsafe.css";
import "@/styles/logo.css";
import "@/styles/effects.css";
import "@/styles/polish.css";
import "@/styles/ask-dock.css";
import "@/styles/intro-video.css";
import "@/styles/responsive.css";

// Placeholder fonts until the Dx Brutalist heading font file is added to public/fonts.
const heading = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-heading" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "BoardPrep",
  description: "Board exam practice for Class 10 and Class 12: previous-year questions, timed mock tests and revision.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/api/env" />
        <script
          id="boardprep-theme"
          dangerouslySetInnerHTML={{
            __html:
              "try{var P=location.pathname,pub=P==='/'||/^\\/(login|verify-otp|team|terms|privacy)(\\/|$)/.test(P);if(pub||localStorage.getItem('boardprep.theme')!=='dark')document.documentElement.dataset.theme='light';var n=navigator,c=n.connection||{},v=localStorage.getItem('boardprep.lite'),low=c.saveData||(!n.brave&&((n.deviceMemory&&n.deviceMemory<=4)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2)));if(v==='1'||(v!=='0'&&low))document.documentElement.dataset.lite='1'}catch(e){}",
          }}
        />
        <script
          id="boardprep-entry"
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('boardprep.entry')||document.documentElement.dataset.lite==='1'||/^\\/offline/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.entrySeen='1'}catch(e){}",
          }}
        />
      </head>
      <body>
        <LazyBgDoodles />
        <div className="above">{children}</div>
        <EntryIntro />
        <OfflineGate />
        <RegisterSW />
        <FxLoader />
        <InspectLock />
        <ThemeGate />
      </body>
    </html>
  );
}
