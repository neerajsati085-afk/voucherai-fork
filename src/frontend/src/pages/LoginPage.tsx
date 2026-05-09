import { Button } from "@/components/ui/button";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Cpu, ShieldCheck, TrendingUp, Zap } from "lucide-react";

const FEATURES = [
  { icon: Cpu, label: "AI-Powered OCR" },
  { icon: TrendingUp, label: "GST Automation" },
  { icon: ShieldCheck, label: "Secure & Auditable" },
];

export default function LoginPage() {
  const { login, loginStatus } = useInternetIdentity();
  const isLoading = loginStatus === "logging-in";

  return (
    <div
      className="min-h-screen bg-background flex items-center justify-center px-4 relative overflow-hidden"
      data-ocid="login.page"
    >
      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-accent/10 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Card */}
        <div className="glass rounded-2xl p-8 md:p-10 shadow-glow-primary">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.35)] mb-4">
              <Zap className="w-8 h-8 text-primary" />
            </div>
            <h1 className="font-display font-bold text-3xl text-foreground tracking-tight">
              VoucherAI
            </h1>
            <p className="text-muted-foreground text-sm text-center mt-2 max-w-xs leading-relaxed">
              India's AI-powered accounting &amp; voucher automation platform
            </p>
          </div>

          {/* Feature pills */}
          <div className="flex items-center justify-center gap-3 mb-8 flex-wrap">
            {FEATURES.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/50 border border-border text-xs text-muted-foreground"
              >
                <Icon className="w-3 h-3 text-primary" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          {/* CTA */}
          <Button
            className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_16px_rgba(59,130,246,0.3)] transition-all duration-200"
            onClick={() => login()}
            disabled={isLoading}
            data-ocid="login.submit_button"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Connecting...
              </span>
            ) : (
              "Login with Internet Identity"
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground mt-4">
            Secured by Internet Computer · No passwords required
          </p>
        </div>

        {/* Footer credit */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          © {new Date().getFullYear()} VoucherAI. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            caffeine.ai
          </a>
        </p>
      </div>
    </div>
  );
}
