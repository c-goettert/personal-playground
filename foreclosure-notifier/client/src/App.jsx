import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Auctions from './pages/Auctions';
import Layout from './components/Layout';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/check', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth/login" element={<Login onLogin={setUser} />} />
        <Route
          path="/"
          element={
            user ? (
              <Layout user={user} onLogout={() => setUser(null)}>
                <Dashboard user={user} />
              </Layout>
            ) : (
              <Navigate to="/auth/login" replace />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            user ? (
              <Layout user={user} onLogout={() => setUser(null)}>
                <Dashboard user={user} />
              </Layout>
            ) : (
              <Navigate to="/auth/login" replace />
            )
          }
        />
        <Route
          path="/auctions"
          element={
            user ? (
              <Layout user={user} onLogout={() => setUser(null)}>
                <Auctions user={user} />
              </Layout>
            ) : (
              <Navigate to="/auth/login" replace />
            )
          }
        />
        <Route
          path="/subscriptions/manage"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/auth/login" replace />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

