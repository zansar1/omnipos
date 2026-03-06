import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { usePosStore } from '../store/posStore';
import { useOrgStore } from '../store/orgStore';
import { useNavigate } from 'react-router-dom';
import PinPad from '../components/PinPad';
import { ShoppingCart, Trash, Search, Settings, LogOut, Grid } from 'lucide-react';

export default function POS() {
  const navigate = useNavigate();
  const { currentOrg } = useOrgStore();
  
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [search, setSearch] = useState('');
  const [showPinPad, setShowPinPad] = useState(false);
  const [userPin, setUserPin] = useState(null);

  const { cart, addToCart, removeFromCart } = usePosStore();

  useEffect(() => {
    if (!currentOrg) { navigate('/portal'); return; }
    fetchData();
  }, [currentOrg]);

  async function fetchData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return navigate('/login');
    
    const { data: profile } = await supabase.from('profiles').select('pin_code').eq('id', user.id).single();
    if (profile) setUserPin(profile.pin_code);

    const orgId = currentOrg.id;
    const { data: cats } = await supabase.from('categories').select('*').eq('organization_id', orgId).order('id');
    const { data: prods } = await supabase.from('products').select('*').eq('organization_id', orgId);
    
    if (cats) setCategories(cats);
    if (prods) setProducts(prods);
  }

  const filteredProducts = products.filter(p => {
    const matchesCat = activeCat === 'all' ? true : p.category_id === activeCat;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div className="h-screen flex bg-slate-100 dark:bg-slate-950 overflow-hidden font-sans text-slate-900 dark:text-white transition-colors duration-200">
      
      {showPinPad && (
        <PinPad correctPin={userPin} onSuccess={() => navigate('/admin')} onClose={() => setShowPinPad(false)} />
      )}

      {/* LEFT SIDE: MENU */}
      <div className="flex-1 flex flex-col h-full min-w-0 relative">
        <div className="bg-white dark:bg-slate-900 px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="font-bold text-xl tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">POS</span>
              {currentOrg.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Logged in as Staff</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
              <input type="text" placeholder="Search menu..." className="pl-10 pr-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-full text-sm font-medium w-64 outline-none focus:ring-2 focus:ring-blue-500 transition-all" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button onClick={() => setShowPinPad(true)} className="p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"><Settings size={20} /></button>
            <button onClick={() => { supabase.auth.signOut(); navigate('/login'); }} className="p-2.5 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"><LogOut size={20} /></button>
          </div>
        </div>

        <div className="px-6 pt-6 pb-2">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button onClick={() => setActiveCat('all')} className={`px-5 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 ${activeCat === 'all' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Grid size={16}/> All Items</button>
            {categories.map(cat => (
              <button key={cat.id} onClick={() => setActiveCat(cat.id)} className={`px-5 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap ${activeCat === cat.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>{cat.name}</button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 pt-0">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredProducts.map(product => (
              <button key={product.id} onClick={() => addToCart(product)} className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-transparent hover:border-blue-500 dark:hover:border-blue-500 shadow-sm hover:shadow-md transition-all text-left flex flex-col h-40 justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity"><div className="bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-lg">+</div></div>
                <div><span className="font-bold text-lg leading-tight line-clamp-2">{product.name}</span><span className="text-xs text-slate-400 mt-1 block">{categories.find(c => c.id === product.category_id)?.name}</span></div>
                <span className="self-start bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg text-sm font-mono font-bold group-hover:bg-blue-50 group-hover:text-blue-600 dark:group-hover:bg-blue-900/30 dark:group-hover:text-blue-300 transition-colors">${Number(product.price).toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="w-[420px] bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col z-20">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900">
          <h2 className="text-xl font-bold flex items-center gap-2"><ShoppingCart className="text-blue-600" fill="currentColor" /> Current Order</h2>
          <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold px-2 py-1 rounded-md">{cart.reduce((a, b) => a + b.quantity, 0)} Items</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.map(item => (
            <div key={item.id} className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 hover:border-blue-200 dark:hover:border-blue-800 transition-colors">
              <div><div className="font-bold text-sm">{item.name}</div><div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${Number(item.price).toFixed(2)} x {item.quantity}</div></div>
              <div className="flex items-center gap-4"><span className="font-bold font-mono">${(item.price * item.quantity).toFixed(2)}</span><button onClick={() => removeFromCart(item.id)} className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"><Trash size={16} /></button></div>
            </div>
          ))}
        </div>
        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
          <div className="flex justify-between text-sm text-slate-500 mb-2"><span>Subtotal</span><span>${total.toFixed(2)}</span></div>
          <div className="flex justify-between text-3xl font-bold mb-6 tracking-tight"><span>Total</span><span>${total.toFixed(2)}</span></div>
          <button disabled={cart.length === 0} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all">Checkout</button>
        </div>
      </div>
    </div>
  );
}