import React from 'react';
import { SrdNotice } from '@/components/legal/SrdNotice';
import { LazyGMNotice } from '@/components/legal/LazyGMAttribution';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import LegalShell, { H2, P, UL } from '@/components/layout/LegalShell';
import { useSeo } from '@/lib/useSeo';
import { getStaticPage } from '@/lib/seoPages';

export default function Terms() {
  useSeo(getStaticPage('/Terms'));
  return (
    <LegalShell title="Terms of Service" updated="December 11, 2026">
      <P>
        These Terms govern your use of GM/OS, operated by <strong>Hook &amp; Quill LLC</strong> (Pennsylvania, USA)
        (“we”, “us”). By creating an account or using the service, you agree to these Terms. Our{' '}
        <Link to={createPageUrl('PrivacyPolicy')} className="text-amber-700 dark:text-amber-400 hover:underline">Privacy Policy</Link>{' '}
        explains how we handle your personal information.
      </P>

      <H2>The service</H2>
      <P>
        GM/OS is a campaign-management tool for tabletop role-playing game Game Masters. We may change, suspend, or
        discontinue features over time.
      </P>

      <H2>Your account</H2>
      <UL>
        <li>You must provide accurate information and are responsible for activity under your account.</li>
        <li>Keep your credentials secure; notify us of any unauthorised use.</li>
        <li>You must be 13 or older to use GM/OS, or 16 or older if you are in the European Economic Area or the United Kingdom.</li>
      </UL>

      <H2>Your content</H2>
      <P>
        You retain ownership of the campaigns and content you create. You grant us a limited license to store, process,
        and display that content solely to operate the service for you. You are responsible for your content and for
        having the rights to use it.
      </P>

      <H2>Acceptable use</H2>
      <P>You agree not to misuse the service — including unlawful activity, infringing others’ rights, attempting to breach security, or disrupting the service.</P>

      <H2>Third-party game content</H2>
      <P>
        GM/OS incorporates open-licensed material, including the System Reference Document 5.1 and the Lazy GM’s
        Resource Document. <SrdNotice /> <LazyGMNotice /> Maps imported from Dyson Logos are used under his commercial
        map license. See the{' '}
        <Link to={`${createPageUrl('About')}#attributions`} className="text-amber-700 dark:text-amber-400 hover:underline">attributions</Link>{' '}
        for details and applicable licenses. Such content remains the property of its respective authors.
      </P>

      <H2>Ask D20 (AI suggestions)</H2>
      <P>
        Ask D20 is an optional assistant on paid plans that suggests NPCs, encounters, ideas and names using an AI
        model from Anthropic. You turn it on yourself, and you can turn it off at any time. It comes with a monthly
        fair-use allowance of asks, which we may adjust. Its suggestions are generated automatically and can be wrong
        or unoriginal: review them before you use them. Nothing D20 suggests is added to your campaign unless you
        choose to add it, and what you add is your content. Don&apos;t use D20 to generate unlawful or infringing
        material.
      </P>

      <H2>Our intellectual property</H2>
      <P>The GM/OS name, interface, and software are owned by us or our licensors and are protected by applicable law.</P>

      <H2>Plans, billing &amp; renewals</H2>
      <P>
        GM/OS offers a <strong>free plan</strong> (one campaign) and <strong>paid plans</strong> that remove the
        campaign limit and include Ask D20 (below). Paid plans are offered as a recurring <strong>subscription</strong> (billed monthly or yearly)
        and as a one-time <strong>lifetime license</strong>. Prices are shown at the time of purchase, and all payments
        are processed by <strong>Stripe</strong> — we never receive or store your card details.
      </P>
      <P>
        <strong>When a paid plan ends.</strong> If your account returns to the free plan while you have more campaigns
        than the free plan allows, all of those campaigns become <strong>read-only</strong>: you can still open, export and
        delete them, but not edit them. They become editable again when you upgrade, or when you delete campaigns down to
        the free plan&apos;s limit. The demo campaign does not count toward the limit and is not affected. We never delete
        your campaigns because a plan ended.
      </P>
      <P>
        <strong>Auto-renewal &amp; cancellation.</strong> Monthly and yearly subscriptions renew automatically at the
        then-current price at the end of each billing period until you cancel. You can cancel at any time from Account
        settings (“Manage billing”), which opens the in-app billing panel: choose “Cancel subscription” and confirm. The
        same panel lets you update your card and view receipts, and links to Stripe’s billing portal for anything
        else. When you cancel, your paid access continues
        until the end of the period you have already paid for and is not renewed afterward.
      </P>
      <P>
        <strong>Free trials.</strong> Monthly and yearly subscriptions may start with a free trial (currently 14 days),
        limited to one trial per customer. A payment card is required to start a trial. You will not be charged during
        the trial; when it ends, the subscription starts and your card is charged the plan price unless you cancel
        before the trial ends. If you cancel during the trial, you will not be charged and your paid access ends when
        the trial does. We may change or end trial offers at any time; changes don’t affect a trial already started.
      </P>
      <P>
        <strong>Refunds.</strong> A lifetime license comes with a <strong>14-day money-back guarantee</strong>: if you
        ask within 14 days of purchase, we will refund it in full and your account returns to the free plan. Otherwise,
        except where required by law, payments are non-refundable, including for partial subscription periods after a
        cancellation. If you believe you were charged in error, contact us and we will review it in good faith.
      </P>
      <P>
        <strong>Price changes.</strong> We may change our prices. Changes apply to future billing periods, and we will
        give reasonable advance notice for active subscriptions; your continued use after a change takes effect
        constitutes acceptance.
      </P>
      <P>
        <strong>Lifetime licenses.</strong> “Lifetime” refers to the operational lifetime of the GM/OS service — it is
        not a guarantee of perpetual, uninterrupted, or indefinite availability. We may modify, suspend, or discontinue
        GM/OS, in whole or in part, at any time. If the service becomes unavailable or is discontinued for any reason,
        you agree that Hook &amp; Quill LLC is not responsible or liable for any loss, damage, lost data, or claim
        arising from a lifetime license or any other payment, and that no refund is owed, to the maximum extent
        permitted by law. We encourage you to export your data regularly (Account → Export my data).
      </P>

      <H2>Disclaimers</H2>
      <P>The service is provided “as is” and “as available,” without warranties of any kind to the fullest extent permitted by law.</P>

      <H2>Limitation of liability</H2>
      <P>
        To the maximum extent permitted by law, we are not liable for indirect, incidental, special, or consequential
        damages, or for loss of data, profits, or goodwill, arising from your use of (or inability to use) the service —
        including any interruption, suspension, or discontinuation of the service, regardless of your plan. Our total
        aggregate liability for any claim is limited to the greater of the amount you paid us in the twelve months
        before the claim or USD&nbsp;100.
      </P>

      <H2>Termination</H2>
      <P>
        You may delete your account at any time from Account settings. We may suspend or terminate accounts that violate
        these Terms.
      </P>

      <H2>Governing law</H2>
      <P>
        These Terms are governed by the laws of the <strong>Commonwealth of Pennsylvania, United States</strong>,
        without regard to conflict-of-laws rules.
      </P>

      <H2>Changes</H2>
      <P>We may update these Terms; continued use after changes constitutes acceptance. We will update the “Last updated” date.</P>

      <H2>Contact</H2>
      <P>Questions: <strong>contact@hookandquill.com</strong>.</P>
    </LegalShell>
  );
}
