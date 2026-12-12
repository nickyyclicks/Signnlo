export const dynamic = "force-dynamic";
import { AuthShell } from "@/components/AuthShell";
import { SignUpForm } from "@/components/AuthForm";
import { isDemo } from "@/lib/config";

export const metadata = { title: "Get started" };

export default function SignUp() {
  return (
    <AuthShell title="Find the local businesses that need you." text="Signnlo searches new filings, job posts and websites near you live, when you click, then tells you who to talk to and why.">
      <SignUpForm demo={isDemo()} />
    </AuthShell>
  );
}
