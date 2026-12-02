import { lazy, Suspense, useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { DashboardLayout } from './pages/DashboardLayout';

const AuthLayout = lazy(() => import('./pages/Auth/AuthLayout').then((module) => ({ default: module.AuthLayout })));
const LoginPage = lazy(() => import('./pages/Auth/LoginPage').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('./pages/Auth/RegisterPage').then((module) => ({ default: module.RegisterPage })));
const CreateCasePage = lazy(() => import('./pages/Cases/CreateCasePage').then((module) => ({ default: module.CreateCasePage })));
const MyCasesPage = lazy(() => import('./pages/Cases/MyCasesPage').then((module) => ({ default: module.MyCasesPage })));
const ProfilePage = lazy(() => import('./pages/Profile/ProfilePage').then((module) => ({ default: module.ProfilePage })));
const CaseDetailsPage = lazy(() => import('./pages/Cases/CaseDetailsPage').then((module) => ({ default: module.CaseDetailsPage })));
const CaseChatPage = lazy(() => import('./pages/Cases/CaseChatPage').then((module) => ({ default: module.CaseChatPage })));
const GuidelinesPage = lazy(() => import('./pages/Guidelines/GuidelinesPage').then((module) => ({ default: module.GuidelinesPage })));
const RhCasesListPage = lazy(() => import('./pages/RH/RhCasesListPage').then((module) => ({ default: module.RhCasesListPage })));
const RhCaseDetailsPage = lazy(() => import('./pages/RH/RhCaseDetailsPage').then((module) => ({ default: module.RhCaseDetailsPage })));
const RhDashboardPage = lazy(() => import('./pages/RH/RhDashboardPage').then((module) => ({ default: module.RhDashboardPage })));
const RhMessagesPage = lazy(() => import('./pages/RH/RhMessagesPage').then((module) => ({ default: module.RhMessagesPage })));
const RhGuidelinesPage = lazy(() => import('./pages/RH/RhGuidelinesPage').then((module) => ({ default: module.RhGuidelinesPage })));
const ClaimsAdminPage = lazy(() => import('./pages/Admin/ClaimsAdminPage').then((module) => ({ default: module.ClaimsAdminPage })));

function RouteLoading() {
  return <div className="route-loading" role="status">Carregando página…</div>;
}

function App() {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => !!localStorage.getItem('@SafeLine:token'));
  const [authorizationRole, setAuthorizationRole] = useState<string | null>(
    () => localStorage.getItem('@SafeLine:role')
  );
  const navigate = useNavigate();

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem('@SafeLine:token');
      localStorage.removeItem('@SafeLine:role');
      localStorage.removeItem('@SafeLine:email');
      setIsAuthenticated(false);
      setAuthorizationRole(null);
      navigate('/');
    };

    const handleAuthorizationChanged = () => {
      setAuthorizationRole(localStorage.getItem('@SafeLine:role'));
    };

    window.addEventListener('safeline:unauthorized', handleUnauthorized);
    window.addEventListener('safeline:authorization-changed', handleAuthorizationChanged);
    return () => {
      window.removeEventListener('safeline:unauthorized', handleUnauthorized);
      window.removeEventListener('safeline:authorization-changed', handleAuthorizationChanged);
    };
  }, [navigate]);

  const handleLoginSuccess = (_email?: string, role?: string) => {
    setIsAuthenticated(true);
    const userRole = role || localStorage.getItem('@SafeLine:role');
    setAuthorizationRole(userRole);
    const isManagementRole = userRole === 'ADMIN' || userRole === 'HR_ADMIN' || userRole === 'HR_MANAGER' || userRole === 'HR';

    if (isManagementRole) {
      navigate('/rh/cases');
    } else {
      navigate('/my-cases');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('@SafeLine:token');
    localStorage.removeItem('@SafeLine:role');
    localStorage.removeItem('@SafeLine:email');
    setIsAuthenticated(false);
    setAuthorizationRole(null);
    navigate('/');
  };

  // Rotas Privadas (Colaborador / RH)
  if (isAuthenticated) {
    const role = authorizationRole ?? localStorage.getItem('@SafeLine:role');
    const isManagementRole = role === 'ADMIN' || role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'HR';
    const canManageClaims = role === 'ADMIN' || role === 'HR_ADMIN' || role === 'HR_MANAGER';
    const defaultRedirect = isManagementRole ? '/rh/cases' : '/my-cases';

    return (
      <DashboardLayout onLogout={handleLogout}>
        <Suspense fallback={<RouteLoading />}>
          <Routes>
          <Route path="/rh/dashboard" element={isManagementRole ? <RhDashboardPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/rh/cases" element={isManagementRole ? <RhCasesListPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/rh/casos" element={isManagementRole ? <RhCasesListPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/rh/cases/:id" element={isManagementRole ? <RhCaseDetailsPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/rh/casos/:id" element={isManagementRole ? <RhCaseDetailsPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/rh/mensagens" element={isManagementRole ? <RhMessagesPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/rh/mensagens/:caseId" element={isManagementRole ? <RhMessagesPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/rh/acessos" element={canManageClaims ? <ClaimsAdminPage /> : <Navigate to={defaultRedirect} replace />} />
          <Route path="/admin/claims" element={canManageClaims ? <Navigate to="/rh/acessos" replace /> : <Navigate to={defaultRedirect} replace />} />
          
          <Route path="/my-cases" element={<MyCasesPage />} />
          <Route path="/my-cases/:id" element={<CaseDetailsPage />} /> 
          <Route path="/new-report" element={<CreateCasePage onBack={() => navigate(defaultRedirect)} />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/guidelines" element={isManagementRole ? <RhGuidelinesPage /> : <GuidelinesPage />} />
          <Route path="/orientacoes" element={isManagementRole ? <RhGuidelinesPage /> : <GuidelinesPage />} />
          
          <Route path="/mensagens" element={<CaseChatPage />} />
          {/* Nova Rota Adicionada: Permite carregar o chat com o ID do caso específico */}
          <Route path="/mensagens/:caseId" element={<CaseChatPage />} />
          
          <Route path="*" element={<Navigate to={defaultRedirect} replace />} />
          </Routes>
        </Suspense>
      </DashboardLayout>
    );
  }

  // Rotas Públicas (Login / Cadastro)
  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
      <Route path="/" element={
        <AuthLayout activeTab={activeTab} onTabChange={setActiveTab}>
          {activeTab === 'login' ? (
            <LoginPage onSuccess={handleLoginSuccess} />
          ) : (
            <RegisterPage onSuccess={() => setActiveTab('login')} />
          )}
        </AuthLayout>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
