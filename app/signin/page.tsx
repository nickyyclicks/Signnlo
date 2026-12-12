export const dynamic = "force-dynamic";
import { AuthShell } from "@/components/AuthShell";
import { SignInForm } from "@/components/AuthForm";
import { isDemo } from "@/lib/config";

export const metadata = { title: "Sign in" };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ confirmed?: string }> }) {
  const { confirmed } = await searchParams;
  return (
    <AuthShell title="Welcome back" text="Sign in to run your scouts and see your pipeline.">
      {confirmed && <p className="notice notice--info">Your email is confirmed. Sign in to continue.</p>}
      <SignInForm demo={isDemo()} />
    </AuthShell>
  );
}
