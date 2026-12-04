import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from './pages/Auth/AuthLayout';
import { LoginPage } from './pages/Auth/LoginPage';
import { RegisterPage } from './pages/Auth/RegisterPage';
import { CreateCasePage } from './pages/Cases/CreateCasePage';
import { MyCasesPage } from './pages/Cases/MyCasesPage';
import { DashboardLayout } from './pages/DashboardLayout';
import { ProfilePage } from './pages/Profile/ProfilePage';
import { CaseDetailsPage } from './pages/Cases/CaseDetailsPage';
import { CaseChatPage } from './pages/Cases/CaseChatPage';
import { GuidelinesPage } from './pages/Guidelines/GuidelinesPage';
import { RhCasesListPage } from './pages/RH/RhCasesListPage';
import { RhCaseDetailsPage } from './pages/RH/RhCaseDetailsPage';
import { RhDashboardPage } from './pages/RH/RhDashboardPage';
import { RhMessagesPage } from './pages/RH/RhMessagesPage';
import { RhGuidelinesPage } from './pages/RH/RhGuidelinesPage';
import { ClaimsAdminPage } from './pages/Admin/ClaimsAdminPage';
import { NotFoundPage } from './pages/NotFound/NotFoundPage';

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
      <Routes>
        <Route
          path="*"
          element={<NotFoundPage homePath={defaultRedirect} isAuthenticated />}
        />
        <Route element={<DashboardLayout onLogout={handleLogout} />}>
          <Route path="/" element={<Navigate to={defaultRedirect} replace />} />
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
        </Route>
      </Routes>
    );
  }

  // Rotas Públicas (Login / Cadastro)
  return (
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

      <Route path="/rh/dashboard" element={<Navigate to="/" replace />} />
      <Route path="/rh/cases" element={<Navigate to="/" replace />} />
      <Route path="/rh/casos" element={<Navigate to="/" replace />} />
      <Route path="/rh/cases/:id" element={<Navigate to="/" replace />} />
      <Route path="/rh/casos/:id" element={<Navigate to="/" replace />} />
      <Route path="/rh/mensagens" element={<Navigate to="/" replace />} />
      <Route path="/rh/mensagens/:caseId" element={<Navigate to="/" replace />} />
      <Route path="/rh/acessos" element={<Navigate to="/" replace />} />
      <Route path="/admin/claims" element={<Navigate to="/" replace />} />
      <Route path="/my-cases" element={<Navigate to="/" replace />} />
      <Route path="/my-cases/:id" element={<Navigate to="/" replace />} />
      <Route path="/new-report" element={<Navigate to="/" replace />} />
      <Route path="/profile" element={<Navigate to="/" replace />} />
      <Route path="/guidelines" element={<Navigate to="/" replace />} />
      <Route path="/orientacoes" element={<Navigate to="/" replace />} />
      <Route path="/mensagens" element={<Navigate to="/" replace />} />
      <Route path="/mensagens/:caseId" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFoundPage homePath="/" />} />
    </Routes>
  );
}

export default App;
