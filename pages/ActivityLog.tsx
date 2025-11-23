
import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { UserRole } from '../types';

const ActivityLog: React.FC = () => {
    const { activities, user } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (user?.role !== UserRole.ADMIN) {
            console.error("Access denied");
        }
    }, [user]);

    if (user?.role !== UserRole.ADMIN) {
        return (
            <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold text-red-500">Access Denied</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">You do not have permission to view this page.</p>
            </div>
        );
    }

    const filteredActivities = activities.filter(activity => 
        activity.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.module.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-[calc(100vh-8rem)] flex flex-col">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 shrink-0">
                <div>
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-white">Activity Log</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Monitor user actions across the system.</p>
                </div>
                <input 
                    type="text"
                    placeholder="Search activity..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white w-full md:w-64"
                />
            </div>

            <div className="overflow-auto flex-1">
                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400 sticky top-0">
                        <tr>
                            <th scope="col" className="px-6 py-3">Date</th>
                            <th scope="col" className="px-6 py-3">User</th>
                            <th scope="col" className="px-6 py-3">Module</th>
                            <th scope="col" className="px-6 py-3">Action</th>
                            <th scope="col" className="px-6 py-3">Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredActivities.map(activity => (
                            <tr key={activity.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    {new Date(activity.date).toLocaleDateString()}
                                    <span className="block text-xs text-gray-400">{new Date(activity.date).toLocaleTimeString()}</span>
                                </td>
                                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                                    {activity.username}
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded text-xs font-medium 
                                        ${activity.module === 'Sales' ? 'bg-green-100 text-green-800' : 
                                          activity.module === 'Inventory' ? 'bg-blue-100 text-blue-800' :
                                          activity.module === 'Customers' ? 'bg-purple-100 text-purple-800' :
                                          'bg-gray-100 text-gray-800'
                                        }`}>
                                        {activity.module}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                     <span className={`px-2 py-1 rounded text-xs font-medium 
                                        ${activity.action === 'Created' ? 'bg-green-50 text-green-700 border border-green-200' : 
                                          activity.action === 'Deleted' ? 'bg-red-50 text-red-700 border border-red-200' :
                                          activity.action === 'Updated' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                                          'bg-gray-50 text-gray-700 border border-gray-200'
                                        }`}>
                                        {activity.action}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-gray-800 dark:text-gray-300">
                                    {activity.description}
                                </td>
                            </tr>
                        ))}
                        {filteredActivities.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                                    No activity records found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ActivityLog;
