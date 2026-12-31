import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PlaygroundScrollPortal } from './components/PlaygroundScrollPortal';
import { HomePage } from './pages/HomePage';
const HowItWorksPage = React.lazy(() =>
  import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })),
);
const WhyFlowerRootPage = React.lazy(() =>
  import('./pages/WhyFlowerRootPage').then((m) => ({
    default: m.WhyFlowerRootPage,
  })),
);
const importPlaygroundPage = () =>
  import('./pages/PlaygroundPage').then((m) => ({ default: m.PlaygroundPage }));
let playgroundPagePromise: ReturnType<typeof importPlaygroundPage> | null = null;
function preloadPlaygroundPage() {
  if (!playgroundPagePromise) {
    playgroundPagePromise = importPlaygroundPage();
  }
  return playgroundPagePromise;
}
const PlaygroundPage = React.lazy(preloadPlaygroundPage);
const AgentDashboard = React.lazy(() => import('./pages/AgentDashboard'));
const DashboardPage = React.lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const AccountDashboard = React.lazy(() =>
  import('./pages/AccountDashboard').then((m) => ({
    default: m.AccountDashboard,
  })),
);
import { ExamplesPage } from './pages/ExamplesPage';
import { AboutPage } from './pages/AboutPage';
const DocsPage = React.lazy(() =>
  import('./pages/DocsPage').then((m) => ({ default: m.DocsPage })),
);
import {
  DashboardTab,
  DocSlug,
  RoutePath,
  SessionActivityLog,
} from './types/security';
import { sessionSecurityStore } from './services/sessionSecurityStore';
import { supabase } from './services/accountApi';
import { getDocItem, isValidDocSlug } from './data/docsNavigation';

