import React, { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, XCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { callAdmin, CARD } from '@/lib/adminApi';
import { formatMoney, stripeUrl, missingWebhookEvents } from '@/lib/billingMetrics';
import { SectionTitle, ModeBadge, ExtLink, ErrorNote, BUTTON, fmtDateTime } from './AdminKit';
import { cn } from '@/lib/utils';

/** @param {{ ok: boolean|null, warn?: boolean, children: any, detail?: any }} props */
function Check({ ok, warn = false, children, detail = null }) {
  const Icon = ok ? CheckCircle2 : warn ? AlertTriangle : XCircle;
  return (
    <li className="flex items-start gap-2 px-3 py-2 text-sm">
      <Icon className={cn('w-4 h-4 mt-0.5 shrink-0', ok ? 'text-emerald-500' : warn ? 'text-amber-500' : 'text-red-500')} />
      <div className="min-w-0">
        <p className="text-zinc-800 dark:text-zinc-200">{children}</p>
        {detail && <div className="text-xs text-zinc-500 break-words">{detail}</div>}
      </div>
    </li>
  );
}

const LINKS = [
  { label: 'Stripe Dashboard', href: 'https://dashboard.stripe.com/' },
  { label: 'Supabase project', href: 'https://supabase.com/dashboard/project/suofaewpbrzbixplwzvs' },
  { label: 'Supabase function logs', href: 'https://supabase.com/dashboard/project/suofaewpbrzbixplwzvs/functions' },
  { label: 'Vercel deployments', href: 'https://vercel.com/gm-os/gm-os/deployments' },
  { label: 'GitHub Actions', href: 'https://github.com/GMOS-APP/gmos/actions' },
  { label: 'Production incidents', href: 'https://github.com/GMOS-APP/gmos/issues?q=is%3Aissue+label%3Aprod-incident' },
];

export default function HealthAdmin() {
  const [h, setH] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true); setError('');
    callAdmin({ action: 'health' }).then(setH).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const s = h?.stripe;
  const mode = s?.mode;
  const ours = (h?.webhooks || []).filter((w) => /\/functions\/v1\/stripe-webhook/.test(w.url));
  const lastEvent = h?.events?.recent?.[0];
  const hoursSinceEvent = lastEvent ? (Date.now() - Date.parse(lastEvent.received_at)) / 3600000 : null;

  return (
    <section className="space-y-6">
      <SectionTitle right={<button onClick={load} className={BUTTON} title="Run the checks again"><RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} /></button>}>
        Health <ModeBadge mode={mode} />
      </SectionTitle>
      {error && <ErrorNote>{error}</ErrorNote>}

      {!h && loading ? (
        <div className={cn(CARD, 'flex justify-center py-10')}><Loader2 className="w-5 h-5 animate-spin text-zinc-400" /></div>
      ) : h && (
        <>
          <div>
            <SectionTitle>Payments setup</SectionTitle>
            <ul className={cn(CARD, 'divide-y divide-zinc-200 dark:divide-zinc-800')}>
              <Check ok={s.configured}>Stripe secret key is set</Check>
              {s.configured && (
                <Check ok={mode === 'live'} warn={mode !== 'live'}
                  detail={mode === 'live' ? 'Real cards are charged.' : 'Checkout only accepts test cards. Swap in the live key to take real payments.'}>
                  Stripe is in {mode === 'live' ? 'live' : 'test'} mode{s.restricted_key ? ' (restricted key)' : ''}
                </Check>
              )}
              <Check ok={s.webhook_secret_set} detail={!s.webhook_secret_set && 'Without it the webhook rejects every event, so paid plans never activate.'}>
                Webhook signing secret is set
              </Check>
              <Check ok={s.publishable_key_set && s.publishable_key_matches} warn={!s.publishable_key_set}
                detail={!s.publishable_key_set ? 'Checkout falls back to opening Stripe’s own page instead of the in-app window.'
                  : !s.publishable_key_matches ? 'The publishable key is from the other mode, so the in-app checkout is turned off.' : null}>
                Publishable key {s.publishable_key_set ? (s.publishable_key_matches ? 'matches the secret key’s mode' : 'is from the wrong mode') : 'is not set'}
              </Check>
              {(h.prices || []).map((p) => (
                <Check key={p.tier} ok={p.ok && p.active && p.product_active !== false}
                  detail={p.ok ? (
                    <>
                      {p.product || 'Product'} · {formatMoney(p.unit_amount, p.currency)}{p.interval ? `/${p.interval}` : ' once'}
                      {p.statement_descriptor ? ` · statement: ${p.statement_descriptor}` : ''}
                      {' · '}<ExtLink href={stripeUrl(mode, 'price', p.id)}>{p.id}</ExtLink>
                    </>
                  ) : p.error}>
                  {p.tier[0].toUpperCase() + p.tier.slice(1)} price {p.ok ? (p.active ? 'is active' : 'is archived in Stripe') : 'can’t be found'}
                  {s.price_overrides?.includes(p.tier.toUpperCase()) ? ' (set by a STRIPE_PRICE_ secret)' : ''}
                </Check>
              ))}
            </ul>
          </div>

          <div>
            <SectionTitle>Webhook</SectionTitle>
            <ul className={cn(CARD, 'divide-y divide-zinc-200 dark:divide-zinc-800')}>
              {h.errors?.webhooks ? (
                <Check ok={false} warn detail={h.errors.webhooks}>Couldn’t list webhook endpoints (the key may not have permission)</Check>
              ) : ours.length === 0 ? (
                <Check ok={false} detail="Add an endpoint in Stripe → Developers → Webhooks pointing at the stripe-webhook function.">
                  No Stripe webhook points at GM/OS in {mode} mode
                </Check>
              ) : ours.map((w) => {
                const missing = missingWebhookEvents(w, h.required_events);
                return (
                  <Check key={w.id} ok={w.status === 'enabled' && missing.length === 0}
                    detail={<>
                      {w.url} · <ExtLink href={stripeUrl(mode, 'webhook', w.id)}>open</ExtLink>
                      {missing.length > 0 && <div className="text-red-600 dark:text-red-400">Missing events: {missing.join(', ')}</div>}
                    </>}>
                    Endpoint is {w.status}{missing.length ? `, missing ${missing.length} event${missing.length === 1 ? '' : 's'}` : ' and sends every event GM/OS needs'}
                  </Check>
                );
              })}
              {Array.isArray(h.failed_events) && (
                <Check ok={h.failed_events.length === 0} warn={h.failed_events.length > 0}
                  detail={h.failed_events.length > 0 && (
                    <ul className="mt-1 space-y-0.5">
                      {h.failed_events.slice(0, 8).map((e) => (
                        <li key={e.id}>{fmtDateTime(e.created)} · <span className="font-mono">{e.type}</span> · <ExtLink href={stripeUrl(mode, 'event', e.id)}>open</ExtLink></li>
                      ))}
                    </ul>
                  )}>
                  {h.failed_events.length === 0 ? 'No failed webhook deliveries in the last 30 days' : `${h.failed_events.length} event${h.failed_events.length === 1 ? '' : 's'} Stripe couldn’t deliver in the last 30 days`}
                </Check>
              )}
              <Check ok={!!lastEvent} warn={!lastEvent}
                detail={lastEvent ? `${lastEvent.type} · ${fmtDateTime(lastEvent.received_at)}` : 'Normal before the first checkout.'}>
                {lastEvent ? `Last event received ${hoursSinceEvent < 1 ? 'within the hour' : hoursSinceEvent < 48 ? `${Math.round(hoursSinceEvent)}h ago` : `${Math.round(hoursSinceEvent / 24)} days ago`}` : 'No webhook events received yet'}
              </Check>
            </ul>
            {h.events?.by_type_30d && Object.keys(h.events.by_type_30d).length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {Object.entries(h.events.by_type_30d).sort((a, b) => Number(b[1]) - Number(a[1])).map(([t, n]) => (
                  <span key={t} className="text-[11px] font-mono rounded border border-zinc-200 dark:border-zinc-800 px-1.5 py-0.5 text-zinc-600 dark:text-zinc-400">{t} · {String(n)}</span>
                ))}
              </div>
            )}
          </div>

          <div>
            <SectionTitle>Console</SectionTitle>
            <ul className={cn(CARD, 'divide-y divide-zinc-200 dark:divide-zinc-800')}>
              <Check ok={h.audit_log_ready} detail={!h.audit_log_ready && 'The admin audit database update hasn’t been applied yet.'}>Audit log is recording admin actions</Check>
              <Check ok detail={h.app_url}>Checkout returns customers to</Check>
            </ul>
          </div>

          <div>
            <SectionTitle>Dashboards</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {LINKS.map((l) => <ExtLink key={l.href} href={l.href} className={cn(BUTTON, 'text-zinc-700 dark:text-zinc-300')}>{l.label}</ExtLink>)}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
