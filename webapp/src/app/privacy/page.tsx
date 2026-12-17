import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="wrap" style={{ padding: "3rem 1rem" }}>
      <h1>Privacy Policy</h1>
      <p>
        This page is a placeholder. The Privacy Policy must be written and reviewed before real students sign in.
        BoardPrep plans to store only an email address, a name and a class.
      </p>
      <Link href="/">Back to BoardPrep</Link>
    </main>
  );
}
