
import React, { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Customer, CustomerStatus, SaleStatus } from '../types';
import Modal from '../components/Modal';
import { downloadJson } from '../utils';
import { PencilIcon, TrashIcon, PlusIcon, LockClosedIcon, LockOpenIcon, DocumentTextIcon, PrinterIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, DocumentArrowDownIcon, CheckCircleIcon } from '@heroicons/react/24/outline';


const Customers: React.FC = () => {
    const { customers, setCustomers, sales, logActivity } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
    const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
    const [viewingLedgerCustomer, setViewingLedgerCustomer] = useState<Customer | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [notification, setNotification] = useState<{message: string, type: 'success'|'error'} | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const emptyCustomer: Customer = { id: 0, name: '', email: '', phone: '', status: CustomerStatus.ACTIVE };

    const filteredCustomers = useMemo(() => {
        return customers
            .filter(c => {
                if (statusFilter === 'all') return true;
                return c.status === statusFilter;
            })
            .filter(c =>
                c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.phone.toLowerCase().includes(searchTerm.toLowerCase())
            );
    }, [customers, searchTerm, statusFilter]);

    // Ledger Calculations
    const ledgerData = useMemo(() => {
        if (!viewingLedgerCustomer) return { sales: [], totals: { billed: 0, paid: 0, balance: 0 } };

        const customerSales = sales
            .filter(s => s.customerId === viewingLedgerCustomer.id && s.status !== SaleStatus.CANCELLED)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const totalBilled = customerSales.reduce((sum, s) => sum + (s.total - (s.discount || 0)), 0);
        const totalPaid = customerSales.reduce((sum, s) => sum + (s.paidAmount || 0), 0);
        const balance = totalBilled - totalPaid;

        return {
            sales: customerSales,
            totals: { billed: totalBilled, paid: totalPaid, balance }
        };
    }, [sales, viewingLedgerCustomer]);

    const showNotification = (message: string, type: 'success'|'error' = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 3000);
    };

    const handleOpenModal = (customer?: Customer) => {
        setEditingCustomer(customer ? { ...customer } : emptyCustomer);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingCustomer(null);
    };

    const handleSaveCustomer = () => {
        if (!editingCustomer) return;
        if (editingCustomer.id === 0) {
            setCustomers([...customers, { ...editingCustomer, id: Date.now() }]);
            logActivity('Customers', 'Created', `Added new customer: ${editingCustomer.name}`);
            showNotification('Customer added successfully');
        } else {
            setCustomers(customers.map(c => c.id === editingCustomer.id ? editingCustomer : c));
            logActivity('Customers', 'Updated', `Updated customer: ${editingCustomer.name}`);
            showNotification('Customer updated successfully');
        }
        handleCloseModal();
    };

    const handleDeleteCustomer = () => {
        if (!customerToDelete) return;
        setCustomers(customers.filter(c => c.id !== customerToDelete.id));
        logActivity('Customers', 'Deleted', `Deleted customer: ${customerToDelete.name}`);
        setCustomerToDelete(null);
        showNotification('Customer deleted successfully');
    };
    
    const toggleBlockCustomer = (customer: Customer) => {
        const updatedStatus = customer.status === CustomerStatus.ACTIVE ? CustomerStatus.BLOCKED : CustomerStatus.ACTIVE;
        setCustomers(customers.map(c => c.id === customer.id ? {...c, status: updatedStatus} : c));
        logActivity('Customers', 'Updated', `${updatedStatus === CustomerStatus.BLOCKED ? 'Blocked' : 'Activated'} customer: ${customer.name}`);
        showNotification(`Customer ${updatedStatus === CustomerStatus.BLOCKED ? 'blocked' : 'activated'}`);
    };

    const handleViewLedger = (customer: Customer) => {
        setViewingLedgerCustomer(customer);
    };

    const handleExport = () => {
        if (customers.length === 0) {
            showNotification('No customers to export', 'error');
            return;
        }
        downloadJson(customers, `customers-backup-${new Date().toISOString().split('T')[0]}.json`);
        showNotification('Customers exported successfully');
    };

    const handlePdfExport = () => {
        const element = document.getElementById('customers-pdf-report');
        if (!element) return;

        const opt = {
            margin: [10, 10, 10, 10],
            filename: `customers-list-${new Date().toISOString().split('T')[0]}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: 'avoid-all' }
        };

        const html2pdf = (window as any).html2pdf;

        if (html2pdf) {
             html2pdf().set(opt).from(element).save();
             showNotification('Customers PDF generated successfully');
        } else {
             showNotification('PDF library not loaded.', 'error');
        }
    };

    const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result;
            if (typeof text !== 'string') return;

            try {
                const data = JSON.parse(text);
                if (Array.isArray(data)) {
                    setCustomers(data);
                    logActivity('Customers', 'Import', 'Imported customers from JSON file');
                    showNotification('Customers restored successfully');
                } else {
                    showNotification('Invalid file format', 'error');
                }
            } catch (error) {
                console.error(error);
                showNotification('Failed to parse file', 'error');
            }
        };
        reader.readAsText(file);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md relative">
            {notification && (
                <div className={`absolute top-4 right-4 z-10 px-4 py-2 rounded shadow-lg flex items-center animate-fade-in-down ${notification.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
                    {notification.type === 'success' && <CheckCircleIcon className="h-5 w-5 mr-2" />}
                    {notification.message}
                </div>
            )}
            
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">Customer List</h2>
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                     <select 
                       value={statusFilter}
                       onChange={e => setStatusFilter(e.target.value)}
                       className="px-3 py-2 text-gray-900 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                     >
                       <option value="all">All Statuses</option>
                       <option value={CustomerStatus.ACTIVE}>Active</option>
                       <option value={CustomerStatus.BLOCKED}>Blocked</option>
                     </select>
                    <input
                        type="text"
                        placeholder="Search customers..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="px-3 py-2 text-gray-900 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                    
                    {/* Import/Export Actions */}
                    <div className="flex gap-2">
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept=".json" 
                            onChange={handleImport} 
                        />
                        <button 
                            onClick={() => fileInputRef.current?.click()} 
                            className="p-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md dark:text-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
                            title="Import Customers (JSON)"
                        >
                            <ArrowUpTrayIcon className="h-5 w-5" />
                        </button>
                        <button 
                            onClick={handleExport} 
                            className="p-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md dark:text-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
                            title="Export Customers (JSON)"
                        >
                            <ArrowDownTrayIcon className="h-5 w-5" />
                        </button>
                        <button 
                            onClick={handlePdfExport} 
                            className="p-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md dark:text-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
                            title="Export Customers (PDF)"
                        >
                            <DocumentArrowDownIcon className="h-5 w-5" />
                        </button>
                    </div>

                    <button onClick={() => handleOpenModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 whitespace-nowrap">
                        <PlusIcon className="h-5 w-5 mr-2" />
                        Add Customer
                    </button>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                        <tr>
                            <th scope="col" className="px-6 py-3">Name</th>
                            <th scope="col" className="px-6 py-3">Email</th>
                            <th scope="col" className="px-6 py-3">Phone</th>
                            <th scope="col" className="px-6 py-3 text-right">Balance</th>
                            <th scope="col" className="px-6 py-3">Status</th>
                            <th scope="col" className="px-6 py-3 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCustomers.map(customer => {
                            const balance = sales
                                .filter(s => s.customerId === customer.id && s.status !== SaleStatus.CANCELLED)
                                .reduce((sum, s) => {
                                    const total = s.total - (s.discount || 0);
                                    const paid = s.paidAmount || 0;
                                    return sum + (total - paid);
                                }, 0);

                            return (
                            <tr key={customer.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white">{customer.name}</th>
                                <td className="px-6 py-4">{customer.email}</td>
                                <td className="px-6 py-4">{customer.phone}</td>
                                <td className={`px-6 py-4 text-right font-medium ${balance > 0.01 ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                                    Rs{balance.toFixed(2)}
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${customer.status === CustomerStatus.ACTIVE ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'}`}>
                                        {customer.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <button 
                                        onClick={() => handleViewLedger(customer)} 
                                        className="text-blue-600 hover:text-blue-800 dark:text-blue-500 dark:hover:text-blue-300 mr-4"
                                        title="View Statement / Ledger"
                                    >
                                        <DocumentTextIcon className="h-5 w-5" />
                                    </button>
                                    <button onClick={() => toggleBlockCustomer(customer)} className={`mr-4 ${customer.status === CustomerStatus.ACTIVE ? 'text-yellow-600 hover:text-yellow-800' : 'text-green-600 hover:text-green-800'}`} title={customer.status === CustomerStatus.ACTIVE ? 'Block Customer' : 'Activate Customer'}>
                                      {customer.status === CustomerStatus.ACTIVE ? <LockClosedIcon className="h-5 w-5" /> : <LockOpenIcon className="h-5 w-5" />}
                                    </button>
                                    <button onClick={() => handleOpenModal(customer)} className="text-primary-600 hover:text-primary-800 dark:text-primary-500 dark:hover:text-primary-300 mr-4" title="Edit Customer"><PencilIcon className="h-5 w-5" /></button>
                                    <button onClick={() => setCustomerToDelete(customer)} className="text-red-600 hover:text-red-800 dark:text-red-500 dark:hover:text-red-300" title="Delete Customer"><TrashIcon className="h-5 w-5" /></button>
                                </td>
                            </tr>
                        )})}
                    </tbody>
                </table>
            </div>

            {isModalOpen && editingCustomer && (
                <Modal title={editingCustomer.id === 0 ? 'Add Customer' : 'Edit Customer'} onClose={handleCloseModal}>
                    <div className="space-y-4">
                        <input type="text" placeholder="Name" value={editingCustomer.name} onChange={e => setEditingCustomer({ ...editingCustomer, name: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                        <input type="email" placeholder="Email" value={editingCustomer.email} onChange={e => setEditingCustomer({ ...editingCustomer, email: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                        <input type="tel" placeholder="Phone" value={editingCustomer.phone} onChange={e => setEditingCustomer({ ...editingCustomer, phone: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    </div>
                    <div className="flex justify-end space-x-2 mt-4">
                        <button onClick={handleCloseModal} className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
                        <button onClick={handleSaveCustomer} className="px-4 py-2 text-white bg-primary-600 rounded-md hover:bg-primary-700">Save</button>
                    </div>
                </Modal>
            )}

            {customerToDelete && (
                <Modal title="Confirm Deletion" onClose={() => setCustomerToDelete(null)}>
                    <p>Are you sure you want to delete the customer "{customerToDelete.name}"?</p>
                    <div className="flex justify-end space-x-2 mt-4">
                        <button onClick={() => setCustomerToDelete(null)} className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
                        <button onClick={handleDeleteCustomer} className="px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700">Delete</button>
                    </div>
                </Modal>
            )}

            {/* Statement / Ledger Modal */}
            {viewingLedgerCustomer && (
                <Modal title="Customer Statement" onClose={() => setViewingLedgerCustomer(null)} maxWidth="max-w-4xl">
                    <div className="flex flex-col h-full">
                        <div id="customer-statement-print" className="p-6 bg-white text-black print:p-0">
                            <div className="flex justify-between mb-8 border-b-2 border-gray-800 pb-4">
                                <div>
                                    <h1 className="text-2xl font-bold uppercase tracking-wide">Statement of Account</h1>
                                    <p className="text-gray-600 mt-1">{new Date().toLocaleDateString()}</p>
                                </div>
                                <div className="text-right">
                                    <h2 className="text-xl font-bold">{viewingLedgerCustomer.name}</h2>
                                    <p className="text-gray-600">{viewingLedgerCustomer.email}</p>
                                    <p className="text-gray-600">{viewingLedgerCustomer.phone}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4 mb-8">
                                <div className="p-4 bg-gray-50 border rounded-lg print:border-gray-300">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Total Billed</p>
                                    <p className="text-xl font-bold text-gray-800">Rs{ledgerData.totals.billed.toFixed(2)}</p>
                                </div>
                                <div className="p-4 bg-gray-50 border rounded-lg print:border-gray-300">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Total Paid</p>
                                    <p className="text-xl font-bold text-blue-600">Rs{ledgerData.totals.paid.toFixed(2)}</p>
                                </div>
                                <div className="p-4 bg-gray-50 border rounded-lg print:border-gray-300">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Balance Due</p>
                                    <p className={`text-xl font-bold ${ledgerData.totals.balance > 0 ? 'text-red-600' : 'text-gray-800'}`}>Rs{ledgerData.totals.balance.toFixed(2)}</p>
                                </div>
                            </div>
                            
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="border-b-2 border-black">
                                        <th className="py-3 text-gray-800">Date</th>
                                        <th className="py-3 text-gray-800">Sale ID</th>
                                        <th className="py-3 text-right text-gray-800">Total Amount</th>
                                        <th className="py-3 text-right text-gray-800">Amount Paid</th>
                                        <th className="py-3 text-right text-gray-800">Balance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ledgerData.sales.map(sale => {
                                        const saleTotal = sale.total - (sale.discount || 0);
                                        const salePaid = sale.paidAmount || 0;
                                        const saleBalance = saleTotal - salePaid;
                                        return (
                                            <tr key={sale.id} className="border-b border-gray-200 last:border-0">
                                                <td className="py-3">{new Date(sale.date).toLocaleDateString()}</td>
                                                <td className="py-3">#{sale.id}</td>
                                                <td className="py-3 text-right">Rs{saleTotal.toFixed(2)}</td>
                                                <td className="py-3 text-right text-blue-600">Rs{salePaid.toFixed(2)}</td>
                                                <td className={`py-3 text-right font-semibold ${saleBalance > 0 ? 'text-red-500' : 'text-gray-500'}`}>Rs{saleBalance.toFixed(2)}</td>
                                            </tr>
                                        )
                                    })}
                                    {ledgerData.sales.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="py-8 text-center text-gray-500">No transactions found for this customer.</td>
                                        </tr>
                                    )}
                                </tbody>
                                <tfoot className="border-t-2 border-gray-800">
                                    <tr>
                                        <td colSpan={2} className="py-4 font-bold text-right">Totals:</td>
                                        <td className="py-4 font-bold text-right">Rs{ledgerData.totals.billed.toFixed(2)}</td>
                                        <td className="py-4 font-bold text-right text-blue-600">Rs{ledgerData.totals.paid.toFixed(2)}</td>
                                        <td className={`py-4 font-bold text-right ${ledgerData.totals.balance > 0 ? 'text-red-600' : 'text-gray-800'}`}>Rs{ledgerData.totals.balance.toFixed(2)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                        <div className="mt-6 flex justify-end space-x-3 print:hidden">
                            <button onClick={() => window.print()} className="flex items-center px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors">
                                <PrinterIcon className="h-5 w-5 mr-1" />
                                Print Statement
                            </button>
                            <button onClick={() => setViewingLedgerCustomer(null)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors dark:bg-gray-700 dark:text-white">
                                Close
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

             {/* Off-screen Container for PDF Generation */}
             <div id="customers-pdf-report" className="fixed top-0 left-[-10000px] w-[297mm] bg-white p-8 text-black">
                <div className="text-center mb-6">
                        <h1 className="text-2xl font-bold uppercase">Customer List Report</h1>
                        <p className="text-sm text-gray-600">Generated on: {new Date().toLocaleString()}</p>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-100 border-b border-gray-300">
                            <th className="p-2 border border-gray-300 font-bold text-gray-800">Name</th>
                            <th className="p-2 border border-gray-300 font-bold text-gray-800">Email</th>
                            <th className="p-2 border border-gray-300 font-bold text-gray-800">Phone</th>
                            <th className="p-2 border border-gray-300 font-bold text-gray-800 text-center">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCustomers.map(c => (
                            <tr key={c.id} className="border-b border-gray-200">
                                <td className="p-2 border border-gray-200 font-medium">{c.name}</td>
                                <td className="p-2 border border-gray-200">{c.email}</td>
                                <td className="p-2 border border-gray-200">{c.phone}</td>
                                <td className="p-2 border border-gray-200 text-center">{c.status}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
             </div>
        </div>
    );
};

export default Customers;
