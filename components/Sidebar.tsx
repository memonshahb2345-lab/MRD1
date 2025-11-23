
import React from 'react';
import { useAppContext } from '../context/AppContext';
import { Page, UserRole } from '../types';
import { HomeIcon, ArchiveBoxIcon, ChartBarIcon, UserGroupIcon, UsersIcon, Cog6ToothIcon, ShoppingCartIcon, XMarkIcon, ClipboardDocumentListIcon } from '@heroicons/react/24/outline';


const Sidebar: React.FC = () => {
  const { activePage, setActivePage, setUser, user, isSidebarOpen, setIsSidebarOpen } = useAppContext();

  const handleNavigation = (pageName: Page) => {
      setActivePage(pageName);
      setIsSidebarOpen(false); // Close sidebar on mobile after navigation
  };

  const handleLogout = () => {
    setUser(null);
  };
  
  const navItems: { name: Page; label: string; icon: React.ElementType }[] = [
    { name: 'Dashboard', label: 'Dashboard', icon: HomeIcon },
    { name: 'Sales', label: 'POS / Shop', icon: ShoppingCartIcon },
    { name: 'Inventory', label: 'Inventory', icon: ArchiveBoxIcon },
    { name: 'Customers', label: 'Customers', icon: UserGroupIcon },
    { name: 'Reports', label: 'Reports', icon: ChartBarIcon },
  ];

  if (user?.role === UserRole.ADMIN) {
    navItems.push({ name: 'Users', label: 'Users', icon: UsersIcon });
    navItems.push({ name: 'ActivityLog', label: 'Activity Log', icon: ClipboardDocumentListIcon });
    navItems.push({ name: 'Settings', label: 'Settings', icon: Cog6ToothIcon });
  }

  return (
    <>
        {/* Mobile Overlay */}
        {isSidebarOpen && (
            <div 
                className="fixed inset-0 z-20 bg-black bg-opacity-50 md:hidden"
                onClick={() => setIsSidebarOpen(false)}
            ></div>
        )}

        {/* Sidebar Container */}
        <div className={`
            fixed inset-y-0 left-0 z-30 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 
            transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0
            ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
            <div className="flex items-center justify-between h-16 md:h-20 border-b border-gray-200 dark:border-gray-700 px-4">
                <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400">MRD</h1>
                <button 
                    onClick={() => setIsSidebarOpen(false)}
                    className="md:hidden p-1 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                    <XMarkIcon className="h-6 w-6" />
                </button>
            </div>
            
            <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto h-[calc(100%-5rem)]">
                {navItems.map((item) => (
                <button
                    key={item.name}
                    onClick={() => handleNavigation(item.name)}
                    className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 w-full text-left ${
                    activePage === item.name
                        ? 'bg-primary-500 text-white'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                >
                    <item.icon className="h-5 w-5 mr-3" />
                    {item.label}
                </button>
                ))}
                
                <div className="pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
                     <button
                        onClick={handleLogout}
                        className="flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 w-full text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                         <span className="mr-3 font-bold">→</span>
                         Sign Out
                    </button>
                </div>
            </nav>
        </div>
    </>
  );
};

export default Sidebar;
