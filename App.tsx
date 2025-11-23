
import React from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Customers from './pages/Customers';
import Reports from './pages/Reports';
// FIX: Import Users and Settings pages to make them available for routing.
import Users from './pages/Users';
import Settings from './pages/Settings';
import Sales from './pages/Sales';
import ActivityLog from './pages/ActivityLog';

const App: React.FC = () => {
  return (
    <AppProvider>
      <Main />
    </AppProvider>
  );
};

const Main: React.FC = () => {
  const { user, activePage } = useAppContext();

  if (!user) {
    return <Login />;
  }
  
  const renderPage = () => {
    switch(activePage) {
      case 'Dashboard': return <Dashboard />;
      case 'Inventory': return <Inventory />;
      case 'Customers': return <Customers />;
      case 'Sales': return <Sales />;
      case 'Reports': return <Reports />;
      // FIX: Add cases for Users and Settings pages to make them accessible.
      case 'Users': return <Users />;
      case 'Settings': return <Settings />;
      case 'ActivityLog': return <ActivityLog />;
      default: return <Dashboard />;
    }
  }

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-4 sm:p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
};

export default App;