# Advertising configuration and safety

## Admin-managed placements

The admin area exposes four placements:
- Home below popular routes.
- Train search results bottom.
- Station directory bottom.
- Tracking page below the map.

Placements are disabled by default. The admin selects Google AdSense or a custom image/link, sets an optional start/end window, and enables or disables the placement.

## Safe configuration model

- Do not paste arbitrary HTML, JavaScript, iframe markup or script snippets into the admin panel.
- AdSense uses only a validated publisher client ID and numeric slot ID.
- Custom ads use HTTPS image and destination URLs, alt text, optional headline and description.
- Custom links use sponsored/nofollow/noopener/noreferrer attributes.
- Public clients can read only enabled placements within their schedule. Admin writes use the server-only Supabase secret key and ads:manage permission.
- The ads.txt endpoint emits the Google publisher record only when ADSENSE_PUBLISHER_ID is configured.
- No ad placement is inserted into the admin area.

## Consent and privacy

The AdSense renderer waits for the IAB TCF v2 API. It does not load the Google ad script when no consent API is present. When GDPR applies, it conservatively requires Google vendor consent (vendor ID 755) and consent for the configured purposes before loading ads.

This consent check is not a substitute for a certified Consent Management Platform. Before serving AdSense in EEA, UK or Switzerland, install and verify a Google-certified CMP that exposes the TCF API and ensure the privacy policy and consent disclosures are accurate. Do not enable AdSense merely by entering a client/slot ID. If the CMP is missing or reports no consent, AdSense remains hidden.

The privacy page is a draft and includes a placeholder contact. Review and complete it against actual hosting, analytics, ad providers, retention, and applicable law before launch. Custom ad images may contact the advertiser's image host; disclose this in the privacy notice and prefer first-party-hosted creative where possible.

## Account eligibility

The publisher account and legal/financial settings must be managed by an account holder who meets the advertising provider's eligibility requirements. Do not misstate account ownership or bypass age or identity requirements.

## Launch checklist

1. Complete and review the privacy policy and contact details.
2. Confirm the publisher account and site approval.
3. Configure a certified CMP where required and test consent/no-consent paths.
4. Set ADSENSE_PUBLISHER_ID in Vercel only after approval.
5. Enter the publisher client/slot IDs in Admin → Advertising.
6. Verify /ads.txt and each placement on mobile and desktop.
7. Confirm that no ad overlaps the journey form, map controls, important train information or accessibility controls.
