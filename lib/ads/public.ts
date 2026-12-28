import "server-only";

import { createSupabasePublicServerClient } from "@/lib/supabase/public-server";

export type PublicAdPlacement = {
  id: string;
  placement_key: string;
  provider: "adsense" | "custom";
  label: string;
  adsense_client: string | null;
  adsense_slot: string | null;
  custom_title: string | null;
  custom_description: string | null;
  custom_image_url: string | null;
  custom_target_url: string | null;
  custom_alt_text: string | null;
};

export async function getPublicAdPlacement(placementKey: string): Promise<PublicAdPlacement | null> {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("ad_placements")
    .select("id,placement_key,provider,label,adsense_client,adsense_slot,custom_title,custom_description,custom_image_url,custom_target_url,custom_alt_text")
    .eq("placement_key", placementKey)
    .eq("is_enabled", true)
    .maybeSingle();

  if (error || !data) return null;
  return data as PublicAdPlacement;
}
