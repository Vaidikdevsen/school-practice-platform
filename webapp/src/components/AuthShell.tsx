import "@/styles/login.css";
import Logo from "@/components/Logo";

export default function AuthShell({
  title,
  onSubmit,
  children,
}: {
  title: string;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="center-page auth-page" style={{ position: "relative" }}>
      <form className="auth-card" onSubmit={onSubmit} noValidate style={{ position: "relative", zIndex: 1 }}>
        <div className="auth-head">
          <p className="auth-brand">
            <Logo onColor />
          </p>
          <h1 className="auth-title">{title}</h1>
        </div>
        <div className="auth-body">{children}</div>
      </form>
    </div>
  );
}
