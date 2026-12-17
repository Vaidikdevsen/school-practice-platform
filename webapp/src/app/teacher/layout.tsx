import "@/styles/teacher.css";
import "@/styles/study-tools.css";
import AppShell from "@/components/session";
import TeacherShell from "@/components/teacher/TeacherShell";

export default function TeacherRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="teacher">
      <TeacherShell>{children}</TeacherShell>
    </AppShell>
  );
}
