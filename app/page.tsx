// app/login/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState, FormEvent } from "react";

export default function LoginPage() {





  
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = username.trim();
    if (!value) {
      setError("Please enter a username.");
      return;
    }
    setError(null);
    setSubmitting(true);

    // Navigate to /main (optionally pass username as a query param)

    router.push(`/main?u=${encodeURIComponent(username)}`);
   // router.push(`/main?u=${encodeURIComponent(value)}`);
  };

















  return (
    <main className="min-h-screen grid place-items-center bg-gray-50 p-6">
      <section className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 mb-6">
          Sign in
        </h1>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-2xl shadow p-6 space-y-4"
        >
          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-gray-700"
            >
              Username
            </label>
            <p id="username-help" className="mt-1 text-xs text-gray-500">
              Enter any username to continue (no password for this prototype).
            </p>
            <input
              id="username"
              name="username"
              type="text"
              inputMode="text"
              autoComplete="username"
              autoFocus
              aria-describedby="username-help"
              aria-invalid={!!error}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-2 w-full rounded-xl border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              placeholder="your_username"
            />
          </div>

          {error && (
            <div aria-live="polite" className="text-sm text-red-600" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || username.trim().length === 0}
            className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-white font-medium disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            {submitting ? "Submitting…" : "Submit"}
          </button>
        </form>
      </section>
    </main>
  );
}