import React, { useId, useState } from 'react';
import { supabase } from '@/api/supabaseClient';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Email capture for the blog. Inserts into newsletter_subscribers (anon-insert
 * RLS). A duplicate address is treated as success — same friendly result.
 * `inline` renders just the field and button (for mastheads and bands);
 * otherwise a full block with a heading.
 */
export default function NewsletterSignup({ source = 'blog', inline = false, label = 'Get new posts' }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | done | error

  const submit = async (e) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!EMAIL_RE.test(value)) { setStatus('error'); return; }
    setStatus('sending');
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: value, source });
    // 23505 = already subscribed; from the reader's view that's still success.
    if (error && error.code !== '23505') { setStatus('error'); return; }
    setStatus('done');
  };

  const form = status === 'done' ? (
    <p className="mk-label" role="status" style={{ margin: 0, minHeight: 44, display: 'flex', alignItems: 'center' }}>
      ✓ You&rsquo;re on the list — thanks
    </p>
  ) : (
    <div>
      <form className="mk-form" onSubmit={submit} noValidate>
        <label htmlFor={id} className="mk-sr">Email address</label>
        <input
          id={id}
          type="email"
          className="mk-field"
          value={email}
          onChange={(e) => { setEmail(e.target.value); if (status === 'error') setStatus('idle'); }}
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={status === 'error'}
        />
        <button type="submit" className="mk-form-btn" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : label}
        </button>
      </form>
      {status === 'error' && <p className="mk-mono" role="alert" style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--mk-accent)' }}>Please enter a valid email address.</p>}
    </div>
  );

  if (inline) return form;

  return (
    <section style={{ marginTop: 64, padding: '28px 0', borderTop: '1.5px solid var(--mk-line)', borderBottom: '1.5px solid var(--mk-line)', display: 'flex', flexWrap: 'wrap', gap: '16px 32px', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <h2 className="mk-h3" style={{ fontSize: 22 }}>Get new field notes by email</h2>
        <p className="mk-body" style={{ margin: '4px 0 0', fontSize: 15 }}>GM tips, prep methods and product updates. No spam, unsubscribe any time.</p>
      </div>
      {form}
    </section>
  );
}
