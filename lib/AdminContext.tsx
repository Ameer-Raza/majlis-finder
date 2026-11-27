import { createContext, useContext, useState, ReactNode } from 'react';

type AdminContextValue = {
  unlocked: boolean;
  unlock: () => void;
  lock: () => void;
};

const AdminContext = createContext<AdminContextValue | undefined>(undefined);

// Session-only flag (resets on app restart) — the real access control is
// still Supabase RLS via profiles.is_admin; this just gates the UI.
export function AdminProvider({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <AdminContext.Provider value={{ unlocked, unlock: () => setUnlocked(true), lock: () => setUnlocked(false) }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
