import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useNotifications } from '@/lib/NotificationContext';
import { useRecentSignups, writeMarker, readMarker, desktopAlertsEnabled, ALERTED_KEY, ALERTED_IDS_KEY } from '@/lib/useSignupAlerts';
import { freshSignups } from '@/lib/signupInsights';

const who = (s) => (s.name ? `${s.name} (${s.email})` : s.email);

const readIds = () => {
  try { const v = JSON.parse(readMarker(ALERTED_IDS_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

// Admin-only, renders nothing: raises a tray notification (and, if the admin
// opted in, a desktop notification) whenever someone new signs up.
export default function SignupAlertWatcher() {
  const { isAdmin } = useAuth();
  const notifications = useNotifications();
  const navigate = useNavigate();

  const onResult = useCallback(({ signups, total }) => {
    // A poll that started before an account switch must not land in the next account's tray.
    if (!isAdmin || !signups.length) return;
    // Advance the marker to the newest signup's exact DB timestamp (newest first).
    writeMarker(ALERTED_KEY, signups[0].created_at);
    const { fresh, ids } = freshSignups(signups, readIds());
    writeMarker(ALERTED_IDS_KEY, JSON.stringify(ids));
    if (!fresh.length) return;
    const count = Math.max(fresh.length, total - (signups.length - fresh.length));
    const title = count === 1 ? 'New signup' : `${count} new signups`;
    const body = count <= 3
      ? fresh.map(who).join(', ')
      : `${fresh.slice(0, 3).map(who).join(', ')} and ${count - 3} more`;
    notifications?.notify({ title, body, type: 'info' });
    if (desktopAlertsEnabled()) {
      try {
        const n = new Notification(`GM/OS: ${title}`, { body, tag: 'gmos-signups' });
        n.onclick = () => { window.focus(); navigate('/admin/users'); n.close(); };
      } catch { /* some browsers only allow notifications from a service worker */ }
    }
  }, [isAdmin, notifications, navigate]);

  // Keep polling in a background tab when desktop alerts are on — that's when they matter.
  useRecentSignups(ALERTED_KEY, { enabled: isAdmin, onResult, pollWhenHidden: desktopAlertsEnabled });
  return null;
}
