
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminLogin from './pages/AdminLogin';

// Route guard: if user is already in localStorage, skip login
const PublicRoute = ({ children }) => {
    const stored = localStorage.getItem('sfr_user');
    if (stored) {
        return <Navigate to="/dashboard" replace />;
    }
    return children;
};

// Route guard: if no session, send to login
const PrivateRoute = ({ children }) => {
    const stored = localStorage.getItem('sfr_user');
    if (!stored) {
        return <Navigate to="/login" replace />;
    }
    return children;
};

// Route guard: Admin only
const AdminRoute = ({ children }) => {
    const adminToken = localStorage.getItem('sfr_admin_token');
    if (!adminToken) {
        return <Navigate to="/admin/login" replace />;
    }
    return children;
};

function App() {
    return (
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
                {/* Default → if logged in go to dashboard, else go to login */}
                <Route path="/" element={<Navigate to="/dashboard" replace />} />

                <Route
                    path="/register"
                    element={<Register />}
                />
                <Route
                    path="/login"
                    element={<Login />}
                />
                <Route
                    path="/dashboard"
                    element={
                        <PrivateRoute>
                            <Dashboard />
                        </PrivateRoute>
                    }
                />

                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route
                    path="/admin"
                    element={
                        <AdminRoute>
                            <AdminDashboard />
                        </AdminRoute>
                    }
                />
            </Routes>
        </Router>
    );
}

export default App;
