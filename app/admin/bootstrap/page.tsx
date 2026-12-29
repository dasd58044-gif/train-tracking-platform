"use client";

import Link from "next/link";
import { useState } from "react";

export default function AdminBootstrapPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function bootstrap() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/v1/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setMessage("প্রথম Super Admin সফলভাবে তৈরি হয়েছে। এখন Admin Panel-এ প্রবেশ করুন।");
        return;
      }
      const messages: Record<string, string> = {
        bootstrap_not_configured: "Production environment-এ INITIAL_SUPER_ADMIN_EMAIL সেট করা হয়নি।",
        verified_sign_in_required: "আগে email verify করে Admin Login থেকে sign in করুন।",
        not_allowlisted: "এই account-টি প্রথম Super Admin হিসেবে অনুমোদিত নয়।",
        already_bootstrapped: "প্রথম Super Admin ইতিমধ্যে তৈরি হয়েছে।",
        identity_not_verified: "Auth account-এর verified email যাচাই হয়নি।",
      };
      setMessage(messages[result.error] ?? "Bootstrap সম্পন্ন হয়নি। Configuration ও sign-in যাচাই করুন।");
    } catch {
      setMessage("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। পরে আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container" style={{ maxWidth: 560, paddingBlock: 64 }}>
      <section className="journey-box">
        <span className="mini-label">ONE-TIME SETUP</span>
        <h1>প্রথম Super Admin সেটআপ</h1>
        <p>শুধু Production environment-এ allowlist করা এবং email-verified account এই কাজটি সম্পন্ন করতে পারবে।</p>
        <button className="search-button" type="button" onClick={bootstrap} disabled={busy}>
          {busy ? "যাচাই হচ্ছে..." : "প্রথম Super Admin তৈরি করুন"}
        </button>
        {message ? <p role="status" aria-live="polite">{message}</p> : null}
        <p><Link href="/admin/login">Admin Login-এ ফিরে যান</Link></p>
      </section>
    </main>
  );
}
