import React from 'react';
import LegalShell, { H2, P, UL } from '@/components/layout/LegalShell';
import { useSeo } from '@/lib/useSeo';
import { getStaticPage } from '@/lib/seoPages';

export default function PrivacyPolicy() {
  useSeo(getStaticPage('/PrivacyPolicy'));
  return (
    <LegalShell title="Privacy Policy" updated="December 10, 2026">
      <P>
        This Privacy Policy explains how GM/OS (“we”, “us”) collects, uses, and protects your personal information,
        and the rights you have over it. GM/OS is operated by <strong>Hook &amp; Quill LLC</strong> (Pennsylvania,
        USA), the data controller, contactable at <strong>contact@hookandquill.com</strong>.
      </P>

      <H2>Information we collect</H2>
      <UL>
        <li><strong>Account identity</strong> — your email address and display name, provided by Google or Discord when you sign in with them.</li>
        <li><strong>Content you create</strong> — campaigns and everything in them: world entities (NPCs, locations, etc.), sessions and prep, notes, relationships, maps, random tables and images you upload.</li>
        <li><strong>Feedback</strong> — anything you send us through the in-app feedback button.</li>
        <li><strong>Newsletter (optional)</strong> — your email address, if you subscribe on the blog. We use it only to send GM/OS news; email us to be removed and we delete it.</li>
        <li><strong>Billing identifiers</strong> — if you subscribe, a Stripe customer ID and subscription ID. Card details are handled by Stripe and never stored by us.</li>
        <li><strong>Essential technical data</strong> — an authentication session and small preferences (e.g. theme, layout) stored in your browser.</li>
        <li><strong>Sign-in and security data</strong> — the IP address, approximate country, and browser/device type used when you sign up and sign in, plus sign-in times. We use this only to secure the service and prevent abuse (for example, spotting fake or automated accounts), never for advertising.</li>
        <li><strong>D20 assistant (optional, off unless you turn it on)</strong> — when you ask D20 something, your question and the campaign details needed to answer it (such as names, summaries and session notes) are sent to Anthropic to write the reply. We do not store your questions or D20&apos;s replies; we keep only a record of each ask (time, campaign, type of request and the amount of processing used) to apply monthly limits.</li>
        <li><strong>Usage analytics</strong> — privacy-friendly, <strong>cookieless</strong> product analytics (via Vercel) that record aggregate page views and feature events to help us understand how GM/OS is used. This sets no cookies, does not track you across other websites, and is never used for advertising.</li>
      </UL>

      <H2>How we use your information</H2>
      <UL>
        <li>To provide and operate the service (store and display your campaigns, authenticate you).</li>
        <li>To process subscriptions and billing, where applicable.</li>
        <li>To answer your requests to the D20 assistant, if you have turned it on.</li>
        <li>To understand aggregate usage and improve the service.</li>
        <li>To secure the service and prevent abuse.</li>
        <li>To comply with legal obligations.</li>
      </UL>

      <H2>Legal bases (EEA/UK GDPR)</H2>
      <P>
        We process your data to perform our contract with you (providing the service), on the basis of our legitimate
        interests (securing and improving the service), to comply with legal obligations, and — where applicable — with
        your consent, which you may withdraw at any time. The D20 assistant runs only on your consent; turn it off in
        <strong> Account → D20 assistant</strong>.
      </P>

      <H2>Service providers and third parties</H2>
      <UL>
        <li><strong>Supabase</strong> — database, authentication, and hosting of your content (US region).</li>
        <li><strong>Stripe</strong> — payment processing, for subscribers.</li>
        <li><strong>Google</strong> and <strong>Discord</strong> — sign-in (OAuth), whichever you choose. They share your email address, display name and profile picture with us; we never see your password.</li>
        <li><strong>Anthropic</strong> — AI model provider for the optional D20 assistant, used only when you ask D20 something. Under Anthropic&apos;s commercial terms, data sent through its API is not used to train its models.</li>
        <li><strong>Vercel</strong> — hosting of the web application and privacy-friendly, cookieless usage analytics.</li>
        <li><strong>Sentry</strong> — crash reports, so we can fix errors: the error message, the page path (without its query string) and your browser version. Email addresses are removed and no names or campaign text are sent.</li>
        <li><strong>Open5e</strong> — only when you search the SRD import for monsters, spells or items: your browser sends the search to api.open5e.com, which sees your IP address.</li>
        <li><strong>WordPress.com</strong> — only when you browse the Dyson Logos map importer: your browser loads the map list from public-api.wordpress.com, which sees your IP address.</li>
        <li><strong>D&amp;D Beyond</strong> — only when you import a character: our server fetches that public character by its ID. We send D&amp;D Beyond no personal data about you.</li>
        <li><strong>YouTube</strong> (Google) — only if you play a YouTube link in the tray audio player. The player loads from YouTube&apos;s privacy-enhanced domain (youtube-nocookie.com).</li>
      </UL>

      <H2>Where your data is processed</H2>
      <P>
        Your data is stored and processed in the United States by our service providers. If you access GM/OS from
        outside the United States, you understand and agree that your information is transferred to and processed in
        the US in order to provide the service to you.
      </P>

      <H2>Data retention</H2>
      <P>
        We keep your data for as long as your account is active. When you delete your account, your content, profile, and
        sign-in identity are permanently erased from our systems. You can export a full copy of your data at any time
        from <strong>Account → Your data</strong>.
      </P>

      <H2>Your rights</H2>
      <P>
        Depending on where you live, you may have some or all of the following rights. We honour these regardless of
        region:
      </P>
      <UL>
        <li><strong>Access &amp; portability</strong> — download all your data (Account → Export my data).</li>
        <li><strong>Rectification</strong> — correct your name or password in Account settings.</li>
        <li><strong>Erasure</strong> — delete your account and all data (Account → Delete account).</li>
        <li><strong>Restriction &amp; objection</strong> — ask us to limit or stop certain processing.</li>
        <li><strong>Withdraw consent</strong> — where processing relies on consent.</li>
        <li><strong>California (CCPA/CPRA)</strong> — to know, delete, and correct your information, and to non-discrimination. We do <strong>not</strong> sell or share your personal information, and we do not use sensitive personal information for inference.</li>
        <li><strong>Brazil (LGPD)</strong> — confirmation, access, correction, anonymisation/deletion, portability, and information about sharing.</li>
        <li>The right to lodge a complaint with your local supervisory authority.</li>
      </UL>
      <P>
        Exercise access and erasure instantly in-app, or contact <strong>contact@hookandquill.com</strong> for any
        other request. We respond within the timeframes required by applicable law.
      </P>

      <H2>Cookies &amp; local storage</H2>
      <P>
        We use only strictly necessary browser storage: your authentication session and interface preferences (such as
        theme and layout). Our usage analytics are cookieless and store no identifiers in your browser, and we set no
        advertising or analytics cookies — so no consent banner is required. Fonts are served by GM/OS itself, not loaded
        from Google Fonts.
      </P>

      <H2>Children</H2>
      <P>
        GM/OS is not for children under 13, or under 16 in the European Economic Area and the United Kingdom. We do not
        knowingly collect personal information from anyone below that age, and we delete it if we learn we have.
      </P>

      <H2>Security</H2>
      <P>
        Access to your data is protected by row-level security so that only you can read or modify it, and by
        authentication managed by Supabase. No system is perfectly secure, but we take reasonable measures to protect
        your information.
      </P>

      <H2>Changes</H2>
      <P>We may update this policy; we will revise the “Last updated” date and, for material changes, notify you in-app or by email.</P>

      <H2>Contact</H2>
      <P>
        Questions or requests: <strong>contact@hookandquill.com</strong>. Postal: <strong>Hook &amp; Quill LLC</strong>,
        Pennsylvania, USA (full mailing address available on request).
      </P>
    </LegalShell>
  );
}
