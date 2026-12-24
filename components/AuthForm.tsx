"use client";

import Link from "next/link";
import { useState } from "react";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

const choices = [
  {
    key: "buy",
    title: "Buy land",
    text: "Browse plots, book visits and follow your payments.",
    wantsToBuy: true,
    wantsToSell: false,
  },
  {
    key: "sell",
    title: "Sell land",
    text: "Send us your land and follow it from review to sale.",
    wantsToBuy: false,
    wantsToSell: true,
  },
  {
    key: "both",
    title: "Both",
    text: "Use one account to buy and to sell. You can change this any time.",
    wantsToBuy: true,
    wantsToSell: true,
  },
];

export default function AuthForm({
  mode,
  next,
}: {
  mode: "login" | "register";
  next: string;
}) {
  const [step, setStep] = useState<"form" | "choose">("form");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [destination, setDestination] = useState(next);

  const other = mode === "register" ? "/login" : "/register";
  const otherHref = `${other}?next=${encodeURIComponent(next)}`;

  async function post(action: string, payload: object) {
    const res = await fetch(`/api/member/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, json };
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);

    setStatus("sending");
    setError("");

    try {
      const payload =
        mode === "register"
          ? {
              name: data.get("name"),
              email: data.get("email"),
              phone: data.get("phone"),
              password: data.get("password"),
              next,
            }
          : { email: data.get("email"), password: data.get("password"), next };

      const { ok, json } = await post(mode, payload);

      if (!ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }

      setDestination(json.next ?? next);
      if (json.onboarded === false) {
        setStatus("idle");
        setStep("choose");
      } else {
        window.location.assign(json.next ?? next);
      }
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setStatus("error");
    }
  }

  async function choose(wantsToBuy: boolean, wantsToSell: boolean) {
    setStatus("sending");
    setError("");
    try {
      const { ok, json } = await post("preferences", { wantsToBuy, wantsToSell });
      if (!ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }
      window.location.assign(destination);
    } catch {
      setError("We could not save your choice. Please try again.");
      setStatus("error");
    }
  }

  if (step === "choose") {
    return (
      <section>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Welcome. What would you like to do?
        </h2>
        <p className="mt-2 text-sm text-muted">
          One account does everything. You can change your choice later.
        </p>

        {status === "error" && (
          <p role="alert" className="mt-4 rounded-xl bg-ink px-4 py-3 text-sm text-cream">
            {error}
          </p>
        )}

        <ul className="mt-5 space-y-3">
          {choices.map((c) => (
            <li key={c.key}>
              <button
                type="button"
                disabled={status === "sending"}
                onClick={() => choose(c.wantsToBuy, c.wantsToSell)}
                className="w-full rounded-2xl border border-line bg-sand p-5 text-left hover:border-forest disabled:opacity-60"
              >
                <span className="block font-semibold text-ink">{c.title}</span>
                <span className="mt-1 block text-sm text-muted">{c.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-line bg-sand p-5 md:p-6"
    >
      {status === "error" && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-sm text-cream">
          {error}
        </p>
      )}

      {mode === "register" && (
        <label className="block text-sm font-semibold text-ink">
          Full name
          <input name="name" type="text" required autoComplete="name" className={field} />
        </label>
      )}

      <label className="block text-sm font-semibold text-ink">
        Email
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>

      {mode === "register" && (
        <label className="block text-sm font-semibold text-ink">
          Phone number
          <input
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="0712 345 678"
            className={field}
          />
        </label>
      )}

      <label className="block text-sm font-semibold text-ink">
        Password
        <div className="relative">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={mode === "register" ? 8 : undefined}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            className={`${field} pr-20`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute inset-y-0 right-0 mt-1.5 px-3.5 text-sm font-semibold text-forest"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        {mode === "register" && (
          <span className="mt-1 block text-xs font-normal text-muted">At least 8 characters.</span>
        )}
      </label>

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full rounded-xl bg-forest px-5 py-3.5 font-semibold text-cream hover:bg-deep disabled:opacity-60"
      >
        {status === "sending"
          ? "Please wait..."
          : mode === "register"
          ? "Create my account"
          : "Sign in"}
      </button>

      <p className="text-center text-sm text-muted">
        {mode === "register" ? "Already have an account?" : "New here?"}{" "}
        <Link href={otherHref} className="font-semibold text-forest underline underline-offset-4">
          {mode === "register" ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}