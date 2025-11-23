
import React, { useRef, useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { downloadJson } from '../utils';
import { UserRole } from '../types';
import { XMarkIcon, ExclamationTriangleIcon, DocumentArrowDownIcon } from '@heroicons/react/24/outline';
import Modal from '../components/Modal';

const Settings: React.FC = () => {
    const { products, setProducts, customers, setCustomers, sales, setSales, users, setUsers, activities, setActivities, user } = useAppContext();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [feedback, setFeedback] = useState<{type: 'success' | 'error', message: string} | null>(null);
    const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
    const [pendingFile, setPendingFile] = useState<File | null>(null);

    useEffect(() => {
        if (user?.role !== UserRole.ADMIN) {
            console.error("Access denied");
        }
    }, [user]);

    if (user?.role !== UserRole.ADMIN) {
        return <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-red-500">Access Denied</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-2">You do not have permission to view this page.</p>
        </div>;
    }

    const handleBackup = () => {
        const backupData = {
            products,
            customers,
            sales,
            users,
            activities
        };
        downloadJson(backupData, `mrd-backup-${new Date().toISOString().split('T')[0]}.json`);
        setFeedback({ type: 'success', message: 'Backup created and downloaded successfully. Keep this file in a safe place.' });
    };

    const handlePdfBackup = () => {
        const element = document.getElementById('full-system-report');
        if (!element) return;

        const filename = `full-system-backup-${new Date().toISOString().split('T')[0]}.pdf`;
        
        const opt = {
            margin: [10, 10, 10, 10],
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: 'css', avoid: 'tr' }
        };

        const html2pdf = (window as any).html2pdf;
        const PDFLib = (window as any).PDFLib;

        if (html2pdf && PDFLib) {
             // 1. Generate the PDF visually as an ArrayBuffer
             html2pdf().set(opt).from(element).output('arraybuffer').then(async (pdfBuffer: ArrayBuffer) => {
                try {
                    // 2. Load the PDF into pdf-lib to manipulate it
                    const { PDFDocument } = PDFLib;
                    const pdfDoc = await PDFDocument.load(pdfBuffer);

                    // 3. Prepare the JSON data
                    const backupData = { products, customers, sales, users, activities };
                    const jsonString = JSON.stringify(backupData);
                    const encoder = new TextEncoder();
                    const jsonBytes = encoder.encode(jsonString);

                    // 4. Attach the JSON data as an embedded file
                    await pdfDoc.attach(jsonBytes, 'backup.json', {
                        mimeType: 'application/json',
                        description: 'MRD System Data Backup',
                        creationDate: new Date(),
                        modificationDate: new Date(),
                    });

                    // 5. Save the modified PDF
                    const pdfBytes = await pdfDoc.save();

                    // 6. Trigger download
                    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = filename;
                    link.click();
                    URL.revokeObjectURL(link.href);

                    setFeedback({ type: 'success', message: 'Smart PDF Report (with embedded backup data) generated successfully.' });
                } catch (err) {
                    console.error('Error embedding data into PDF:', err);
                    setFeedback({ type: 'error', message: 'Failed to generate Smart PDF. Please try regular JSON backup.' });
                }
             }).catch((err: any) => {
                 console.error(err);
                 setFeedback({ type: 'error', message: 'Failed to generate PDF visual report.' });
             });
        } else {
             alert('Required libraries (html2pdf or pdf-lib) are not loaded. Please check your internet connection.');
        }
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) {
            return;
        }
        setPendingFile(file);
        setIsRestoreModalOpen(true);
    };

    const processRestoreData = (data: any) => {
        const hasAllKeys = 'products' in data && Array.isArray(data.products) &&
                            'customers' in data && Array.isArray(data.customers) &&
                            'sales' in data && Array.isArray(data.sales) &&
                            'users' in data && Array.isArray(data.users);

        if (hasAllKeys) {
            setProducts(data.products);
            setCustomers(data.customers);
            setSales(data.sales);
            setUsers(data.users);
            if (data.activities && Array.isArray(data.activities)) {
                setActivities(data.activities);
            }
            setFeedback({ type: 'success', message: 'Data has been successfully restored.' });
        } else {
            setFeedback({ type: 'error', message: 'Restore failed: The backup data is missing required fields or has an invalid format.' });
        }
    };

    const confirmRestore = async () => {
        if (!pendingFile) return;

        // Handle JSON files
        if (pendingFile.name.toLowerCase().endsWith('.json')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target?.result;
                if (typeof text !== 'string') {
                    setFeedback({ type: 'error', message: 'Failed to read the JSON file.' });
                    cleanupRestore();
                    return;
                }
        
                try {
                    const data = JSON.parse(text);
                    processRestoreData(data);
                } catch (error) {
                    console.error("Restore failed:", error);
                    setFeedback({ type: 'error', message: 'Restore failed: Invalid JSON file.' });
                }
                cleanupRestore();
            };
            reader.readAsText(pendingFile);
            return;
        }

        // Handle PDF files (Smart PDF)
        if (pendingFile.name.toLowerCase().endsWith('.pdf')) {
            try {
                const arrayBuffer = await pendingFile.arrayBuffer();
                const { PDFDocument } = (window as any).PDFLib;
                
                if (!PDFDocument) {
                    setFeedback({ type: 'error', message: 'PDF processing library not available.' });
                    cleanupRestore();
                    return;
                }

                const pdfDoc = await PDFDocument.load(arrayBuffer);
                const attachments = pdfDoc.getAttachments();
                const backupAttachment = attachments.find((a: any) => a.getName() === 'backup.json');

                if (backupAttachment) {
                    const data = await backupAttachment.getData();
                    const decoder = new TextDecoder();
                    const jsonString = decoder.decode(data);
                    const jsonData = JSON.parse(jsonString);
                    processRestoreData(jsonData);
                } else {
                    setFeedback({ type: 'error', message: 'Restore failed: This PDF does not contain embedded backup data. Please use the JSON backup or a "Smart PDF" generated by this system.' });
                }
            } catch (error) {
                console.error('PDF Restore Error:', error);
                setFeedback({ type: 'error', message: 'Failed to process PDF file. It may be corrupted or encrypted.' });
            }
            cleanupRestore();
            return;
        }

        setFeedback({ type: 'error', message: 'Unsupported file format. Please use .json or .pdf' });
        cleanupRestore();
    };

    const cleanupRestore = () => {
        setIsRestoreModalOpen(false);
        setPendingFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };
    
    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Data Management</h2>
                {feedback && (
                    <div className={`flex items-center justify-between p-4 mb-4 text-sm rounded-lg ${feedback.type === 'success' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'}`} role="alert">
                        <span>{feedback.message}</span>
                        <button
                          type="button"
                          className={`-m-1.5 p-1.5 inline-flex h-8 w-8 items-center justify-center rounded-md ${feedback.type === 'success' ? 'text-green-500 hover:bg-green-200 dark:hover:bg-green-800' : 'text-red-500 hover:bg-red-200 dark:hover:bg-red-800'} focus:outline-none focus:ring-2 focus:ring-offset-2`}
                          onClick={() => setFeedback(null)}
                          aria-label="Dismiss"
                        >
                          <span className="sr-only">Dismiss</span>
                          <XMarkIcon className="h-5 w-5" />
                        </button>
                    </div>
                )}
                <div className="space-y-4">
                    <div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Backup Data</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">Download all application data (products, sales, customers, users, logs).</p>
                        <div className="flex flex-wrap gap-3">
                            <button onClick={handleBackup} className="px-4 py-2 text-white bg-primary-600 rounded-md hover:bg-primary-700 flex items-center">
                                Download JSON Backup
                            </button>
                            <button onClick={handlePdfBackup} className="px-4 py-2 text-gray-800 bg-gray-200 dark:text-white dark:bg-gray-700 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 flex items-center">
                                <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
                                Download Smart PDF Backup
                            </button>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">* Smart PDFs include a visual report and embedded restore data.</p>
                    </div>
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Restore Data</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">Restore application data from a previously downloaded JSON backup or Smart PDF file.</p>
                        <input type="file" accept=".json,.pdf" onChange={handleFileSelect} className="hidden" ref={fileInputRef} />
                        <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 text-white bg-yellow-500 rounded-md hover:bg-yellow-600">
                            Upload & Restore
                        </button>
                    </div>
                </div>
            </div>

            {isRestoreModalOpen && (
                <Modal title="Confirm Data Restoration" onClose={cleanupRestore}>
                    <div className="flex flex-col items-center justify-center p-4 space-y-4">
                        <div className="p-3 bg-red-100 rounded-full">
                            <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
                        </div>
                        <div className="text-center">
                            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Are you sure you want to restore?</h3>
                            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                This action will <span className="font-bold text-red-500">overwrite all current data</span> (products, customers, sales, users) with the data from the selected backup file.
                            </p>
                            <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded text-left">
                                <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">File Info:</p>
                                <p className="text-sm text-gray-800 dark:text-white truncate">{pendingFile?.name}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{(pendingFile?.size ? pendingFile.size / 1024 : 0).toFixed(2)} KB</p>
                            </div>
                            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                This action cannot be undone.
                            </p>
                        </div>
                        <div className="flex space-x-3 mt-4 w-full justify-center">
                            <button 
                                onClick={cleanupRestore} 
                                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 w-1/3"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={confirmRestore} 
                                className="px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700 w-1/3"
                            >
                                Confirm Restore
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Off-screen Container for PDF Generation */}
            <div id="full-system-report" className="fixed top-0 left-[-10000px] w-[210mm] bg-white p-8 text-black">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold uppercase tracking-wide text-gray-900">System Data Report</h1>
                    <p className="text-gray-600 mt-2">Generated on: {new Date().toLocaleString()}</p>
                    <div className="h-1 bg-gray-800 w-24 mx-auto mt-4"></div>
                </div>

                {/* 1. Products Section */}
                <div className="mb-8">
                    <h2 className="text-xl font-bold text-gray-800 mb-3 border-b-2 border-gray-300 pb-1">1. Inventory Products ({products.length})</h2>
                    <table className="w-full text-xs text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-100 border-b border-gray-300">
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">ID</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Name</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">SKU</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Category</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200 text-right">Stock</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200 text-right">Cost</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200 text-right">Price</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map(p => (
                                <tr key={p.id} className="border-b border-gray-200">
                                    <td className="p-2 border border-gray-200">{p.id}</td>
                                    <td className="p-2 border border-gray-200 font-medium">{p.name}</td>
                                    <td className="p-2 border border-gray-200">{p.sku}</td>
                                    <td className="p-2 border border-gray-200">{p.category}</td>
                                    <td className="p-2 border border-gray-200 text-right">{p.stock}</td>
                                    <td className="p-2 border border-gray-200 text-right">{p.purchasePrice}</td>
                                    <td className="p-2 border border-gray-200 text-right">{p.sellingPrice}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* 2. Customers Section */}
                <div className="mb-8">
                    <h2 className="text-xl font-bold text-gray-800 mb-3 border-b-2 border-gray-300 pb-1">2. Customers ({customers.length})</h2>
                    <table className="w-full text-xs text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-100 border-b border-gray-300">
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">ID</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Name</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Email</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Phone</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.map(c => (
                                <tr key={c.id} className="border-b border-gray-200">
                                    <td className="p-2 border border-gray-200">{c.id}</td>
                                    <td className="p-2 border border-gray-200 font-medium">{c.name}</td>
                                    <td className="p-2 border border-gray-200">{c.email}</td>
                                    <td className="p-2 border border-gray-200">{c.phone}</td>
                                    <td className="p-2 border border-gray-200">{c.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* 3. Users Section */}
                <div className="mb-8">
                    <h2 className="text-xl font-bold text-gray-800 mb-3 border-b-2 border-gray-300 pb-1">3. System Users ({users.length})</h2>
                    <table className="w-full text-xs text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-100 border-b border-gray-300">
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">ID</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Username</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Role</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u.id} className="border-b border-gray-200">
                                    <td className="p-2 border border-gray-200">{u.id}</td>
                                    <td className="p-2 border border-gray-200 font-medium">{u.username}</td>
                                    <td className="p-2 border border-gray-200 capitalize">{u.role}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* 4. Sales Section */}
                <div className="mb-8">
                    <h2 className="text-xl font-bold text-gray-800 mb-3 border-b-2 border-gray-300 pb-1">4. Sales History ({sales.length})</h2>
                    <table className="w-full text-xs text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-100 border-b border-gray-300">
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Date</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">ID</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Customer</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200 text-right">Total</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200 text-right">Paid</th>
                                <th className="p-2 font-bold text-gray-700 border border-gray-200">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sales.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(s => {
                                const cust = customers.find(c => c.id === s.customerId);
                                return (
                                    <tr key={s.id} className="border-b border-gray-200">
                                        <td className="p-2 border border-gray-200">{new Date(s.date).toLocaleDateString()}</td>
                                        <td className="p-2 border border-gray-200">{s.id}</td>
                                        <td className="p-2 border border-gray-200">{cust?.name || 'Walk-in'}</td>
                                        <td className="p-2 border border-gray-200 text-right">{s.total.toFixed(2)}</td>
                                        <td className="p-2 border border-gray-200 text-right">{(s.paidAmount || 0).toFixed(2)}</td>
                                        <td className="p-2 border border-gray-200">{s.status}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Settings;