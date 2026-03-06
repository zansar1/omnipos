import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import POS from './pages/POS';
import Admin from './pages/Admin';

export default function App() {
  return (
    <BrowserRouter>
      {/* Temporary Navigation Bar for Development */}
      <nav className="bg-slate-800 text-white p-2 flex gap-4 text-xs fixed top-0 left-0 w-full z-50 opacity-50 hover:opacity-100 transition-opacity">
        <span className="font-bold text-slate-400 px-2">OMNI POS DEV:</span>
        <Link to="/" className="hover:text-blue-300">POS Interface</Link>
        <Link to="/admin" className="hover:text-blue-300">Admin Panel</Link>
      </nav>

      <div className="pt-8 h-screen"> {/* Padding for dev nav */}
        <Routes>
          <Route path="/" element={<POS />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}