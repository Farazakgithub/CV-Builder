import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout      from "./components/Layout";
import LoginPage   from "./pages/LoginPage";
import Dashboard   from "./pages/Dashboard";
import ATSScanner  from "./pages/ATSScanner";
import CVBuilder   from "./pages/CVBuilder";
import MockInterview from "./pages/MockInterview";
import MyCVs        from "./pages/MyCVs";
import Pricing      from "./pages/Pricing";

function Guard({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage />} />
      <Route path="/" element={<Guard><Layout /></Guard>}>
        <Route index            element={<Dashboard />} />
        <Route path="ats"       element={<ATSScanner />} />
        <Route path="cv"        element={<CVBuilder />} />
        <Route path="mycvs"    element={<MyCVs />} />
        <Route path="interview" element={<MockInterview />} />
        <Route path="pricing"   element={<Pricing />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}