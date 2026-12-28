import type { PublicAdPlacement } from "@/lib/ads/public";

export default function AdSlot({ placement }: { placement: PublicAdPlacement | null }) {
  if (!placement || !placement.custom_image_url || !placement.custom_target_url || !placement.custom_alt_text) {
    return null;
  }

  return (
    <aside className="ad-slot" aria-label="স্পনসরকৃত বিজ্ঞাপন">
      <span className="ad-label">বিজ্ঞাপন · {placement.label}</span>
      <a
        className="custom-ad"
        href={placement.custom_target_url}
        target="_blank"
        rel="sponsored nofollow noopener noreferrer"
      >
        <img src={placement.custom_image_url} alt={placement.custom_alt_text} loading="lazy" />
        <span className="custom-ad-copy">
          {placement.custom_title ? <strong>{placement.custom_title}</strong> : null}
          {placement.custom_description ? <small>{placement.custom_description}</small> : null}
        </span>
      </a>
    </aside>
  );
}
