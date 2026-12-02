import React, { useCallback, useEffect, useState } from 'react';
import { EmptyState, Layout } from './components/Layout';
import { ROUTES } from './config/constants';
import { useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPages } from './pages/AuthPages';
import { ClientDashboard } from './pages/ClientDashboard';
import { HomePage } from './pages/HomePage';
import { InfoPages } from './pages/InfoPages';
import { OpenRolesPage } from './pages/OpenRolesPage';
import { ServicesPricingPage } from './pages/ServicesPricingPage';
import { ValidatorWorkbench } from './pages/ValidatorWorkbench';

function parseHashRoute(): string {
  const raw = window.location.hash || `#${ROUTES.HOME}`;
  const withoutHash = raw.startsWith('#') ? raw.slice(1) : raw;
  const qIdx = withoutHash.indexOf('?');
  const path = qIdx !== -1 ? withoutHash.slice(0, qIdx) : withoutHash;
  return path || ROUTES.HOME;
}

export const App: React.FC = () => {
  const { user, bootLoading } = useAuth();
  const [route, setRoute] = useState<string>(parseHashRoute);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((targetRoute: string) => {
    const clean = targetRoute.startsWith('/') ? targetRoute : `/${targetRoute}`;
    if (window.location.hash !== `#${clean}`) {
      window.location.hash = `#${clean}`;
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setRoute(parseHashRoute());
  }, []);

  const renderPage = () => {
    if (bootLoading && [ROUTES.CLIENT_DASHBOARD, ROUTES.VALIDATOR_WORKBENCH, ROUTES.ADMIN_DASHBOARD].includes(route as never)) {
      return (
        <div className="container section" style={{ textAlign: 'center' }}>
          <span className="spinner" />
          <p style={{ marginTop: 12 }}>Verifying session...</p>
        </div>
      );
    }

    switch (route) {
      case ROUTES.HOME:
        return <HomePage onNavigate={navigate} />;

      case ROUTES.HOW_IT_WORKS:
        return <HomePage onNavigate={navigate} focusHowItWorks />;

      case ROUTES.PRICING:
        return <ServicesPricingPage onNavigate={navigate} />;

      case ROUTES.OPEN_ROLES:
        return <OpenRolesPage />;

      case ROUTES.ABOUT:
        return <InfoPages mode="about" onNavigate={navigate} />;

      case ROUTES.FAQS:
        return <InfoPages mode="faqs" onNavigate={navigate} />;

      case ROUTES.CONTACT:
        return <InfoPages mode="contact" onNavigate={navigate} />;

      case ROUTES.TERMS:
        return <InfoPages mode="terms" onNavigate={navigate} />;

      case ROUTES.PRIVACY:
        return <InfoPages mode="privacy" onNavigate={navigate} />;

      case ROUTES.LOGIN:
        return <AuthPages mode="login" onNavigate={navigate} />;

      case ROUTES.REGISTER:
        return <AuthPages mode="register" onNavigate={navigate} />;

      case ROUTES.CLIENT_DASHBOARD:
        if (!user) return <AuthPages mode="login" onNavigate={navigate} />;
        if (user.role !== 'CLIENT' && user.role !== 'ADMIN') {
          return (
            <div className="container section">
              <EmptyState
                title="Client Portal Access Only"
                description="Your current account does not hold a Client company role."
                action={
                  <button type="button" className="btn btn-primary" onClick={() => navigate(ROUTES.VALIDATOR_WORKBENCH)}>
                    Go to Validator Workbench
                  </button>
                }
              />
            </div>
          );
        }
        return <ClientDashboard />;

      case ROUTES.VALIDATOR_WORKBENCH:
        if (!user) return <AuthPages mode="login" onNavigate={navigate} />;
        if (user.role !== 'VALIDATOR' && user.role !== 'ADMIN') {
          return (
            <div className="container section">
              <EmptyState
                title="Validator Access Required"
                description="This workspace is restricted to authorized Human Validators and Administrators."
                action={
                  <button type="button" className="btn btn-primary" onClick={() => navigate(ROUTES.CLIENT_DASHBOARD)}>
                    Return to Client Dashboard
                  </button>
                }
              />
            </div>
          );
        }
        return <ValidatorWorkbench />;

      case ROUTES.ADMIN_DASHBOARD:
        if (!user) return <AuthPages mode="login" onNavigate={navigate} />;
        if (user.role !== 'ADMIN') {
          return (
            <div className="container section">
              <EmptyState
                title="Administrator Access Required"
                description="Only system administrators can access the Operations Command Centre."
                action={
                  <button type="button" className="btn btn-primary" onClick={() => navigate(ROUTES.HOME)}>
                    Return Home
                  </button>
                }
              />
            </div>
          );
        }
        return <AdminDashboard onNavigate={navigate} />;

      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <Layout currentRoute={route} onNavigate={navigate}>
      {renderPage()}
    </Layout>
  );
};
