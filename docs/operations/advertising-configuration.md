# Custom advertising configuration and safety

## Admin-managed placements

The admin area exposes four custom advertisement placements:
- Home below popular routes.
- Train search results bottom.
- Station directory bottom.
- Tracking page below the map.

Placements are disabled by default. An authorized admin can configure an HTTPS image URL, HTTPS destination URL, alt text, optional headline/description, a schedule and enabled/disabled state.

## Safe configuration model

- Only structured custom image/link creatives are accepted.
- Arbitrary HTML, JavaScript, iframe markup and third-party scripts are not accepted or rendered.
- Custom links use sponsored/nofollow/noopener/noreferrer attributes.
- Public clients can read only enabled placements within their schedule.
- Admin writes use the server-only Supabase secret key and ads:manage permission.
- Admin pages do not render public ad placements.
- Prefer first-party-hosted images to reduce third-party requests and privacy exposure.

## Editorial and privacy requirements

Clearly label all placements as advertisements. Review the advertiser, destination domain, image rights, claims, age-appropriateness and privacy implications before enabling a placement. Do not display ads that impersonate railway notices or obstruct journey information, maps, navigation or accessibility controls.

The privacy page is a draft and includes a contact placeholder. Complete and review it against the actual hosting, logs, advertiser image hosting, retention and applicable legal requirements before public launch.

## Account eligibility

Any external advertising account, where separately used by an eligible operator, must follow that provider's own eligibility and legal requirements. This project does not provide account registration or age-limit workarounds.
