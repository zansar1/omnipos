import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useThemeStore } from '../store/themeStore';
import { useOrgStore } from '../store/orgStore';
import { generateMenuData, saveGeneratedMenu, clearOrgMenu } from '../lib/ai'; 
import { 
  ArrowLeft, Store, Utensils, Tag, Plus, Trash2, 
  Settings, Users, Moon, Sun, Lock, X, LayoutGrid, User, AlertTriangle, Sparkles, Loader2, Eraser
} from 'lucide-react';

export default function Admin() {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useThemeStore();
  const { currentOrg, setOrg } = useOrgStore(); // <-- Grab setOrg to clear it later
  
  const [activeTab, setActiveTab] = useState('menu');
  const [loading, setLoading] = useState(true);
  
  // Magic Menu State
  const [isMagicOpen, setIsMagicOpen] = useState(false);
  const [magicPrompt, setMagicPrompt] = useState('');
  const [apiKey, setApiKey] = useState(''); 
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');

  // Standard State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerType, setDrawerType] = useState('product'); 
  const [errorModal, setErrorModal] = useState({ open: false, title: '', message: '' });

  // Data
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [invites, setInvites] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [userPin, setUserPin] = useState('0000');
  const [userId, setUserId] = useState(null);

  // Inputs
  const [newItemName, setNewItemName] = useState('');
  const [newProd, setNewProd] = useState({ name: '', price: '', category_id: '' });
  const [newPin, setNewPin] = useState('');

  useEffect(() => {
    if (!currentOrg) { navigate('/portal'); return; }
    const savedKey = localStorage.getItem('openai_key');
    if (savedKey) setApiKey(savedKey);
    fetchInitialData();
  }, [currentOrg]);

  async function fetchInitialData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return navigate('/login');
    setUserId(user.id);

    const { data: profile } = await supabase.from('profiles').select('pin_code').eq('id', user.id).single();
    if (profile) setUserPin(profile.pin_code || '0000');

    const orgId = currentOrg.id;
    
    const { data: res } = await supabase.from('resources').select('*').eq('organization_id', orgId).order('id');
    const { data: cats } = await supabase.from('categories').select('*').eq('organization_id', orgId).order('id');
    const { data: prods } = await supabase.from('products').select('*').eq('organization_id', orgId).order('id');
    const { data: inv } = await supabase.from('invitations').select('*').eq('organization_id', orgId).order('created_at', { ascending: false });
    const { data: members } = await supabase.from('organization_members').select('role, profiles(full_name, email)').eq('organization_id', orgId);

    if (res) setResources(res);
    if (cats) setCategories(cats);
    if (prods) setProducts(prods);
    if (inv) setInvites(inv);
    if (members) setTeamMembers(members);
    
    setLoading(false);
  }

  // --- ACTIONS ---

  async function handleDelete(table, id, setter) {
    if (!confirm('Are you sure? This will delete the item immediately.')) return;
    
    const { error } = await supabase.from(table).delete().eq('id', id);
    
    if (error) {
      console.error("Delete Error:", error);
      showError("Cannot Delete Item", `Database Error: ${error.message}`);
    } else {
      setter(prev => prev.filter(i => i.id != id));
      if (table === 'categories') {
         const { data: prods } = await supabase.from('products').select('*').eq('organization_id', currentOrg.id);
         setProducts(prods || []);
      }
    }
  }

  // --- 🚨 NEW: DELETE ENTIRE BUSINESS 🚨 ---
  async function handleDeleteBusiness() {
    const confirmation = prompt(`⚠️ DANGER ZONE ⚠️\n\nThis will permanently delete "${currentOrg.name}" and ALL its menus, products, and staff links. This cannot be undone.\n\nType DELETE to confirm:`);
    
    if (confirmation !== 'DELETE') return;

    // 1. Delete from database
    const { error } = await supabase.from('organizations').delete().eq('id', currentOrg.id);

    if (error) {
      showError("Deletion Failed", error.message);
    } else {
      // 2. Clear memory and kick back to portal
      setOrg(null);
      navigate('/portal');
    }
  }

  async function handleClearMenu() {
    if (!confirm("⚠️ ARE YOU SURE? \n\nThis will delete ALL categories and products in this store. This cannot be undone.")) return;
    
    try {
      await clearOrgMenu(currentOrg.id);
      setCategories([]);
      setProducts([]);
      alert("Menu cleared successfully.");
    } catch (error) {
      showError("Clear Failed", error.message);
    }
  }

  async function handleMagicGenerate() {
    if (!magicPrompt) return alert("Please describe your restaurant first.");
    if (!apiKey) return alert("An OpenAI API Key is required.");
    localStorage.setItem('openai_key', apiKey);

    setIsGenerating(true);
    setGenerationStatus("Consulting with AI Chef...");

    try {
      const menuData = await generateMenuData(magicPrompt, apiKey);
      setGenerationStatus("Cooking up database entries...");
      const result = await saveGeneratedMenu(menuData, currentOrg.id);
      setGenerationStatus(`Success! Added ${result.categories} categories and ${result.products} items.`);
      
      await fetchInitialData();
      
      setTimeout(() => {
        setIsGenerating(false);
        setIsMagicOpen(false);
        setMagicPrompt('');
      }, 1500);

    } catch (error) {
      console.error(error);
      setIsGenerating(false);
      showError("AI Failed", error.message);
    }
  }

  // Standard Add Functions
  async function handleAddResource() {
    if (!newItemName) return;
    const { data, error } = await supabase.from('resources').insert([{ name: newItemName, organization_id: currentOrg.id }]).select();
    if (error) return showError("Add Failed", error.message);
    setResources([...resources, ...data]);
    closeDrawer();
  }

  async function handleAddCategory() {
    if (!newItemName) return;
    const { data, error } = await supabase.from('categories').insert([{ name: newItemName, organization_id: currentOrg.id }]).select();
    if (error) return showError("Add Failed", error.message);
    setCategories([...categories, ...data]);
    closeDrawer();
  }

  async function handleAddProduct() {
    if (!newProd.name || !newProd.price) return;
    const { data, error } = await supabase.from('products').insert([{ ...newProd, organization_id: currentOrg.id }]).select();
    if (error) return showError("Add Failed", error.message);
    setProducts([...products, ...data]);
    closeDrawer();
  }

  // Helpers
  const showError = (title, message) => setErrorModal({ open: true, title, message });
  const closeError = () => setErrorModal({ open: false, title: '', message: '' });
  const openDrawer = (type) => { setDrawerType(type); setIsDrawerOpen(true); };
  const closeDrawer = () => { setIsDrawerOpen(false); setNewItemName(''); setNewProd({ name: '', price: '', category_id: '' }); };

  async function updatePin() {
    if (newPin.length !== 4) return showError("Invalid PIN", "PIN must be exactly 4 digits.");
    const { error } = await supabase.from('profiles').update({ pin_code: newPin }).eq('id', userId);
    if (error) showError("Update Failed", error.message);
    else { setUserPin(newPin); setNewPin(''); alert("PIN Updated Successfully!"); }
  }

  async function createInvite() {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase(); 
    const { data, error } = await supabase.from('invitations').insert([{ organization_id: currentOrg.id, code, role: 'admin' }]).select();
    if (error) return showError("Invite Failed", error.message);
    setInvites([data[0], ...invites]);
  }

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-500">Loading Admin...</div>;

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white overflow-hidden font-sans transition-colors duration-200">
      
      {/* Error Modal */}
      {errorModal.open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-2xl max-w-sm w-full border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3 text-red-600 mb-4">
              <AlertTriangle size={32} />
              <h3 className="text-xl font-bold">Action Failed</h3>
            </div>
            <p className="font-bold text-slate-800 dark:text-white mb-2">{errorModal.title}</p>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 whitespace-pre-wrap">{errorModal.message}</p>
            <button onClick={closeError} className="w-full bg-slate-900 dark:bg-slate-700 text-white py-3 rounded-xl font-bold">Okay, I understand</button>
          </div>
        </div>
      )}

      {/* Magic Menu Modal */}
      {isMagicOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-2xl max-w-lg w-full border border-slate-200 dark:border-slate-700 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
            <button onClick={() => setIsMagicOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"><X size={24}/></button>
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-3 rounded-xl text-white shadow-lg"><Sparkles size={28} /></div>
              <div><h3 className="text-2xl font-bold">Magic Menu</h3><p className="text-slate-500 text-sm">Powered by OpenAI</p></div>
            </div>
            {!isGenerating ? (
              <div className="space-y-4">
                <button onClick={handleClearMenu} className="w-full bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-300 dark:hover:bg-red-900/30 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 mb-4 border border-red-200 dark:border-red-800"><Eraser size={16} /> Clear Existing Menu</button>
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Describe your business</label>
                  <textarea className="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 min-h-[100px]" placeholder="e.g. A trendy vegan donut shop..." value={magicPrompt} onChange={e => setMagicPrompt(e.target.value)} />
                </div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-2">OpenAI API Key</label><input type="password" className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono" placeholder="sk-..." value={apiKey} onChange={e => setApiKey(e.target.value)} /><p className="text-[10px] text-slate-400 mt-1">Key is stored locally in your browser.</p></div>
                <button onClick={handleMagicGenerate} className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-xl font-bold text-lg hover:opacity-90 shadow-lg active:scale-95">Generate Menu 🪄</button>
              </div>
            ) : (
              <div className="py-12 text-center space-y-4"><Loader2 className="w-16 h-16 text-purple-600 animate-spin mx-auto" /><h3 className="text-xl font-bold text-slate-800 dark:text-white">Creating Magic...</h3><p className="text-slate-500">{generationStatus}</p></div>
            )}
          </div>
        </div>
      )}

      {/* Sidebar */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col h-full z-10 transition-colors duration-200">
        <div className="p-6">
          <h1 className="text-xl font-bold flex items-center gap-2"><Store className="text-blue-600" /> Admin</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium uppercase tracking-wider truncate">{currentOrg.name}</p>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {[{ id: 'menu', label: 'Menu Items', icon: Utensils }, { id: 'layout', label: 'Floor Plan', icon: LayoutGrid }, { id: 'team', label: 'Team', icon: Users }, { id: 'settings', label: 'Settings', icon: Settings }].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50'}`}><tab.icon size={18} /> {tab.label}</button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-100 dark:border-slate-700">
          <button onClick={() => navigate('/')} className="w-full flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-700 py-3 rounded-lg text-sm font-bold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"><ArrowLeft size={16} /> Open POS</button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-16 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between px-8 transition-colors duration-200">
          <div><h2 className="text-lg font-bold capitalize">{activeTab.replace('-', ' ')}</h2>{activeTab === 'menu' && <p className="text-xs text-slate-500">Editing Menu for: <span className="font-bold text-blue-600">{currentOrg.name}</span></p>}</div>
          <div className="flex items-center gap-2">
            {activeTab === 'menu' && (<><button onClick={() => setIsMagicOpen(true)} className="px-4 py-2 text-sm font-bold text-purple-600 bg-purple-50 hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-300 dark:hover:bg-purple-900/40 rounded-lg border border-purple-200 dark:border-purple-800 flex items-center gap-2"><Sparkles size={16} /> Magic Menu</button><button onClick={() => openDrawer('category')} className="px-4 py-2 text-sm font-bold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-900">+ Category</button><button onClick={() => openDrawer('product')} className="px-4 py-2 text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 rounded-lg shadow-sm">+ Product</button></>)}
            {activeTab === 'layout' && <button onClick={() => openDrawer('resource')} className="px-4 py-2 text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 rounded-lg shadow-sm">+ Add {currentOrg.resource_label}</button>}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          
          {/* MENU TAB */}
          {activeTab === 'menu' && (
            <div className="space-y-8 max-w-6xl mx-auto">
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 transition-colors duration-200">
                <h3 className="font-bold text-sm uppercase text-slate-500 mb-4">Categories</h3>
                <div className="flex flex-wrap gap-3">
                  {categories.map(c => (
                    <div key={c.id} className="group flex items-center gap-2 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600">
                      <span className="font-medium text-sm">{c.name}</span>
                      <button onClick={() => handleDelete('categories', c.id, setCategories)} className="text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  ))}
                  <button onClick={() => openDrawer('category')} className="px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 text-slate-400 hover:text-blue-500 hover:border-blue-500 text-sm font-medium">+ Add</button>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden transition-colors duration-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                    <tr><th className="p-4">Product Name</th><th className="p-4">Category</th><th className="p-4">Price</th><th className="p-4 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {products.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-slate-400">No products yet. Click "Magic Menu" or "Add Product" to start.</td></tr>}
                    {products.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                        <td className="p-4 font-medium">{p.name}</td>
                        <td className="p-4"><span className="bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-xs font-semibold text-slate-600 dark:text-slate-300">{categories.find(c => c.id === p.category_id)?.name || 'Uncategorized'}</span></td>
                        <td className="p-4 font-mono">${p.price}</td>
                        <td className="p-4 text-right"><button onClick={() => handleDelete('products', p.id, setProducts)} className="text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* LAYOUT TAB */}
          {activeTab === 'layout' && (
            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {resources.map(r => (
                  <div key={r.id} className="aspect-square bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center relative group hover:border-blue-500 transition-colors">
                    <span className="text-2xl font-bold">{r.name}</span>
                    <button onClick={() => handleDelete('resources', r.id, setResources)} className="absolute top-2 right-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={16} /></button>
                  </div>
                ))}
                <button onClick={() => openDrawer('resource')} className="aspect-square border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:text-blue-500 hover:border-blue-500 transition-all"><Plus size={32} /></button>
              </div>
            </div>
          )}

          {/* TEAM TAB */}
          {activeTab === 'team' && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors duration-200">
                <div className="p-6 border-b border-slate-200 dark:border-slate-700"><h3 className="font-bold text-lg">Staff Members</h3></div>
                <table className="w-full text-left text-sm">
                   <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                     {teamMembers.map((m, idx) => (
                       <tr key={idx}><td className="p-4 font-bold">{m.profiles?.full_name}</td><td className="p-4 text-slate-500">{m.profiles?.email}</td><td className="p-4"><span className="bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-xs uppercase font-bold">{m.role}</span></td></tr>
                     ))}
                   </tbody>
                </table>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-800 flex justify-between items-center transition-colors duration-200">
                <div><h3 className="font-bold text-blue-900 dark:text-blue-200">Invite Code</h3><p className="text-sm text-blue-700 dark:text-blue-300">Generate a code for new staff.</p></div>
                <button onClick={createInvite} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold shadow hover:bg-blue-700">Generate</button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {invites.map(inv => (
                  <div key={inv.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center transition-colors duration-200">
                    <span className="font-mono font-bold tracking-widest text-lg">{inv.code}</span>
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${inv.is_used ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>{inv.is_used ? 'Used' : 'Active'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="max-w-xl mx-auto space-y-6">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 transition-colors duration-200">
                <div className="flex justify-between mb-6">
                  <div className="flex gap-3 items-center"><div className="bg-slate-100 dark:bg-slate-700 p-2 rounded-lg"><Lock size={20}/></div><span className="font-bold">Security PIN</span></div>
                  <div className="font-mono bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded font-bold">{userPin}</div>
                </div>
                <div className="flex gap-2"><input type="text" maxLength="4" placeholder="New PIN" value={newPin} onChange={e => setNewPin(e.target.value)} className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-4 outline-none" /><button onClick={updatePin} className="bg-slate-900 dark:bg-slate-700 text-white px-6 py-2 rounded-lg font-bold">Update</button></div>
              </div>

              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 flex justify-between items-center transition-colors duration-200">
                <div className="flex gap-3 items-center"><div className="bg-slate-100 dark:bg-slate-700 p-2 rounded-lg">{isDarkMode ? <Moon size={20}/> : <Sun size={20}/>}</div><span className="font-bold">Dark Mode</span></div>
                <button onClick={toggleTheme} className={`w-12 h-7 rounded-full p-1 transition-colors ${isDarkMode ? 'bg-blue-600' : 'bg-slate-300'}`}><div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${isDarkMode ? 'translate-x-5' : ''}`} /></button>
              </div>

              {/* DANGER ZONE: DELETE BUSINESS */}
              <div className="mt-12 border-2 border-red-100 dark:border-red-900/50 bg-red-50/50 dark:bg-red-900/10 p-6 rounded-2xl">
                <h3 className="text-red-600 font-bold mb-2 uppercase text-sm tracking-wider">Danger Zone</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm mb-4">Deleting this business will permanently erase all menus, products, staff, and order history linked to it.</p>
                <button 
                  onClick={handleDeleteBusiness}
                  className="w-full bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 py-3 rounded-xl font-bold transition-colors"
                >
                  Delete "{currentOrg.name}" Forever
                </button>
              </div>

            </div>
          )}
        </div>
      </div>

      {/* Drawer */}
      {isDrawerOpen && (
        <div className="absolute inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={closeDrawer}></div>
          <div className="relative w-96 bg-white dark:bg-slate-800 h-full shadow-2xl p-6 flex flex-col transition-colors duration-200">
            <div className="flex justify-between items-center mb-8"><h3 className="text-xl font-bold capitalize">Add {drawerType}</h3><button onClick={closeDrawer} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full"><X size={20}/></button></div>
            <div className="flex-1 space-y-6">
              {drawerType === 'product' ? (
                <>
                  <div><label className="block text-xs font-bold uppercase text-slate-500 mb-1">Name</label><input className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg outline-none" placeholder="Name" value={newProd.name} onChange={e => setNewProd({...newProd, name: e.target.value})} /></div>
                  <div><label className="block text-xs font-bold uppercase text-slate-500 mb-1">Price</label><input type="number" className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg outline-none" placeholder="0.00" value={newProd.price} onChange={e => setNewProd({...newProd, price: e.target.value})} /></div>
                  <div><label className="block text-xs font-bold uppercase text-slate-500 mb-1">Category</label><select className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg outline-none" value={newProd.category_id} onChange={e => setNewProd({...newProd, category_id: e.target.value})}><option value="">Select...</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                </>
              ) : (
                <div><label className="block text-xs font-bold uppercase text-slate-500 mb-1">Name</label><input className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg outline-none" placeholder="Name" value={newItemName} onChange={e => setNewItemName(e.target.value)} /></div>
              )}
            </div>
            <button onClick={drawerType === 'product' ? handleAddProduct : drawerType === 'category' ? handleAddCategory : handleAddResource} className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold hover:bg-blue-700 shadow-lg">Save</button>
          </div>
        </div>
      )}
    </div>
  );
}