
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { User, Product, Customer, Sale, Page, Activity } from '../types';
import { INITIAL_PRODUCTS, INITIAL_CUSTOMERS, INITIAL_SALES, INITIAL_USERS } from '../constants';
import useLocalStorage from '../hooks/useLocalStorage';
import { createSession, updateSession, getSession } from '../services/api';

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  products: Product[];
  setProducts: (products: Product[]) => void;
  customers: Customer[];
  setCustomers: (customers: Customer[]) => void;
  sales: Sale[];
  setSales: (sales: Sale[]) => void;
  users: User[];
  setUsers: (users: User[]) => void;
  activities: Activity[];
  setActivities: (activities: Activity[]) => void;
  logActivity: (module: string, action: string, description: string) => void;
  activePage: Page;
  setActivePage: (page: Page) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  // Cloud Sync / Software Link
  sharedLinkId: string | null;
  createSoftwareLink: () => Promise<void>;
  syncStatus: 'idle' | 'syncing' | 'saved' | 'error';
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useLocalStorage<User | null>('auth_user', INITIAL_USERS[0]);
  const [products, setProducts] = useLocalStorage<Product[]>('products', INITIAL_PRODUCTS);
  const [customers, setCustomers] = useLocalStorage<Customer[]>('customers', INITIAL_CUSTOMERS);
  const [sales, setSales] = useLocalStorage<Sale[]>('sales', INITIAL_SALES);
  const [users, setUsers] = useLocalStorage<User[]>('users', INITIAL_USERS);
  const [activities, setActivities] = useLocalStorage<Activity[]>('activities', []);
  const [activePage, setActivePage] = useState<Page>('Dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Cloud Sync State
  const [sharedLinkId, setSharedLinkId] = useLocalStorage<string | null>('shared_link_id', null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'saved' | 'error'>('idle');

  const logActivity = (module: string, action: string, description: string) => {
    const newActivity: Activity = {
      id: Date.now(),
      date: new Date().toISOString(),
      username: user?.username || 'System',
      module,
      action,
      description
    };
    setActivities((prev) => [newActivity, ...prev]);
  };

  // Helper to remove heavy data (like images) before sync to prevent "Failed to fetch" (payload too large)
  const prepareDataForSync = () => {
      const sanitizedProducts = products.map(p => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { image, ...rest } = p;
          return rest;
      });
      return { users, products: sanitizedProducts, customers, sales, activities };
  };

  // Initial Load from Cloud if 'ref' param exists
  useEffect(() => {
    const initFromCloud = async () => {
        const params = new URLSearchParams(window.location.search);
        const refId = params.get('ref');
        if (refId) {
            setSyncStatus('syncing');
            try {
                const data = await getSession(refId);
                if (data) {
                    // Update local state with cloud data
                    if (data.users) setUsers(data.users);
                    // Merge products to keep local images if IDs match, or just accept text data
                    if (data.products) setProducts(data.products);
                    if (data.customers) setCustomers(data.customers);
                    if (data.sales) setSales(data.sales);
                    if (data.activities) setActivities(data.activities);
                    
                    setSharedLinkId(refId);
                    setSyncStatus('saved');
                }
            } catch (err) {
                console.error("Failed to load from cloud", err);
                setSyncStatus('error');
            }
        }
    };
    initFromCloud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  // Auto-Sync Effect
  useEffect(() => {
      if (!sharedLinkId) return;
      
      const syncData = async () => {
          setSyncStatus('syncing');
          try {
              const data = prepareDataForSync();
              await updateSession(sharedLinkId, data);
              setSyncStatus('saved');
              setTimeout(() => setSyncStatus('idle'), 2000);
          } catch (err) {
              console.error("Sync failed", err);
              setSyncStatus('error');
          }
      };

      const debounceTimer = setTimeout(syncData, 5000); // Debounce sync every 5 seconds
      return () => clearTimeout(debounceTimer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, products, customers, sales, activities, sharedLinkId]);

  const createSoftwareLink = async () => {
      setSyncStatus('syncing');
      try {
          const data = prepareDataForSync();
          const id = await createSession(data);
          setSharedLinkId(id);
          setSyncStatus('saved');
      } catch (err) {
          console.error("Failed to create link", err);
          setSyncStatus('error');
          throw err;
      }
  };

  return (
    <AppContext.Provider value={{
      user, setUser,
      products, setProducts,
      customers, setCustomers,
      sales, setSales,
      users, setUsers,
      activities, setActivities, logActivity,
      activePage, setActivePage,
      isSidebarOpen, setIsSidebarOpen,
      sharedLinkId, createSoftwareLink, syncStatus
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
