import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Suspense } from "react";

export default function AuthControls() {
  return (
    <Suspense
      fallback={
        <div className="h-10 w-32 animate-pulse rounded-lg bg-slate-100" />
      }
    >
      <div className="relative z-50 flex shrink-0 flex-nowrap items-center justify-end gap-2">
        <Show when="signed-out">
          <SignInButton mode="modal" forceRedirectUrl="/dashboard">
            <button
              type="button"
              className="min-h-11 touch-manipulation whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 active:bg-slate-200 sm:px-5"
            >
              Log in
            </button>
          </SignInButton>

          <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
            <button
              type="button"
              className="min-h-11 touch-manipulation whitespace-nowrap rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 active:bg-indigo-800 sm:px-5"
            >
              Get Started
            </button>
          </SignUpButton>
        </Show>

        <Show when="signed-in">
          <UserButton />
        </Show>
      </div>
    </Suspense>
  );
}
