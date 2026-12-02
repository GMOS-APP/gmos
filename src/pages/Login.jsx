import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import AuthPanel from '@/components/layout/AuthPanel';
import MarketingShell from '@/components/layout/MarketingShell';

// Dedicated sign-in page, in the marketing site's chrome so the hand-off from
// the landing page to the app feels like one product.
export default function Login() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { document.title = 'Sign in — GM/OS'; }, []);

  // Already signed in → bounce into the app.
  useEffect(() => {
    if (!isLoadingAuth && isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);

  return (
    <MarketingShell width="narrow">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '40px 56px', alignItems: 'center', justifyContent: 'space-between', minHeight: '52vh' }}>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <p className="mk-label mk-muted" style={{ margin: '0 0 18px' }}>Model GM/OS — sign in</p>
          <p className="mk-h1" style={{ fontSize: 'clamp(48px, 7vw, 88px)' }}>Back to<br />the table.</p>
          <p className="mk-lede" style={{ marginTop: 20, fontSize: 17 }}>
            One free campaign with every feature. Your players never need an account.
          </p>
        </div>
        <div style={{ flex: '0 1 384px', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 16 }}>
          <div className="mk-auth"><AuthPanel /></div>
          <Link to="/" className="mk-monolink" style={{ alignSelf: 'flex-start', textDecoration: 'none' }}>← Back to home</Link>
        </div>
      </div>
    </MarketingShell>
  );
}
