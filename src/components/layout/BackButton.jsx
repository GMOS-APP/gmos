import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/** True when there is an earlier page in this tab's GM/OS history to return to. */
export function canGoBack() {
  // React Router keeps its own index in history.state; 0 means this is the
  // first GM/OS page in the tab (opened directly, from a bookmark or another site).
  return typeof window !== 'undefined' && (window.history.state?.idx ?? 0) > 0;
}

/**
 * "Back" that really goes back: returns to the page you came from, so pages
 * like About or Terms never push a new entry and trap you in a Back/forward
 * loop. With nothing to go back to, it goes to `fallback` instead.
 *
 * @param {object} props
 * @param {string} props.fallback Where to go when there's no earlier page.
 * @param {string} props.fallbackLabel Label shown in that case, e.g. "Campaigns".
 * @param {string} [props.className]
 * @param {string} [props.iconClassName]
 */
export default function BackButton({ fallback, fallbackLabel, className = '', iconClassName = 'w-3.5 h-3.5' }) {
  const navigate = useNavigate();
  const back = canGoBack();
  return (
    <button
      type="button"
      onClick={() => (canGoBack() ? navigate(-1) : navigate(fallback))}
      className={className}
    >
      <ArrowLeft className={iconClassName} />
      {back ? 'Back' : fallbackLabel}
    </button>
  );
}
