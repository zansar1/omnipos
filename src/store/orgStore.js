import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useOrgStore = create(
  persist(
    (set) => ({
      currentOrg: null, // { id, name, type, role }
      setOrg: (org) => set({ currentOrg: org }),
      clearOrg: () => set({ currentOrg: null }),
    }),
    {
      name: 'omni-org-storage', // Keep selected org even if page refreshes
    }
  )
);