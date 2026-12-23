
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import ClientDashboard from './pages/ClientDashboard';
import Drones from './pages/Drones';
import Clients from './pages/Clients';
import FlightRequests from './pages/FlightRequests';

import './App.css';

function App() {
  const [auth, setAuth] = useState(() => {
    try {
      const savedAuth = JSON.parse(localStorage.getItem('droneFleetAuth') || 'null');
      if (savedAuth?.token && ['admin', 'client'].includes(savedAuth.user?.role)) return savedAuth;
    } catch {
      localStorage.removeItem('droneFleetAuth');
    }
    return null;
  });

  function handleLogin(data) {
    const authData = {
      token: data.token,
      user: data.user
    };

    localStorage.setItem('droneFleetAuth', JSON.stringify(authData));
    setAuth(authData);
  }

  function handleLogout() {
    localStorage.removeItem('droneFleetAuth');
    setAuth(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            auth ? (
              <Navigate to={auth.user.role === 'admin' ? '/admin' : '/client'} />
            ) : (
              <Login onLogin={handleLogin} />
            )
          }
        />

        <Route
          path="/admin"
          element={
            auth?.user?.role === 'admin' ? (
              <AdminDashboard
                user={auth.user}
                token={auth.token}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        <Route
          path="/drones"
          element={
            auth?.user?.role === 'admin' ? (
              <Drones
                user={auth.user}
                token={auth.token}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        <Route
          path="/client"
          element={
            auth?.user?.role === 'client' ? (
              <ClientDashboard
                user={auth.user}
                token={auth.token}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        <Route
          path="/clients"
          element={
            auth?.user?.role === 'admin' ? (
              <Clients user={auth.user} token={auth.token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        <Route
          path="/flights"
          element={
            auth ? (
              <FlightRequests user={auth.user} token={auth.token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        <Route
          path="*"
          element={
            <Navigate
              to={
                auth
                  ? auth.user.role === 'admin'
                    ? '/admin'
                    : '/client'
                  : '/login'
              }
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
