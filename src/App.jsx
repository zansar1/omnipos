import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { useOrgStore } from './store/orgStore'; // IMPORT THIS
import POS from './pages/POS';
import Admin from './pages/Admin';
import Login from './pages/Login';
import Portal from './pages/Portal'; // IMPORT THIS

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const { currentOrg } = useOrgStore(); // GET SELECTED ORG

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div className="h-screen bg-slate-900 text-white flex items-center justify-center">Loading...</div>;

  return (
    <BrowserRouter>
      {/* Show Nav ONLY if we are logged in AND inside an org */}
      {session && currentOrg && (
        <nav className="bg-slate-900 text-white p-2 flex gap-4 text-xs fixed top-0 left-0 w-full z-50 shadow-md items-center">
          <span className="font-bold text-blue-400 px-2">{currentOrg.name}</span>
          <Link to="/" className="hover:text-white text-slate-400">POS</Link>
          <Link to="/admin" className="hover:text-white text-slate-400">Admin</Link>
          <Link to="/portal" className="ml-auto text-slate-400 hover:text-white mr-4">Switch Business</Link>
        </nav>
      )}

      <div className={session && currentOrg ? "pt-10 h-screen" : "h-screen"}>
        <Routes>
          <Route path="/login" element={!session ? <Login /> : <Navigate to="/portal" />} />
          
          {/* THE PORTAL (Gateway) */}
          <Route path="/portal" element={session ? <Portal /> : <Navigate to="/login" />} />

          {/* APP ROUTES (Require Org Selection) */}
          <Route path="/" element={
            session ? (currentOrg ? <POS /> : <Navigate to="/portal" />) : <Navigate to="/login" />
          } />
          
          <Route path="/admin" element={
            session ? (currentOrg ? <Admin /> : <Navigate to="/portal" />) : <Navigate to="/login" />
          } />
        </Routes>
      </div>
    </BrowserRouter>
  );
}