import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useNotifications } from '@/lib/NotificationContext';
import { useRecentSignups, writeMarker, desktopAlertsEnabled, ALERTED_KEY } from '@/lib/useSignupAlerts';

const who = (s) => (s.name ? `${s.name} (${s.email})` : s.email);

// Admin-only, renders nothing: raises a tray notification (and, if the admin
// opted in, a desktop notification) whenever someone new signs up.
export default function SignupAlertWatcher() {
  const { isAdmin } = useAuth();
  const notifications = useNotifications();
  const navigate = useNavigate();

  const onResult = useCallback(({ signups, total }) => {
    if (!signups.length) return;
    writeMarker(ALERTED_KEY, signups[0].created_at); // newest first
    const title = total === 1 ? 'New signup' : `${total} new signups`;
    const body = total <= 3
      ? signups.map(who).join(', ')
      : `${signups.slice(0, 3).map(who).join(', ')} and ${total - 3} more`;
    notifications?.notify({ title, body, type: 'info' });
    if (desktopAlertsEnabled()) {
      try {
        const n = new Notification(`GM/OS: ${title}`, { body, tag: 'gmos-signups' });
        n.onclick = () => { window.focus(); navigate('/admin/users'); n.close(); };
      } catch { /* some browsers only allow notifications from a service worker */ }
    }
  }, [notifications, navigate]);

  useRecentSignups(ALERTED_KEY, { enabled: isAdmin, onResult });
  return null;
}
