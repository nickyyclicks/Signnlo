export const dynamic = "force-dynamic";
import { AuthShell } from "@/components/AuthShell";
import { SignInForm } from "@/components/AuthForm";
import { isDemo } from "@/lib/config";

export const metadata = { title: "Sign in" };

export default function SignIn() {
  return <AuthShell title="Welcome back" text="Sign in to run your scouts and see your pipeline."><SignInForm demo={isDemo()} /></AuthShell>;
}
