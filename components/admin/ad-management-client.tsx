"use client";

import { useCallback, useEffect, useState } from "react";

type Placement = {
  id: string;
  placement_key: string;
  label: string;
  is_enabled: boolean;
  custom_title: string | null;
  custom_description: string | null;
  custom_image_url: string;
  custom_target_url: string;
  custom_alt_text: string;
  starts_at: string | null;
  ends_at: string | null;
};

type FormState = {
  placement_key: string;
  label: string;
  is_enabled: boolean;
  custom_title: string;
  custom_description: string;
  custom_image_url: string;
  custom_target_url: string;
  custom_alt_text: string;
  starts_at: string;
  ends_at: string;
};

const emptyForm: FormState = {
  placement_key: "home_below_routes",
  label: "Homepage sponsor",
  is_enabled: false,
  custom_title: "",
  custom_description: "",
  custom_image_url: "",
  custom_target_url: "",
  custom_alt_text: "",
  starts_at: "",
  ends_at: "",
};

const placementLabels: Record<string, string> = {
  content_middle: "সব পেজ · মাঝামাঝি বিজ্ঞাপন",
  home_below_search_1: "Homepage · search-এর নিচে · Ad 1",
  home_below_search_2: "Homepage · search-এর নিচে · Ad 2",
  home_below_search_3: "Homepage · search-এর নিচে · Ad 3",
  home_below_routes: "Homepage · legacy placement",
  train_results_bottom: "Train results · ফলাফলের শেষে",
  station_details_bottom: "Station directory · তথ্যের শেষে",
  tracking_below_map: "Live tracking · Map-এর নিচে",
};

export default function AdManagementClient() {
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/admin/ads", { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (response.ok) setPlacements(result.placements ?? []);
      else setMessage("বিজ্ঞাপনের সেটিংস লোড করা যায়নি।");
    } catch {
      setMessage("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function edit(item: Placement) {
    setEditingId(item.id);
    setForm({
      placement_key: item.placement_key,
      label: item.label,
      is_enabled: item.is_enabled,
      custom_title: item.custom_title ?? "",
      custom_description: item.custom_description ?? "",
      custom_image_url: item.custom_image_url ?? "",
      custom_target_url: item.custom_target_url ?? "",
      custom_alt_text: item.custom_alt_text ?? "",
      starts_at: item.starts_at ? item.starts_at.slice(0, 16) : "",
      ends_at: item.ends_at ? item.ends_at.slice(0, 16) : "",
    });
    setMessage("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const payload = {
        ...form,
        starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
        ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      };
      const response = await fetch("/api/v1/admin/ads", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...payload, id: editingId } : payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(result.error === "invalid_ad_configuration"
          ? "তথ্য যাচাই করুন। HTTPS Image URL, Destination URL ও Alt Text সঠিক দিন।"
          : "সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
      } else {
        setMessage("বিজ্ঞাপনের সেটিংস সংরক্ষিত হয়েছে।");
        setEditingId(null);
        setForm(emptyForm);
        await load();
      }
    } catch {
      setMessage("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  }

  async function disable(id: string) {
    try {
      const response = await fetch(`/api/v1/admin/ads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (response.ok) {
        setMessage("বিজ্ঞাপনটি বন্ধ করা হয়েছে।");
        await load();
      } else setMessage("বিজ্ঞাপন বন্ধ করা যায়নি।");
    } catch {
      setMessage("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি।");
    }
  }

  function change<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="admin-ads-layout">
      <section className="admin-ads-panel">
        <h2>{editingId ? "বিজ্ঞাপন সম্পাদনা" : "নতুন বিজ্ঞাপন সেটআপ"}</h2>
        <p className="inner-lead">শুধু নিরাপদ Custom Image ও Link ব্যবহার করুন। Raw HTML, JavaScript বা অজানা Script গ্রহণ করা হয় না।</p>
        <form className="admin-ads-form" onSubmit={submit}>
          <label>Placement
            <select value={form.placement_key} onChange={(e) => change("placement_key", e.target.value)}>
              {Object.entries(placementLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>Admin label
            <input value={form.label} maxLength={80} onChange={(e) => change("label", e.target.value)} required />
          </label>
          <label>Image URL (HTTPS)
            <input type="url" value={form.custom_image_url} onChange={(e) => change("custom_image_url", e.target.value)} required />
          </label>
          <label>Destination URL (HTTPS)
            <input type="url" value={form.custom_target_url} onChange={(e) => change("custom_target_url", e.target.value)} required />
          </label>
          <label>Image alt text
            <input value={form.custom_alt_text} maxLength={180} onChange={(e) => change("custom_alt_text", e.target.value)} required />
          </label>
          <label>Headline (optional)
            <input value={form.custom_title} maxLength={100} onChange={(e) => change("custom_title", e.target.value)} />
          </label>
          <label>Description (optional)
            <textarea value={form.custom_description} maxLength={240} onChange={(e) => change("custom_description", e.target.value)} rows={3} />
          </label>
          <label>Start time (optional)
            <input type="datetime-local" value={form.starts_at} onChange={(e) => change("starts_at", e.target.value)} />
          </label>
          <label>End time (optional)
            <input type="datetime-local" value={form.ends_at} onChange={(e) => change("ends_at", e.target.value)} />
          </label>
          <label className="admin-ads-toggle">
            <input type="checkbox" checked={form.is_enabled} onChange={(e) => change("is_enabled", e.target.checked)} />
            বিজ্ঞাপন চালু রাখুন
          </label>
          <div className="admin-ads-actions">
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? "সংরক্ষণ হচ্ছে…" : editingId ? "পরিবর্তন সংরক্ষণ" : "বিজ্ঞাপন তৈরি"}</button>
            {editingId ? <button className="button button-quiet" type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>বাতিল</button> : null}
          </div>
        </form>
        {message ? <p role="status" className="admin-ads-message">{message}</p> : null}
      </section>

      <section className="admin-ads-panel">
        <h2>বর্তমান Placements</h2>
        {loading ? <p>লোড হচ্ছে…</p> : placements.length === 0 ? <p>এখনো কোনো বিজ্ঞাপন সেটআপ করা হয়নি।</p> : (
          <div className="admin-ads-list">
            {placements.map((item) => (
              <article className="admin-ads-item" key={item.id}>
                <div>
                  <strong>{placementLabels[item.placement_key] ?? item.placement_key}</strong>
                  <small>{item.label} · Custom Ad</small>
                  <span className={item.is_enabled ? "ad-status ad-status-on" : "ad-status"}>{item.is_enabled ? "Enabled" : "Disabled"}</span>
                </div>
                <div className="admin-ads-actions">
                  <button className="button button-quiet" type="button" onClick={() => edit(item)}>Edit</button>
                  {item.is_enabled ? <button className="button button-quiet" type="button" onClick={() => void disable(item.id)}>Disable</button> : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
