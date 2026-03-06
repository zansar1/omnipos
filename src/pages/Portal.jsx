import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useOrgStore } from '../store/orgStore';
import { Store, Plus, ArrowRight, LogOut, Utensils, Armchair, X } from 'lucide-react';

export default function Portal() {
  const navigate = useNavigate();
  const { setOrg } = useOrgStore();
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgType, setNewOrgType] = useState('restaurant');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchOrgs();
  }, []);

  async function fetchOrgs() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return navigate('/login');

    const { data: members } = await supabase
      .from('organization_members')
      .select('role, organizations(id, name, type, resource_label)')
      .eq('user_id', user.id);

    if (members) {
      setOrgs(members.map(m => ({ ...m.organizations, role: m.role })));
    }
    setLoading(false);
  }

  const handleSelectOrg = (org) => {
    setOrg(org);
    navigate('/');
  };

  const handleCreateOrg = async () => {
    if (!newOrgName) return;
    setCreating(true);
    
    // Call the SQL Function we just fixed
    const { data, error } = await supabase.rpc('create_new_organization', {
      org_name: newOrgName,
      org_type: newOrgType,
      org_label: newOrgType === 'restaurant' ? 'Table' : 'Chair'
    });

    if (error) {
      alert("Error: " + error.message);
      setCreating(false);
    } else {
      // Add to list and enter immediately
      const newOrg = { ...data, role: 'admin' };
      setOrgs([...orgs, newOrg]);
      handleSelectOrg(newOrg);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  if (loading) return <div className="h-screen bg-slate-900 text-white flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-5xl">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Store className="text-blue-500" /> My Businesses
            </h1>
            <p className="text-slate-400 mt-2">Select an establishment to manage</p>
          </div>
          <button onClick={handleLogout} className="text-slate-500 hover:text-white flex items-center gap-2"><LogOut size={16}/> Sign Out</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {showCreate ? (
            <div className="bg-blue-600 p-6 rounded-2xl shadow-xl relative animate-fade-in">
              <button onClick={() => setShowCreate(false)} className="absolute top-4 right-4 text-blue-200 hover:text-white"><X size={20}/></button>
              <h3 className="font-bold text-white text-lg mb-4">New Establishment</h3>
              <input className="w-full p-3 rounded-lg mb-3 bg-blue-700 text-white placeholder-blue-300 outline-none" placeholder="Business Name" value={newOrgName} onChange={e => setNewOrgName(e.target.value)} autoFocus />
              <div className="flex gap-2 mb-4">
                 <button onClick={() => setNewOrgType('restaurant')} className={`flex-1 py-2 rounded text-sm font-bold border ${newOrgType === 'restaurant' ? 'bg-white text-blue-600 border-white' : 'bg-blue-800 text-blue-300 border-blue-700'}`}>Restaurant</button>
                 <button onClick={() => setNewOrgType('service')} className={`flex-1 py-2 rounded text-sm font-bold border ${newOrgType === 'service' ? 'bg-white text-blue-600 border-white' : 'bg-blue-800 text-blue-300 border-blue-700'}`}>Service</button>
              </div>
              <button onClick={handleCreateOrg} disabled={creating || !newOrgName} className="w-full bg-white text-blue-600 py-3 rounded-lg font-bold hover:bg-blue-50 disabled:opacity-50">{creating ? 'Creating...' : 'Launch'}</button>
            </div>
          ) : (
            <button onClick={() => setShowCreate(true)} className="group h-48 border-2 border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center text-slate-500 hover:text-blue-400 hover:border-blue-500 hover:bg-slate-800/50 transition-all">
              <Plus size={32} className="mb-2" /> <span className="font-bold">Create New</span>
            </button>
          )}

          {orgs.map(org => (
            <button key={org.id} onClick={() => handleSelectOrg(org)} className="bg-slate-800 hover:bg-slate-700 p-6 rounded-2xl border border-slate-700 hover:border-blue-500 text-left transition-all h-48 flex flex-col justify-between group">
              <div className="mb-4">
                {org.type === 'restaurant' ? <Utensils className="text-orange-400" size={32} /> : <Armchair className="text-purple-400" size={32} />}
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-1 truncate">{org.name || "Untitled"}</h3>
                <p className="text-sm text-slate-400 capitalize">{org.type} • {org.role}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}