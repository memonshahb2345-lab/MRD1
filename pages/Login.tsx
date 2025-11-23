
import React, { useState, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { ArrowUpTrayIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import { UserRole } from '../types';

const Login: React.FC = () => {
  const { users, setUser, setProducts, setCustomers, setSales, setUsers, setActivities } = useAppContext();
  const [isLoginView, setIsLoginView] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const foundUser = users.find(u => u.username === username && u.password === password);
    if (foundUser) {
      setUser(foundUser);
      setError('');
    } else {
      setError('Invalid username or password');
    }
  };

  const handleSignup = (e: React.FormEvent) => {
      e.preventDefault();
      if (!username || !password) {
          setError('Please fill in all fields');
          return;
      }
      
      if (users.find(u => u.username === username)) {
          setError('Username already exists');
          return;
      }

      const newUser = {
          id: Date.now(),
          username,
          password,
          role: isAdmin ? UserRole.ADMIN : UserRole.USER
      };

      setUsers([...users, newUser]);
      setUser(newUser);
      setError('');
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const text = event.target?.result as string;
              const data = JSON.parse(text);
              
              // Basic validation to ensure file is a valid backup
              if (data.users && Array.isArray(data.users) && 
                  data.products && Array.isArray(data.products) &&
                  data.customers && Array.isArray(data.customers) &&
                  data.sales && Array.isArray(data.sales)) {
                  
                  setUsers(data.users);
                  setProducts(data.products);
                  setCustomers(data.customers);
                  setSales(data.sales);
                  
                  if (data.activities && Array.isArray(data.activities)) {
                    setActivities(data.activities);
                  }
                  
                  setSuccessMsg('System restored successfully. Please log in with your restored credentials.');
                  setError('');
                  setIsLoginView(true);
              } else {
                  setError('Invalid backup file: Missing required data fields.');
                  setSuccessMsg('');
              }
          } catch (err) {
              console.error(err);
              setError('Failed to parse backup file. Please ensure it is a valid JSON file.');
              setSuccessMsg('');
          }
      };
      reader.readAsText(file);
      
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md dark:bg-gray-800">
        <div className="text-center">
            <h1 className="text-3xl font-bold text-primary-600 dark:text-primary-400">MRD</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">Inventory & Sales Management</p>
        </div>
        
        <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
                className={`flex-1 py-2 text-sm font-medium focus:outline-none ${isLoginView ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400'}`}
                onClick={() => { setIsLoginView(true); setError(''); setSuccessMsg(''); }}
            >
                Sign In
            </button>
            <button
                className={`flex-1 py-2 text-sm font-medium focus:outline-none ${!isLoginView ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 dark:text-gray-400'}`}
                onClick={() => { setIsLoginView(false); setError(''); setSuccessMsg(''); }}
            >
                Create Account
            </button>
        </div>

        <form className="space-y-6" onSubmit={isLoginView ? handleLogin : handleSignup}>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 mt-1 text-gray-900 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-primary-500 dark:focus:border-primary-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 mt-1 text-gray-900 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-primary-500 dark:focus:border-primary-500"
              required
            />
          </div>
          
          {!isLoginView && (
              <div className="flex items-center">
                  <input
                    id="admin-checkbox"
                    type="checkbox"
                    checked={isAdmin}
                    onChange={(e) => setIsAdmin(e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor="admin-checkbox" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                      Admin Access (Full Control)
                  </label>
              </div>
          )}

          {error && <div className="text-sm text-red-600 bg-red-50 p-2 rounded border border-red-100 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300">{error}</div>}
          {successMsg && <div className="text-sm text-green-600 bg-green-50 p-2 rounded border border-green-100 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300">{successMsg}</div>}
          
          <button type="submit" className="w-full px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
            {isLoginView ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
            <p className="text-xs text-center text-gray-500 dark:text-gray-400 mb-3">Lost your data? Restore from backup file.</p>
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors"
            >
                <ArrowUpTrayIcon className="h-4 w-4 mr-2" />
                Restore Backup File
            </button>
            <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleRestore}
                accept=".json"
                className="hidden"
            />
        </div>
      </div>
    </div>
  );
};

export default Login;
