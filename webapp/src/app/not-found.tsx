import FailSafe from "@/components/FailSafe";

/* Shown for an address that does not exist. */
export default function NotFound() {
  return (
    <FailSafe mascot="idea" title="We could not find that page" message="The link may be old or mistyped. Let us get you back to your practice.">
      <a className="btn btn-primary" href="/student/dashboard">
        Back to Study
      </a>
      <a className="btn btn-ghost" href="/login">
        Sign in
      </a>
    </FailSafe>
  );
}