function parseLocationFromPath(pathname: string): {
  route: RoutePath;
  docSlug: DocSlug;
  dashboardTab: DashboardTab;
} {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/how-it-works') {
    return {
      route: '/how-it-works',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/why-flowerroot') {
    return {
      route: '/why-flowerroot',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/playground') {
    return {
      route: '/playground',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/dashboard' || normalized === '/dashboard/overview') {
    return {
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/dashboard/logs') {
    return {
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: 'logs',
    };
  }
  if (normalized === '/dashboard/agent') {
    return {
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: 'agent',
    };
  }
  if (normalized === '/workspace') {
    return {
      route: '/workspace',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/examples')
    return {
      route: '/examples',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  if (normalized === '/about') {
    return {
      route: '/about',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/docs') {
    return {
      route: '/docs',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized.startsWith('/docs/')) {
    const rawSlug = normalized.slice('/docs/'.length);
    return {
      route: '/docs',
      docSlug: isValidDocSlug(rawSlug) ? rawSlug : 'quickstart',
      dashboardTab: 'overview',
    };
  }
  return { route: '/', docSlug: 'quickstart', dashboardTab: 'overview' };
}

function inspectDashboardAuthCallback(loc: Location): {
  isCallback: boolean;
  isRecovery: boolean;
  errorMessage: string;
} {
  const normalized = loc.pathname.replace(/\/+$/, '') || '/';
  if (normalized !== '/dashboard') {
    return { isCallback: false, isRecovery: false, errorMessage: '' };
  }

  const hashParams = new URLSearchParams(loc.hash.replace(/^#/, ''));
  const searchParams = new URLSearchParams(loc.search);

  const hashType = hashParams.get('type');
  const searchType = searchParams.get('type');
  const isRecovery = hashType === 'recovery' || searchType === 'recovery';

  const errorMessage =
    hashParams.get('error_description') ||
    searchParams.get('error_description') ||
    hashParams.get('error') ||
    searchParams.get('error') ||
    '';

  const isCallback =
    hashParams.has('access_token') ||
    hashParams.has('refresh_token') ||
    searchParams.has('code') ||
    searchParams.has('token_hash') ||
    Boolean(hashType) ||
    Boolean(searchType) ||
    Boolean(errorMessage);

  return { isCallback, isRecovery, errorMessage };
}

const PAGE_TITLES: Record<Exclude<RoutePath, '/docs'>, string> = {
  '/': 'FlowerRoot — Security for AI Agents',
  '/how-it-works': 'FlowerRoot — How It Works',
  '/why-flowerroot': 'FlowerRoot — Why FlowerRoot?',
  '/playground': 'FlowerRoot — Security Playground',
  '/dashboard': 'FlowerRoot — Security Dashboard',
  '/workspace': 'FlowerRoot — Account Workspace',
  '/examples': 'FlowerRoot — Workflow examples',
  '/about': 'FlowerRoot — About',
};

export default function App() {
  return (
    <React.Suspense
      fallback={
        <p role="status" className="p-8">
          Loading FlowerRoot…
        </p>
      }
    >
      <Application />
    </React.Suspense>
  );
}
function Application() {
  const initialCallbackRef = useRef(
    inspectDashboardAuthCallback(window.location),
  );

  const [{ route, docSlug, dashboardTab }, setLocationState] = useState<{
    route: RoutePath;
    docSlug: DocSlug;
    dashboardTab: DashboardTab;
  }>(() => parseLocationFromPath(window.location.pathname));

  const [user, setUser] = useState<
    import('@supabase/supabase-js').User | null | undefined
  >(undefined);
  const isSignedIn = Boolean(user);
  const [focus, setFocus] = useState({ owner: '', id: '' });
  const activeAgent = user && focus.owner === user.id ? focus.id : '';
  function openAgent(path: RoutePath, id: string) {
    setFocus({ owner: user?.id || '', id });
    navigate(path);
  }
  const [recoveryCallback, setRecoveryCallback] = useState(
    () => initialCallbackRef.current.isRecovery,
  );
  const [callbackError, setCallbackError] = useState('');

  const [sessionLogs, setSessionLogs] = useState<SessionActivityLog[]>(() =>
    sessionSecurityStore.loadLogs(),
  );

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);

      const pending = initialCallbackRef.current;
      if (pending.isCallback) {
        initialCallbackRef.current = {
          isCallback: false,
          isRecovery: false,
          errorMessage: '',
        };
        if (pending.isRecovery) {
          setRecoveryCallback(true);
        }
        if (pending.errorMessage || error) {
          setCallbackError(pending.errorMessage || error?.message || '');
        }
        if (window.location.pathname !== '/workspace') {
          window.history.replaceState({}, '', '/workspace');
        }
        setLocationState({
          route: '/workspace',
          docSlug: 'quickstart',
          dashboardTab: 'overview',
        });
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;
        setUser(session?.user ?? null);

        if (event === 'PASSWORD_RECOVERY') {
          setRecoveryCallback(true);
          const currentPath =
            window.location.pathname.replace(/\/+$/, '') || '/';
          if (currentPath === '/dashboard') {
            window.history.replaceState({}, '', '/workspace');
            setLocationState({
              route: '/workspace',
              docSlug: 'quickstart',
              dashboardTab: 'overview',
            });
          }
        }
      },
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (route === '/docs') {
      const article = getDocItem(docSlug);
      document.title = `FlowerRoot Docs — ${article.title}`;
    } else {
      document.title = PAGE_TITLES[route];
    }
  }, [route, docSlug]);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash && !hash.includes('=')) {
      window.setTimeout(() => {
        const target = document.getElementById(hash);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    }
  }, [route, docSlug]);

  const [backReturnToken, setBackReturnToken] = useState(0);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = parseLocationFromPath(window.location.pathname);
      setLocationState(next);
      const state = event.state as { frPortalOrigin?: boolean } | null;
      if (next.route !== '/playground' && state?.frPortalOrigin) {
        setBackReturnToken((count) => count + 1);
      } else {
        setBackReturnToken(0);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pendingInstantScrollTopRef = useRef(false);

  useLayoutEffect(() => {
    if (!pendingInstantScrollTopRef.current) return;
    pendingInstantScrollTopRef.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [route, docSlug]);

  const navigate = useCallback(
    (
      nextRoute: RoutePath,
      hash?: string,
      nextDocSlug?: DocSlug,
      scrollBehavior: 'smooth' | 'instant' = 'smooth',
    ) => {
      const targetSlug = nextDocSlug ?? 'quickstart';
      const basePath =
        nextRoute === '/docs' ? `/docs/${targetSlug}` : nextRoute;
      const url = hash ? `${basePath}#${hash}` : basePath;

      if (window.location.pathname + window.location.hash !== url) {
        window.history.pushState({}, '', url);
      }

      if (!hash && scrollBehavior === 'instant') {
        pendingInstantScrollTopRef.current = true;
      }

      setBackReturnToken(0);
      setLocationState({
        route: nextRoute,
        docSlug: targetSlug,
        dashboardTab: 'overview',
      });

      if (hash) {
        window.setTimeout(() => {
          const target = document.getElementById(hash);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
          }
        }, 60);
      } else if (scrollBehavior !== 'instant') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [],
  );

  const handleEnterPlaygroundFromPortal = useCallback(
    (scrollBehavior: 'smooth' | 'instant') => {
      if (scrollBehavior === 'instant') {
        const originPath = window.location.pathname;
        void preloadPlaygroundPage().finally(() => {
          if (window.location.pathname === originPath) {
            const existingState =
              window.history.state && typeof window.history.state === 'object'
                ? window.history.state
                : {};
            window.history.replaceState(
              { ...existingState, frPortalOrigin: true },
              '',
            );
            navigate('/playground', undefined, undefined, 'instant');
          }
        });
      } else {
        navigate('/playground', undefined, undefined, 'smooth');
      }
    },
    [navigate],
  );

  const handleSelectDashboardTab = useCallback((nextTab: DashboardTab) => {
    const targetPath =
      nextTab === 'overview' ? '/dashboard' : `/dashboard/${nextTab}`;

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    setLocationState({
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: nextTab,
    });
  }, []);

  const handleRecordSessionLogs = useCallback(
    (newLogs: SessionActivityLog[]) => {
      if (newLogs.length === 0) return;
      const updated = sessionSecurityStore.appendLogs(newLogs);
      setSessionLogs(updated);
    },
    [],
  );

  const handleClearSessionLogs = useCallback(() => {
    const cleared = sessionSecurityStore.clearLogs();
    setSessionLogs(cleared);
  }, []);

  if (route === '/dashboard') {
    if (user === undefined)
      return (
        <p role="status" className="p-6">
          Loading dashboard…
        </p>
      );
    if (user)
      return (
        <AgentDashboard
          key={user.id}
          user={user}
          initialAgent={activeAgent}
          onWorkspace={(id) => openAgent('/workspace', id)}
          onNavigate={navigate}
          logs={dashboardTab === 'logs'}
          onLogs={(show) =>
            handleSelectDashboardTab(show ? 'logs' : 'overview')
          }
        />
      );
    return (
      <DashboardPage
        logs={sessionLogs}
        activeTab={dashboardTab}
        isSignedIn={isSignedIn}
        onSelectTab={handleSelectDashboardTab}
        onClearSession={handleClearSessionLogs}
        onNavigate={navigate}
      />
    );
  }

  if (route === '/workspace') {
    return (
      <AccountDashboard
        onHome={() => navigate('/')}
        initialAgent={activeAgent}
        onDashboard={(id) => openAgent('/dashboard', id)}
        isRecovery={recoveryCallback}
        onRecoveryComplete={() => setRecoveryCallback(false)}
        initialError={callbackError}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900">
      <Navbar
        isSignedIn={isSignedIn}
        activeRoute={route}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {route === '/' && <HomePage onNavigate={navigate} />}

        {route === '/how-it-works' && <HowItWorksPage onNavigate={navigate} />}

        {route === '/why-flowerroot' && <WhyFlowerRootPage />}

        {route === '/playground' && (
          <PlaygroundPage
            isSignedIn={isSignedIn}
            onRecordSessionLogs={handleRecordSessionLogs}
            onNavigate={navigate}
          />
        )}

        {route === '/examples' && <ExamplesPage onNavigate={navigate} />}
        {route === '/about' && <AboutPage onNavigate={navigate} />}

        {route === '/docs' && (
          <DocsPage activeSlug={docSlug} onNavigate={navigate} />
        )}
      </main>

      <Footer onNavigate={navigate} />

      {route !== '/playground' && (
        <PlaygroundScrollPortal
          activeRoute={route}
          backReturnToken={backReturnToken}
          onEnterPlayground={handleEnterPlaygroundFromPortal}
          onPreloadPlayground={() => {
            void preloadPlaygroundPage();
          }}
        />
      )}
    </div>
  );
}
