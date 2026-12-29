"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseAuthBrowserClient } from "@/lib/supabase/auth-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const supabase = createSupabaseAuthBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError("সাইন-ইন করা যায়নি। ইমেইল ও পাসওয়ার্ড যাচাই করুন।");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("সার্ভিস কনফিগার করা নেই। পরে আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container" style={{ maxWidth: 480, paddingBlock: 64 }}>
      <section className="journey-box">
        <span className="mini-label">RAILBONDHU ADMIN</span>
        <h1>অ্যাডমিন সাইন-ইন</h1>
        <p>শুধু অনুমোদিত কর্মীরা এই প্যানেলে প্রবেশ করতে পারবেন।</p>
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
          <label>
            ইমেইল
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            পাসওয়ার্ড
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error ? <p role="alert">{error}</p> : null}
          <button className="search-button" type="submit" disabled={busy}>
            {busy ? "যাচাই হচ্ছে..." : "সাইন-ইন"}
          </button>
        </form>
        <p style={{ marginTop: 16 }}>
          প্রথমবার সেটআপ? <Link href="/admin/bootstrap">প্রথম Super Admin Bootstrap</Link>
        </p>
      </section>
    </main>
  );
}
