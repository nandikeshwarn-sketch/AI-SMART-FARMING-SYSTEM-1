import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ToastProvider } from './components/Toast.tsx';
import { Layout } from './components/Layout.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { Chatbot } from './pages/Chatbot.tsx';
import { CropRecommendation } from './pages/CropRecommendation.tsx';
import { Weather } from './pages/Weather.tsx';
import { DocumentVault } from './pages/DocumentVault.tsx';
import { FarmerCommunity } from './pages/FarmerCommunity.tsx';
import { GovernmentSchemes } from './pages/GovernmentSchemes.tsx';
import { MandiPrices } from './pages/MandiPrices.tsx';

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8faf8] text-[#526358] gap-2.5 text-sm">
        <Loader2 className="w-4 h-4 animate-spin text-[#156f3c]" />
        <span>Loading KrishiMitra…</span>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return <Layout>{children}</Layout>;
}

function PublicAuthRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8faf8] text-[#526358] gap-2.5 text-sm">
        <Loader2 className="w-4 h-4 animate-spin text-[#156f3c]" />
        <span>Loading KrishiMitra…</span>
      </div>
    );
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <AuthPage />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<PublicAuthRoute />} />
            <Route
              path="/"
              element={
                <ProtectedShell>
                  <Dashboard />
                </ProtectedShell>
              }
            />
            <Route
              path="/chatbot"
              element={
                <ProtectedShell>
                  <Chatbot />
                </ProtectedShell>
              }
            />
            <Route
              path="/crops"
              element={
                <ProtectedShell>
                  <CropRecommendation />
                </ProtectedShell>
              }
            />
            <Route
              path="/weather"
              element={
                <ProtectedShell>
                  <Weather />
                </ProtectedShell>
              }
            />
            <Route
              path="/documents"
              element={
                <ProtectedShell>
                  <DocumentVault />
                </ProtectedShell>
              }
            />
            <Route
              path="/community"
              element={
                <ProtectedShell>
                  <FarmerCommunity />
                </ProtectedShell>
              }
            />
            <Route
              path="/schemes"
              element={
                <ProtectedShell>
                  <GovernmentSchemes />
                </ProtectedShell>
              }
            />
            <Route
              path="/mandi"
              element={
                <ProtectedShell>
                  <MandiPrices />
                </ProtectedShell>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
