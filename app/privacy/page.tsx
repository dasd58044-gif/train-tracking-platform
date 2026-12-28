import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How RailBondhu handles website data, advertising and privacy.",
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <article className="container inner-page legal-page">
      <span className="section-kicker">PRIVACY & TRANSPARENCY</span>
      <h1>Privacy Policy</h1>
      <p className="inner-lead">Draft policy for review before public launch. Replace the contact placeholder and confirm every statement against the final hosting, analytics and advertising configuration.</p>

      <h2>Information we process</h2>
      <p>Public train and station searches do not currently require a passenger account. The site may process ordinary technical request information through its hosting, security and database providers. Administrative sign-in information is processed to protect the management area.</p>

      <h2>Location and live tracking</h2>
      <p>The current station search does not ask for precise device location. Train location shown by the platform, when available, is sourced from an authorized railway or tracking provider and is not the passenger's personal location. Any future passenger location-sharing feature must be opt-in, explain its purpose and provide a clear way to stop sharing.</p>

      <h2>Advertising and cookies</h2>
      <p>Advertising placements may use Google AdSense or clearly labelled custom advertisements. Google and other advertising providers may use cookies or similar technologies according to their own policies and the user's consent choices. Google AdSense is not loaded in regions requiring a TCF consent signal unless a supported consent-management platform provides the required consent. Custom advertisement images may be requested from the advertiser's HTTPS host, which can receive ordinary connection metadata.</p>
      <p>Do not enable advertising until the publisher account, consent-management platform, cookie disclosures and regional legal requirements have been reviewed and configured.</p>

      <h2>Data accuracy and sources</h2>
      <p>Schedules, station details and live positions should display their source, verification status and update time. The platform must distinguish official, estimated, stale, demo and user-reported information. We do not intentionally present demo or estimated information as an official live train position.</p>

      <h2>Security and retention</h2>
      <p>Administrative access is role-controlled. Privileged credentials are kept server-side. Retention periods, hosting logs, backups and provider processing must be documented by the operator before launch and reviewed periodically.</p>

      <h2>Your choices and contact</h2>
      <p>For privacy questions or data requests, contact: [Add the verified privacy contact email before launch]. Do not publish this policy until the operator has reviewed the actual data flows, providers, retention periods and applicable legal requirements.</p>
      <p className="privacy-note">Last reviewed: 29 December 2026 · Draft, not legal advice.</p>
    </article>
  );
}
