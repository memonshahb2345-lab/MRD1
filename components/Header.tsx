
import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Bars3Icon, LinkIcon, ArrowPathIcon, ClipboardDocumentCheckIcon, ClipboardIcon, XMarkIcon, CheckCircleIcon, ExclamationTriangleIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import { UserRole } from '../types';

const Header: React.FC = () => {
  const { user, activePage, setActivePage, setIsSidebarOpen, createSoftwareLink, sharedLinkId, syncStatus } = useAppContext();
  const [showLinkPopup, setShowLinkPopup] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleLinkAction = async () => {
      if (sharedLinkId) {
          setShowLinkPopup(!showLinkPopup);
      } else {
          try {
            await createSoftwareLink();
            setShowLinkPopup(true);
          } catch (e) {
              alert("Could not create link. Please check your internet connection.");
          }
      }
  };

  const copyToClipboard = () => {
      const url = `${window.location.origin}${window.location.pathname}?ref=${sharedLinkId}`;
      navigator.clipboard.writeText(url);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <header className="flex items-center justify-between h-16 md:h-20 px-4 md:px-6 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shrink-0 transition-colors duration-300 relative">
      
      <div className="flex items-center gap-3">
        <button 
            onClick={() => setIsSidebarOpen(true)}
            className="md:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 focus:outline-none"
        >
            <Bars3Icon className="h-6 w-6" />
        </button>
        <div className="flex flex-col">
            <h1 className="text-xl md:text-2xl font-semibold text-gray-800 dark:text-white truncate flex items-center gap-2">
                {activePage}
            </h1>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        {/* Software Link Button */}
        <div className="relative">
            <button 
                onClick={handleLinkAction}
                className={`hidden md:flex items-center px-3 py-1.5 text-sm font-medium rounded-md transition-colors border
                ${sharedLinkId 
                    ? 'text-green-700 bg-green-50 border-green-200 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800' 
                    : 'text-primary-600 bg-primary-50 border-primary-200 hover:bg-primary-100 dark:bg-gray-700 dark:text-primary-400 dark:border-gray-600'
                }`}
                disabled={syncStatus === 'syncing'}
            >
                {syncStatus === 'syncing' ? (
                    <ArrowPathIcon className="h-5 w-5 animate-spin mr-2" />
                ) : syncStatus === 'error' ? (
                     <ExclamationTriangleIcon className="h-5 w-5 mr-2 text-red-500" />
                ) : (
                    <LinkIcon className="h-5 w-5 mr-2" />
                )}
                
                {sharedLinkId 
                    ? (syncStatus === 'saved' ? 'Saved' : syncStatus === 'error' ? 'Sync Error' : 'Software Link Active') 
                    : 'Create Software Link'
                }
            </button>

            {/* Link Popup */}
            {showLinkPopup && sharedLinkId && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50 p-4 animate-fade-in-down">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-sm font-bold text-gray-800 dark:text-white">Your Software Link</h3>
                        <button onClick={() => setShowLinkPopup(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                            <XMarkIcon className="h-4 w-4" />
                        </button>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                        Share this link to access your inventory and sales data from other devices. Data syncs automatically.
                    </p>
                    <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-900 p-2 rounded border border-gray-200 dark:border-gray-700">
                        <input 
                            readOnly 
                            value={`${window.location.origin}${window.location.pathname}?ref=${sharedLinkId}`} 
                            className="text-xs bg-transparent w-full outline-none text-gray-600 dark:text-gray-300 font-mono"
                        />
                        <button onClick={copyToClipboard} className="text-primary-600 hover:text-primary-800 dark:text-primary-400">
                             {copySuccess ? <ClipboardDocumentCheckIcon className="h-5 w-5 text-green-500" /> : <ClipboardIcon className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
            )}
        </div>

        {/* User Profile */}
        <div className="flex items-center space-x-2 border-l border-gray-200 dark:border-gray-700 pl-4">
            {user?.role === UserRole.ADMIN && (
                <button 
                    onClick={() => setActivePage('Users')}
                    className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 hover:text-primary-600 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-primary-400 mr-1"
                    title="Add / Manage Users"
                >
                    <UserPlusIcon className="h-5 w-5" />
                </button>
            )}
            <div className="text-right hidden md:block">
                <p className="text-sm font-medium text-gray-800 dark:text-white">{user?.username}</p>
            </div>
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-bold text-base md:text-lg shadow-sm border-2 border-white dark:border-gray-700">
            {user?.username.charAt(0).toUpperCase()}
            </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
