import Link from "next/link";

/* The class is chosen only in Profile. Every other page just says which class it is showing. */
export default function ClassNote({ classLevel }: { classLevel: 10 | 12 }) {
  return (
    <p className="class-note">
      Showing Class {classLevel}. <Link href="/student/profile">Change class in Profile</Link>
    </p>
  );
}
