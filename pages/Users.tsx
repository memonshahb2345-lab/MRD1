
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { User, UserRole } from '../types';
import Modal from '../components/Modal';
import { PencilIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/outline';

const Users: React.FC = () => {
    const { users, setUsers, user: currentUser } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);

    const emptyUser: User = { id: 0, username: '', password: '', role: UserRole.USER };

    useEffect(() => {
        if (currentUser?.role !== UserRole.ADMIN) {
            // Redirect or show error, for now just log it.
            console.error("Access denied");
        }
    }, [currentUser]);
    
    if (currentUser?.role !== UserRole.ADMIN) {
        return <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-red-500">Access Denied</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-2">You do not have permission to view this page.</p>
        </div>;
    }


    const handleOpenModal = (user?: User) => {
        setEditingUser(user ? { ...user } : emptyUser);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
    };

    const handleSaveUser = () => {
        if (!editingUser) return;
        if (editingUser.id === 0) {
            setUsers([...users, { ...editingUser, id: Date.now() }]);
        } else {
            setUsers(users.map(u => u.id === editingUser.id ? editingUser : u));
        }
        handleCloseModal();
    };

    const handleDeleteUser = () => {
        if (!userToDelete || userToDelete.id === currentUser.id) return;
        setUsers(users.filter(u => u.id !== userToDelete.id));
        setUserToDelete(null);
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">User Management</h2>
                <button onClick={() => handleOpenModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700">
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Add User
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                        <tr>
                            <th scope="col" className="px-6 py-3">Username</th>
                            <th scope="col" className="px-6 py-3">Role</th>
                            <th scope="col" className="px-6 py-3 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white">{user.username}</th>
                                <td className="px-6 py-4 capitalize">{user.role}</td>
                                <td className="px-6 py-4 text-center">
                                    <button onClick={() => handleOpenModal(user)} className="text-primary-600 hover:text-primary-800 dark:text-primary-500 dark:hover:text-primary-300 mr-4"><PencilIcon className="h-5 w-5" /></button>
                                    <button onClick={() => setUserToDelete(user)} disabled={user.id === currentUser.id} className="text-red-600 hover:text-red-800 disabled:text-gray-400 dark:text-red-500 dark:hover:text-red-300 disabled:dark:text-gray-600 disabled:cursor-not-allowed"><TrashIcon className="h-5 w-5" /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {isModalOpen && editingUser && (
                <Modal title={editingUser.id === 0 ? 'Add User' : 'Edit User'} onClose={handleCloseModal}>
                    <div className="space-y-4">
                        <input type="text" placeholder="Username" value={editingUser.username} onChange={e => setEditingUser({ ...editingUser, username: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                        <input type="password" placeholder="Password (leave blank to keep)" onChange={e => setEditingUser({ ...editingUser, password: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                        <select value={editingUser.role} onChange={e => setEditingUser({ ...editingUser, role: e.target.value as UserRole })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                            <option value={UserRole.USER}>User</option>
                            <option value={UserRole.ADMIN}>Admin</option>
                        </select>
                    </div>
                    <div className="flex justify-end space-x-2 mt-4">
                        <button onClick={handleCloseModal} className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
                        <button onClick={handleSaveUser} className="px-4 py-2 text-white bg-primary-600 rounded-md hover:bg-primary-700">Save</button>
                    </div>
                </Modal>
            )}

            {userToDelete && (
                <Modal title="Confirm Deletion" onClose={() => setUserToDelete(null)}>
                    <p>Are you sure you want to delete the user "{userToDelete.username}"?</p>
                    <div className="flex justify-end space-x-2 mt-4">
                        <button onClick={() => setUserToDelete(null)} className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
                        <button onClick={handleDeleteUser} className="px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700">Delete</button>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default Users;