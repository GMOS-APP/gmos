import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { UpgradeProvider } from '@/components/billing/UpgradeProvider';
import { consumeNext } from '@/lib/postLogin';
import { Suspense, lazy, useEffect } from 'react';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import LandingPage from '@/components/layout/LandingPage';
import PageLoader from '@/components/common/PageLoader';
const PublicPlayerView = lazy(() => import('@/pages/PublicPlayerView'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy'));
const Terms = lazy(() => import('@/pages/Terms'));
const About = lazy(() => import('@/pages/About'));
const Help = lazy(() => import('@/pages/Help'));
const AdminConsole = lazy(() => import('@/pages/AdminConsole'));
const Blog = lazy(() => import('@/pages/Blog'));
const BlogPost = lazy(() => import('@/pages/BlogPost'));
const Login = lazy(() => import('@/pages/Login'));
const CompareHub = lazy(() => import('@/pages/CompareHub'));
const ComparisonPage = lazy(() => import('@/pages/ComparisonPage'));
const FeaturesHub = lazy(() => import('@/pages/FeaturesHub'));
const FeaturePage = lazy(() => import('@/pages/FeaturePage'));
const Pricing = lazy(() => import('@/pages/Pricing'));
import AccentSync from '@/lib/AccentSync';
import ChangelogDialog from '@/components/layout/ChangelogDialog';
import EasterEggHost from '@/components/easter/EasterEggHost';
import BootSequence from '@/components/layout/BootSequence';
import { AudioPlayerProvider } from '@/lib/AudioPlayerContext';
import { NotificationProvider } from '@/lib/NotificationContext';
import SignupAlertWatcher from '@/components/layout/SignupAlertWatcher';
import { Analytics } from '@vercel/analytics/react';
import UpdatePrompt from '@/components/layout/UpdatePrompt';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const { pathname } = useLocation();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-zinc-950">
        <div className="w-8 h-8 border-4 border-zinc-800 border-t-amber-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Signed out, "/" and the member pages (deep links that send you to sign in)
    // show the landing page; any other URL is a real not-found, not a copy of
    // the homepage (which crawlers would treat as a soft 404).
    const first = pathname.replace(/^\/+/, '').split('/')[0].toLowerCase();
    const known = first === '' || Object.keys(Pages).some((k) => k.toLowerCase() === first);
    return known ? <LandingPage /> : <PageNotFound />;
  }

  return (
    <>
    <BootSequence />
    <ChangelogDialog />
    <EasterEggHost />
    <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
          <MainPage />
        </LayoutWrapper>
      } />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </Suspense>
    </>
  );
};

// After Google sign-in (which always returns to the site root), go on to the
// page the user started from, e.g. checkout for the plan they picked.
function PostLoginRedirect() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (isLoadingAuth || !isAuthenticated) return;
    const next = consumeNext();
    if (next) navigate(next, { replace: true });
  }, [isAuthenticated, isLoadingAuth, navigate]);
  return null;
}

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <AudioPlayerProvider>
          <NotificationProvider>
            <AccentSync />
            <UpdatePrompt />
            <Router basename={import.meta.env.BASE_URL}>
              <NavigationTracker />
              <SignupAlertWatcher />
              <PostLoginRedirect />
              <UpgradeProvider>
              <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/player-view/public" element={<PublicPlayerView />} />
                <Route path="/PrivacyPolicy" element={<PrivacyPolicy />} />
                <Route path="/Terms" element={<Terms />} />
                <Route path="/About" element={<About />} />
                <Route path="/Help" element={<Help />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/compare" element={<CompareHub />} />
                <Route path="/compare/:slug" element={<ComparisonPage />} />
                <Route path="/features" element={<FeaturesHub />} />
                <Route path="/features/:slug" element={<FeaturePage />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/admin/*" element={<AdminConsole />} />
                <Route path="/*" element={<AuthenticatedApp />} />
              </Routes>
              </Suspense>
              </UpgradeProvider>
            </Router>
            <Toaster />
            <Analytics />
          </NotificationProvider>
        </AudioPlayerProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
