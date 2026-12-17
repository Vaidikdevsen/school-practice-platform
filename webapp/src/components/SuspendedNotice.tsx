import type { SuspensionInfo } from "@/config/suspension";

/* The message a suspended student sees at sign-in: that the account is suspended, why, and who did it. */
export default function SuspendedNotice({ info }: { info: SuspensionInfo }) {
  const when = info.at ? new Date(info.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null;
  return (
    <section className="suspended-notice" role="alert" aria-live="assertive">
      <h2>Your account is suspended</h2>
      {info.reason ? (
        <>
          <p className="suspended-why">Reason:</p>
          <blockquote>{info.reason}</blockquote>
        </>
      ) : (
        <p>Your school has paused this account.</p>
      )}
      {(info.by || when) && (
        <p className="suspended-by">
          {info.by ? <>Suspended by {info.by}</> : null}
          {info.by && when ? " on " : null}
          {!info.by && when ? <>Suspended on </> : null}
          {when}
        </p>
      )}
      <p className="suspended-help">You cannot sign in until it is restored. Please speak to your class teacher or the school office.</p>
    </section>
  );
}
