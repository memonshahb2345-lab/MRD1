
import React, { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Product, SaleItem, SaleStatus, Sale, AuditLogEntry } from '../types';
import Modal from '../components/Modal';
import Invoice from '../components/Invoice';
import { ShoppingCartIcon, MagnifyingGlassIcon, ArrowDownTrayIcon, EyeIcon, ListBulletIcon, PlusCircleIcon, PrinterIcon, CheckCircleIcon, PencilIcon, TrashIcon, ChatBubbleBottomCenterTextIcon, SparklesIcon, ClockIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';

// Helper interface for the local state
interface CartItem extends SaleItem {
    name: string;
    sku: string;
    maxStock: number;
}

const Sales: React.FC = () => {
    const { products, setProducts, customers, sales, setSales, user, logActivity } = useAppContext();
    
    const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
    const [mobileView, setMobileView] = useState<'products' | 'cart'>('products'); // Mobile toggle state
    const [searchTerm, setSearchTerm] = useState('');
    const [historySearchTerm, setHistorySearchTerm] = useState('');
    const [editingSaleId, setEditingSaleId] = useState<number | null>(null);
    
    const [newSale, setNewSale] = useState<{
        customerId: number;
        items: CartItem[];
        discount: number;
        paidAmount: number;
        status: SaleStatus;
        notes: string;
    }>({
        customerId: 0,
        items: [],
        discount: 0,
        paidAmount: 0,
        status: SaleStatus.COMPLETED,
        notes: ''
    });

    const [showInvoice, setShowInvoice] = useState(false);
    const [completedSale, setCompletedSale] = useState<Sale | null>(null);
    
    // Invoice Modal Local State
    const [quickPayment, setQuickPayment] = useState('');
    const [quickStatus, setQuickStatus] = useState<SaleStatus>(SaleStatus.COMPLETED);
    
    const [notification, setNotification] = useState<{message: string, type: 'success'|'error'} | null>(null);
    const invoiceRef = useRef<HTMLDivElement>(null);

    // Custom Item Modal State
    const [isCustomItemModalOpen, setIsCustomItemModalOpen] = useState(false);
    const [customItemDetails, setCustomItemDetails] = useState({ name: '', price: '', cost: '', quantity: '1' });

    const showNotification = (message: string, type: 'success'|'error' = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 3000);
    };

    // --- NEW SALE LOGIC ---

    // Filter products for POS
    const filteredProducts = useMemo(() => {
        if (!searchTerm) return products;
        const lowerTerm = searchTerm.toLowerCase();
        return products.filter(p => 
            p.name.toLowerCase().includes(lowerTerm) || 
            p.sku.toLowerCase().includes(lowerTerm)
        );
    }, [products, searchTerm]);

    // Calculate Totals for new sale
    const newSaleTotal = useMemo(() => {
        return newSale.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    }, [newSale.items]);

    const netTotal = newSaleTotal - newSale.discount;
    const balanceDue = netTotal - newSale.paidAmount;

    // --- HISTORY LOGIC ---
    
    const filteredHistory = useMemo(() => {
        return sales.filter(sale => {
            const customer = customers.find(c => c.id === sale.customerId);
            const customerName = customer?.name.toLowerCase() || 'walk-in';
            const search = historySearchTerm.toLowerCase();
            return (
                sale.id.toString().includes(search) ||
                customerName.includes(search)
            );
        }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [sales, customers, historySearchTerm]);

    // --- HANDLERS ---

    const addToCart = (product: Product) => {
        const existingItem = newSale.items.find(item => item.productId === product.id);
        
        if (existingItem) {
            if (existingItem.quantity < existingItem.maxStock) {
                setNewSale({
                    ...newSale,
                    items: newSale.items.map(item => 
                        item.productId === product.id 
                            ? { ...item, quantity: item.quantity + 1 }
                            : item
                    )
                });
            } else {
                showNotification(`Max stock reached for ${product.name}`, 'error');
            }
        } else {
            if (product.stock > 0) {
                setNewSale({
                    ...newSale,
                    items: [...newSale.items, {
                        productId: product.id,
                        quantity: 1,
                        unitPrice: product.sellingPrice,
                        unitCost: product.purchasePrice,
                        name: product.name,
                        sku: product.sku,
                        maxStock: product.stock
                    }]
                });
            } else {
                showNotification(`${product.name} is out of stock`, 'error');
            }
        }
    };

    const handleOpenCustomItemModal = () => {
        setCustomItemDetails({ name: '', price: '', cost: '', quantity: '1' });
        setIsCustomItemModalOpen(true);
    };

    const handleAddCustomItem = () => {
        const name = customItemDetails.name.trim() || 'Custom Item';
        const price = parseFloat(customItemDetails.price) || 0;
        const cost = parseFloat(customItemDetails.cost) || 0;
        const quantity = parseInt(customItemDetails.quantity) || 1;

        const customId = -Date.now(); 
        setNewSale({
            ...newSale,
            items: [...newSale.items, {
                productId: customId,
                quantity: quantity,
                unitPrice: price,
                unitCost: cost,
                name: name,
                sku: 'CUSTOM',
                maxStock: 99999 
            }]
        });
        setIsCustomItemModalOpen(false);
    };

    const removeFromCart = (productId: number) => {
        setNewSale({
            ...newSale,
            items: newSale.items.filter(item => item.productId !== productId)
        });
    };

    const updateCartQuantity = (productId: number, quantity: number) => {
         setNewSale({
            ...newSale,
            items: newSale.items.map(item => {
                if (item.productId === productId) {
                    const validQty = Math.max(1, Math.min(quantity, item.maxStock));
                    return { ...item, quantity: validQty };
                }
                return item;
            })
        });
    };
    
    const updateCartPrice = (productId: number, price: number) => {
        setNewSale({
            ...newSale,
            items: newSale.items.map(item => 
                item.productId === productId ? { ...item, unitPrice: price } : item
            )
        });
    };

    const updateCartItemName = (productId: number, name: string) => {
        setNewSale({
            ...newSale,
            items: newSale.items.map(item => 
                item.productId === productId ? { ...item, name } : item
            )
        });
    };

    const handleCheckout = () => {
        if (newSale.items.length === 0) {
            showNotification('Cart is empty', 'error');
            return;
        }

        // Calculate Sale Data
        const totalCost = newSale.items.reduce((sum, item) => sum + (item.unitCost * item.quantity), 0);
        const totalRevenue = newSale.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
        const profit = (totalRevenue - newSale.discount) - totalCost;

        // Audit Log Generation
        let currentLogs: AuditLogEntry[] = [];
        const currentUser = user?.username || 'Unknown User';
        
        if (editingSaleId) {
            const oldSale = sales.find(s => s.id === editingSaleId);
            if (oldSale) {
                currentLogs = oldSale.logs ? [...oldSale.logs] : [];
                const changes: string[] = [];
                
                if (Math.abs(oldSale.total - totalRevenue) > 0.01) changes.push(`Total changed from ${oldSale.total.toFixed(2)} to ${totalRevenue.toFixed(2)}`);
                if (oldSale.status !== newSale.status) changes.push(`Status changed from ${oldSale.status} to ${newSale.status}`);
                if (oldSale.discount !== newSale.discount) changes.push(`Discount changed from ${oldSale.discount || 0} to ${newSale.discount}`);
                if (oldSale.paidAmount !== newSale.paidAmount) changes.push(`Paid amount changed from ${oldSale.paidAmount || 0} to ${newSale.paidAmount}`);
                if (oldSale.customerId !== newSale.customerId) changes.push('Customer changed');
                
                // Check for item changes (simplified check)
                const oldItemCount = oldSale.items.reduce((acc, i) => acc + i.quantity, 0);
                const newItemCount = newSale.items.reduce((acc, i) => acc + i.quantity, 0);
                if (oldItemCount !== newItemCount || oldSale.items.length !== newSale.items.length) {
                    changes.push('Items list updated');
                }

                if (changes.length > 0) {
                    currentLogs.push({
                        date: new Date().toISOString(),
                        user: currentUser,
                        action: 'Edited',
                        details: changes.join('; ')
                    });
                } else if (newSale.notes !== oldSale.notes) {
                    currentLogs.push({
                        date: new Date().toISOString(),
                        user: currentUser,
                        action: 'Edited',
                        details: 'Notes updated'
                    });
                }
            }
        } else {
            currentLogs.push({
                date: new Date().toISOString(),
                user: currentUser,
                action: 'Created',
                details: 'Sale created'
            });
        }

        const saleData: Sale = {
            id: editingSaleId || Date.now(),
            customerId: Number(newSale.customerId),
            date: editingSaleId 
                ? (sales.find(s => s.id === editingSaleId)?.date || new Date().toISOString())
                : new Date().toISOString(),
            items: newSale.items.map(({ maxStock, ...item }) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                unitCost: item.unitCost,
                name: item.name,
                sku: item.sku
            })),
            total: totalRevenue,
            discount: newSale.discount,
            paidAmount: newSale.paidAmount,
            totalCost,
            profit,
            status: newSale.status,
            notes: newSale.notes,
            logs: currentLogs
        };

        // Update Inventory
        let updatedProducts = [...products];
        
        if (editingSaleId) {
            // Revert old stock
            const oldSale = sales.find(s => s.id === editingSaleId);
            if (oldSale) {
                oldSale.items.forEach(item => {
                    // Only revert if it's a tracked product (positive ID)
                    if (item.productId > 0) {
                        const pIndex = updatedProducts.findIndex(p => p.id === item.productId);
                        if (pIndex > -1) updatedProducts[pIndex].stock += item.quantity;
                    }
                });
            }
             // Deduct new stock
            saleData.items.forEach(item => {
                if (item.productId > 0) {
                    const pIndex = updatedProducts.findIndex(p => p.id === item.productId);
                    if (pIndex > -1) updatedProducts[pIndex].stock -= item.quantity;
                }
            });
             
            setSales(sales.map(s => s.id === editingSaleId ? saleData : s));
            logActivity('Sales', 'Updated', `Updated Sale #${saleData.id}. New Total: Rs${saleData.total}`);
            showNotification('Sale updated successfully');
        } else {
            // Deduct stock for new sale
            saleData.items.forEach(item => {
                if (item.productId > 0) {
                    const pIndex = updatedProducts.findIndex(p => p.id === item.productId);
                    if (pIndex > -1) updatedProducts[pIndex].stock -= item.quantity;
                }
            });
            
            setSales([...sales, saleData]);
            logActivity('Sales', 'Created', `Created Sale #${saleData.id} for Rs${saleData.total}`);
            showNotification('Sale completed successfully');
        }

        setProducts(updatedProducts);
        setCompletedSale(saleData);
        setQuickPayment(saleData.paidAmount?.toString() || '0');
        setQuickStatus(saleData.status);
        setShowInvoice(true);
        
        // Reset Form
        setNewSale({
            customerId: 0,
            items: [],
            discount: 0,
            paidAmount: 0,
            status: SaleStatus.COMPLETED,
            notes: ''
        });
        setEditingSaleId(null);
        setSearchTerm('');
    };

    const handleUpdateInvoice = () => {
        if (!completedSale) return;
        const amount = parseFloat(quickPayment) || 0;
        
        const oldSale = sales.find(s => s.id === completedSale.id);
        if (!oldSale) return;

        const changes: string[] = [];
        if (Math.abs((oldSale.paidAmount || 0) - amount) > 0.01) changes.push(`Paid amount: ${(oldSale.paidAmount || 0).toFixed(2)} -> ${amount.toFixed(2)}`);
        if (oldSale.status !== quickStatus) changes.push(`Status: ${oldSale.status} -> ${quickStatus}`);

        let updatedLogs = oldSale.logs ? [...oldSale.logs] : [];
        if (changes.length > 0) {
            updatedLogs.push({
                date: new Date().toISOString(),
                user: user?.username || 'Unknown User',
                action: 'Quick Update',
                details: changes.join('; ')
            });
        }

        const updatedSale = { ...oldSale, paidAmount: amount, status: quickStatus, logs: updatedLogs };
        
        const updatedSales = sales.map(s => 
            s.id === completedSale.id ? updatedSale : s
        );
        setSales(updatedSales);
        setCompletedSale(updatedSale);
        logActivity('Sales', 'Updated', `Updated Invoice #${updatedSale.id}. Status: ${updatedSale.status}, Paid: Rs${updatedSale.paidAmount}`);
        showNotification('Invoice updated successfully');
    };

    const handleEditSale = (sale: Sale) => {
        // Restore stock for cart logic (maxStock should act as if items are back in inventory)
        const itemsWithDetails = sale.items.map(item => {
            const product = products.find(p => p.id === item.productId);
            // If product not found (deleted or custom), treat as custom with high stock
            const isCustom = !product;
            return {
                ...item,
                name: item.name || product?.name || 'Unknown Product',
                sku: item.sku || product?.sku || 'N/A',
                maxStock: isCustom ? 99999 : (product?.stock || 0) + item.quantity
            };
        });

        setNewSale({
            customerId: Number(sale.customerId),
            items: itemsWithDetails,
            discount: sale.discount || 0,
            paidAmount: sale.paidAmount || 0,
            status: sale.status,
            notes: sale.notes || ''
        });
        setEditingSaleId(sale.id);
        setActiveTab('new');
    };
    
    const handleDeleteSale = (sale: Sale) => {
        if (window.confirm(`Are you sure you want to delete Sale #${sale.id}? Stock will be restored.`)) {
             // Restore stock
            let updatedProducts = [...products];
            sale.items.forEach(item => {
                if (item.productId > 0) {
                    const pIndex = updatedProducts.findIndex(p => p.id === item.productId);
                    if (pIndex > -1) updatedProducts[pIndex].stock += item.quantity;
                }
            });
            setProducts(updatedProducts);
            setSales(sales.filter(s => s.id !== sale.id));
            logActivity('Sales', 'Deleted', `Deleted Sale #${sale.id}`);
            showNotification('Sale deleted and stock restored');
        }
    };

    const handleDownloadPdf = () => {
        const element = document.getElementById('invoice-pdf-hidden');
        if (!element) {
            showNotification('Invoice content for PDF not found', 'error');
            return;
        }
        
        const opt = {
            margin: 0, 
            filename: `invoice-${completedSale?.id || 'draft'}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };

        const html2pdf = (window as any).html2pdf;

        if (html2pdf) {
            html2pdf().set(opt).from(element).save();
            showNotification('Invoice PDF generated successfully');
        } else {
            showNotification('PDF library not loaded.', 'error');
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md h-[calc(100vh-8rem)] flex flex-col relative overflow-hidden">
             {notification && (
                <div className={`absolute top-4 right-4 z-50 px-4 py-2 rounded shadow-lg flex items-center animate-fade-in-down ${notification.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
                    {notification.type === 'success' && <CheckCircleIcon className="h-5 w-5 mr-2" />}
                    {notification.message}
                </div>
            )}

            {/* Header / Tabs */}
            <div className="flex border-b border-gray-200 dark:border-gray-700 shrink-0">
                <button
                    className={`flex-1 py-4 text-center font-medium text-sm focus:outline-none ${activeTab === 'new' ? 'text-primary-600 border-b-2 border-primary-600 dark:text-primary-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                    onClick={() => setActiveTab('new')}
                >
                    <PlusCircleIcon className="h-5 w-5 mx-auto mb-1" />
                    New Sale
                </button>
                <button
                    className={`flex-1 py-4 text-center font-medium text-sm focus:outline-none ${activeTab === 'history' ? 'text-primary-600 border-b-2 border-primary-600 dark:text-primary-400' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                    onClick={() => setActiveTab('history')}
                >
                    <ClockIcon className="h-5 w-5 mx-auto mb-1" />
                    Sales History
                </button>
            </div>

            {/* NEW SALE TAB */}
            {activeTab === 'new' && (
                <div className="flex flex-1 overflow-hidden relative">
                    
                    {/* LEFT SIDE: PRODUCTS GRID */}
                    <div className={`flex-1 flex flex-col border-r border-gray-200 dark:border-gray-700 ${mobileView === 'cart' ? 'hidden md:flex' : 'flex'}`}>
                        {/* Search Bar */}
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                             <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                                </span>
                                <input
                                    type="text"
                                    className="w-full py-2 pl-10 pr-4 text-gray-700 bg-white border border-gray-300 rounded-md dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                    placeholder="Search products by name or SKU..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        
                        {/* Custom Item Button */}
                        <div className="p-2 flex justify-end">
                            <button onClick={handleOpenCustomItemModal} className="text-xs flex items-center text-primary-600 hover:text-primary-700 dark:text-primary-400">
                                <SparklesIcon className="h-3 w-3 mr-1" /> Add Custom Item
                            </button>
                        </div>

                        {/* Product Grid */}
                        <div className="flex-1 overflow-y-auto p-4 bg-gray-100 dark:bg-gray-900">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {filteredProducts.map(product => (
                                    <button
                                        key={product.id}
                                        onClick={() => addToCart(product)}
                                        disabled={product.stock === 0}
                                        className={`flex flex-col items-start p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-all hover:shadow-md text-left ${product.stock === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary-300 dark:hover:border-primary-700'}`}
                                    >
                                        <div className="h-24 w-full bg-gray-200 dark:bg-gray-700 rounded-md mb-2 overflow-hidden flex items-center justify-center">
                                            {product.image ? (
                                                <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                                            ) : (
                                                <ShoppingBagIcon className="h-8 w-8 text-gray-400" />
                                            )}
                                        </div>
                                        <h4 className="font-medium text-sm text-gray-900 dark:text-white line-clamp-2 w-full">{product.name}</h4>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{product.sku}</p>
                                        <div className="mt-auto flex justify-between w-full items-center">
                                            <span className="font-bold text-primary-600 dark:text-primary-400 text-sm">Rs{product.sellingPrice}</span>
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${product.stock > 10 ? 'bg-green-100 text-green-800' : product.stock > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                                {product.stock} left
                                            </span>
                                        </div>
                                    </button>
                                ))}
                                {filteredProducts.length === 0 && (
                                    <div className="col-span-full text-center py-10 text-gray-500">
                                        No products found.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT SIDE: CART (Invoice Sidebar) */}
                    <div className={`w-full md:w-96 flex flex-col bg-white dark:bg-gray-800 z-10 absolute inset-0 md:relative md:flex ${mobileView === 'cart' ? 'flex' : 'hidden'}`}>
                         <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 flex justify-between items-center">
                            <h3 className="font-semibold text-gray-800 dark:text-white flex items-center">
                                <ShoppingCartIcon className="h-5 w-5 mr-2" /> 
                                Current Sale 
                                {editingSaleId && <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">Editing #{editingSaleId}</span>}
                            </h3>
                            {editingSaleId && (
                                <button onClick={() => { setEditingSaleId(null); setNewSale({...newSale, items: []}); }} className="text-xs text-red-500 hover:text-red-700">Cancel Edit</button>
                            )}
                        </div>

                        {/* Customer Selection */}
                        <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                            <select
                                value={newSale.customerId}
                                onChange={e => setNewSale({...newSale, customerId: Number(e.target.value)})}
                                className="w-full p-2 border border-gray-300 rounded text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            >
                                <option value={0}>Walk-in Customer</option>
                                {customers.filter(c => c.status !== 'blocked').map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Cart Items List */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-2">
                            {newSale.items.map(item => (
                                <div key={item.productId} className="flex flex-col p-2 border border-gray-100 rounded bg-gray-50 dark:bg-gray-700/50 dark:border-gray-700">
                                    <div className="flex justify-between items-start mb-1">
                                        <div className="flex-1">
                                            {item.productId < 0 ? (
                                                <input 
                                                    type="text" 
                                                    value={item.name} 
                                                    onChange={(e) => updateCartItemName(item.productId, e.target.value)}
                                                    className="w-full text-sm font-medium bg-transparent border-b border-gray-300 focus:border-primary-500 outline-none text-gray-800 dark:text-white p-0"
                                                />
                                            ) : (
                                                <h4 className="text-sm font-medium text-gray-800 dark:text-white">{item.name}</h4>
                                            )}
                                        </div>
                                        <button onClick={() => removeFromCart(item.productId)} className="text-red-500 hover:text-red-700 ml-2">
                                            <TrashIcon className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <div className="flex justify-between items-center gap-2">
                                        <div className="flex items-center border border-gray-300 rounded dark:border-gray-600 bg-white dark:bg-gray-800">
                                            <button onClick={() => updateCartQuantity(item.productId, item.quantity - 1)} className="px-2 py-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">-</button>
                                            <input 
                                                type="number" 
                                                value={item.quantity} 
                                                onChange={(e) => updateCartQuantity(item.productId, parseInt(e.target.value) || 1)}
                                                className="w-10 text-center text-sm p-0 border-none focus:ring-0 dark:bg-gray-800 dark:text-white"
                                            />
                                            <button onClick={() => updateCartQuantity(item.productId, item.quantity + 1)} className="px-2 py-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">+</button>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <span className="text-xs text-gray-500">x</span>
                                            <input
                                                type="number"
                                                value={item.unitPrice}
                                                onChange={(e) => updateCartPrice(item.productId, parseFloat(e.target.value) || 0)}
                                                className="w-16 text-right text-sm border-b border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none dark:text-white"
                                            />
                                        </div>
                                        <span className="font-semibold text-sm text-gray-800 dark:text-white">Rs{(item.unitPrice * item.quantity).toFixed(0)}</span>
                                    </div>
                                </div>
                            ))}
                            {newSale.items.length === 0 && (
                                <div className="text-center py-10 text-gray-400 italic">
                                    <ShoppingCartIcon className="h-10 w-10 mx-auto mb-2 opacity-30" />
                                    Cart is empty
                                </div>
                            )}
                        </div>

                        {/* Summary & Checkout Section */}
                        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
                             <div className="space-y-2 mb-4">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                                    <span className="text-gray-900 dark:text-white font-medium">Rs{newSaleTotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-600 dark:text-gray-400">Discount</span>
                                    <input 
                                        type="number" 
                                        value={newSale.discount} 
                                        onChange={e => setNewSale({...newSale, discount: parseFloat(e.target.value) || 0})}
                                        className="w-20 text-right p-1 border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    />
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                     <span className="text-gray-600 dark:text-gray-400">Paid Amount</span>
                                     <input 
                                        type="number" 
                                        value={newSale.paidAmount} 
                                        onChange={e => setNewSale({...newSale, paidAmount: parseFloat(e.target.value) || 0})}
                                        className="w-20 text-right p-1 border border-gray-300 rounded text-blue-600 font-bold bg-blue-50 dark:bg-blue-900/20 dark:border-gray-600 dark:text-blue-400"
                                    />
                                </div>
                                
                                <div className="border-t border-dashed border-gray-300 dark:border-gray-600 my-2 pt-2">
                                     <div className="flex justify-between text-lg font-bold">
                                        <span className="text-gray-800 dark:text-white">Net Total</span>
                                        <span className="text-primary-600">Rs{netTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-xs mt-1">
                                        <span className="text-gray-500">Balance Due</span>
                                        <span className={`${balanceDue > 0.01 ? 'text-red-500 font-bold' : 'text-green-500'}`}>Rs{balanceDue.toFixed(2)}</span>
                                    </div>
                                </div>

                                <div className="mt-2">
                                    <textarea
                                        placeholder="Add note..."
                                        rows={1}
                                        value={newSale.notes}
                                        onChange={(e) => setNewSale({...newSale, notes: e.target.value})}
                                        className="w-full text-xs p-2 border border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white resize-none"
                                    />
                                </div>

                                <div className="flex gap-2 text-xs">
                                    <label className="flex items-center gap-1 cursor-pointer">
                                        <input 
                                            type="radio" 
                                            name="status" 
                                            checked={newSale.status === SaleStatus.COMPLETED} 
                                            onChange={() => setNewSale({...newSale, status: SaleStatus.COMPLETED})}
                                        />
                                        <span className="dark:text-gray-300">Completed</span>
                                    </label>
                                    <label className="flex items-center gap-1 cursor-pointer">
                                        <input 
                                            type="radio" 
                                            name="status" 
                                            checked={newSale.status === SaleStatus.PENDING} 
                                            onChange={() => setNewSale({...newSale, status: SaleStatus.PENDING})}
                                        />
                                        <span className="dark:text-gray-300">Pending</span>
                                    </label>
                                </div>
                             </div>

                             <button 
                                onClick={handleCheckout}
                                disabled={newSale.items.length === 0}
                                className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg shadow-md disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                             >
                                 {editingSaleId ? 'Update Sale' : 'Checkout'}
                             </button>
                        </div>
                    </div>

                    {/* Mobile Toggle Button */}
                    <div className="md:hidden absolute bottom-4 right-4 left-4 z-20">
                        {mobileView === 'products' ? (
                            <button onClick={() => setMobileView('cart')} className="w-full bg-primary-600 text-white p-3 rounded-full shadow-lg flex items-center justify-center font-bold">
                                <ShoppingCartIcon className="h-5 w-5 mr-2" /> 
                                View Cart ({newSale.items.length}) - Rs{newSaleTotal.toFixed(0)}
                            </button>
                        ) : (
                            <button onClick={() => setMobileView('products')} className="w-full bg-gray-800 text-white p-3 rounded-full shadow-lg">
                                Back to Products
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* HISTORY TAB */}
            {activeTab === 'history' && (
                <div className="flex-1 overflow-auto p-4 md:p-6 bg-gray-50 dark:bg-gray-900">
                    <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                         <div className="relative w-full md:w-64">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                            </span>
                            <input
                                type="text"
                                className="w-full py-2 pl-10 pr-4 text-gray-700 bg-white border border-gray-300 rounded-md dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
                                placeholder="Search by ID or Customer..."
                                value={historySearchTerm}
                                onChange={(e) => setHistorySearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-100 dark:bg-gray-700 dark:text-gray-400">
                                <tr>
                                    <th className="px-6 py-3">ID</th>
                                    <th className="px-6 py-3">Date</th>
                                    <th className="px-6 py-3">Customer</th>
                                    <th className="px-6 py-3 text-right">Total</th>
                                    <th className="px-6 py-3 text-right">Paid</th>
                                    <th className="px-6 py-3 text-right">Balance</th>
                                    <th className="px-6 py-3 text-center">Status</th>
                                    <th className="px-6 py-3 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredHistory.map(sale => {
                                    const cust = customers.find(c => c.id === sale.customerId);
                                    const total = sale.total - (sale.discount || 0);
                                    const balance = total - (sale.paidAmount || 0);
                                    
                                    return (
                                        <tr key={sale.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                                            <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">#{sale.id}</td>
                                            <td className="px-6 py-4">{new Date(sale.date).toLocaleDateString()}</td>
                                            <td className="px-6 py-4">{cust?.name || 'Walk-in'}</td>
                                            <td className="px-6 py-4 text-right">Rs{total.toFixed(2)}</td>
                                            <td className="px-6 py-4 text-right text-blue-600 font-medium">Rs{(sale.paidAmount || 0).toFixed(2)}</td>
                                            <td className={`px-6 py-4 text-right font-bold ${balance > 0.01 ? 'text-red-500' : 'text-gray-400'}`}>Rs{balance.toFixed(2)}</td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                                    sale.status === SaleStatus.COMPLETED ? 'bg-green-100 text-green-800' :
                                                    sale.status === SaleStatus.PENDING ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-red-100 text-red-800'
                                                }`}>
                                                    {sale.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex justify-center space-x-2">
                                                    <button 
                                                        onClick={() => { setCompletedSale(sale); setQuickPayment(sale.paidAmount?.toString() || '0'); setQuickStatus(sale.status); setShowInvoice(true); }}
                                                        className="p-1 text-blue-600 hover:text-blue-800 dark:text-blue-400"
                                                        title="View Invoice"
                                                    >
                                                        <EyeIcon className="h-5 w-5" />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleEditSale(sale)}
                                                        className="p-1 text-yellow-600 hover:text-yellow-800 dark:text-yellow-400"
                                                        title="Edit Sale"
                                                    >
                                                        <PencilIcon className="h-5 w-5" />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDeleteSale(sale)}
                                                        className="p-1 text-red-600 hover:text-red-800 dark:text-red-400"
                                                        title="Delete Sale"
                                                    >
                                                        <TrashIcon className="h-5 w-5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filteredHistory.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-8 text-center text-gray-500">No sales history found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Invoice Modal */}
            {showInvoice && completedSale && (
                <Modal title={`Invoice #${completedSale.id}`} onClose={() => setShowInvoice(false)} maxWidth="max-w-4xl">
                    <div ref={invoiceRef} id="invoice-content-area" className="flex flex-col h-full bg-white text-gray-800">
                        <div className="flex-1 overflow-auto bg-gray-100 p-4 rounded border dark:border-gray-700">
                            <Invoice 
                                sale={completedSale} 
                                customer={customers.find(c => c.id === completedSale.customerId)} 
                                products={products}
                            />
                        </div>
                        
                        {/* Audit Log Display */}
                         {completedSale.logs && completedSale.logs.length > 0 && (
                            <div className="mt-4 p-4 bg-gray-50 rounded border border-gray-200">
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Audit Trail</h4>
                                <div className="space-y-1 max-h-32 overflow-y-auto">
                                    {completedSale.logs.map((log, idx) => (
                                        <p key={idx} className="text-xs text-gray-600">
                                            <span className="font-mono">{new Date(log.date).toLocaleString()}</span> - 
                                            <span className="font-semibold text-blue-600"> {log.user}</span>: 
                                            {log.action} - {log.details}
                                        </p>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="mt-6 border-t pt-4 flex flex-col md:flex-row gap-4 items-center justify-between bg-white">
                            {/* Quick Update Controls */}
                            <div className="flex flex-col gap-3 w-full md:w-auto p-4 bg-gray-50 rounded border border-gray-200">
                                 {(() => {
                                    const totalAmount = completedSale.total - (completedSale.discount || 0);
                                    const paidAlready = completedSale.paidAmount || 0;
                                    const currentDue = totalAmount - paidAlready;
                                    
                                    const cust = customers.find(c => c.id === completedSale.customerId);
                                    let totalReceivable = 0;
                                    if (cust) {
                                        const otherDue = sales.filter(s => s.customerId === cust.id && s.id !== completedSale.id && s.status !== SaleStatus.CANCELLED).reduce((acc, s) => acc + ((s.total - (s.discount||0)) - (s.paidAmount||0)), 0);
                                        totalReceivable = otherDue + currentDue;
                                    }

                                    return (
                                     <div className="flex flex-col gap-1 mb-2">
                                        <h4 className="text-xs font-bold text-gray-500 uppercase mb-1">Payment Summary</h4>
                                         <div className="flex flex-wrap items-center gap-2 text-xs">
                                             <div className="bg-white px-3 py-2 rounded border border-gray-200 shadow-sm flex flex-col min-w-[80px]">
                                                 <span className="text-[10px] text-gray-500 uppercase tracking-wider">Invoice Total</span>
                                                 <span className="font-bold text-gray-900">Rs{totalAmount.toFixed(2)}</span>
                                             </div>
                                             <div className="bg-white px-3 py-2 rounded border border-gray-200 shadow-sm flex flex-col min-w-[80px]">
                                                 <span className="text-[10px] text-gray-500 uppercase tracking-wider">Balance Due</span>
                                                 <span className={`font-bold ${currentDue > 0.01 ? 'text-red-600' : 'text-green-600'}`}>
                                                     Rs{currentDue.toFixed(2)}
                                                 </span>
                                             </div>
                                             {cust && (
                                                <div className={`px-3 py-2 rounded border shadow-sm flex flex-col min-w-[100px] ${totalReceivable > 0.01 ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'}`}>
                                                    <span className={`text-[10px] uppercase tracking-wider ${totalReceivable > 0.01 ? 'text-red-500' : 'text-green-700'}`}>Total Receivable</span>
                                                    <span className={`font-bold ${totalReceivable > 0.01 ? 'text-red-700' : 'text-green-700'}`}>Rs{totalReceivable.toFixed(2)}</span>
                                                </div>
                                             )}
                                         </div>
                                     </div>
                                    );
                                })()}
                                
                                <div className="flex flex-wrap items-end gap-2">
                                     <div>
                                        <label className="text-xs block text-blue-600 font-bold mb-1">Paid Amount</label>
                                        <div className="relative">
                                             <span className="absolute left-2 top-1.5 text-blue-600 text-xs font-bold">Rs</span>
                                             <input 
                                                type="number" 
                                                className="border border-blue-200 rounded p-1 pl-6 w-24 text-sm font-bold text-blue-600 bg-blue-50 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                                                value={quickPayment}
                                                onChange={(e) => setQuickPayment(e.target.value)}
                                            />
                                        </div>
                                     </div>
                                     <div>
                                        <label className="text-xs block text-gray-600 mb-1">Status</label>
                                        <select 
                                            className="border rounded p-1 text-sm w-28 focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                                            value={quickStatus}
                                            onChange={(e) => setQuickStatus(e.target.value as SaleStatus)}
                                        >
                                            <option value={SaleStatus.COMPLETED}>Completed</option>
                                            <option value={SaleStatus.PENDING}>Pending</option>
                                            <option value={SaleStatus.CANCELLED}>Cancelled</option>
                                        </select>
                                     </div>
                                     <button 
                                        onClick={handleUpdateInvoice}
                                        className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 h-8 shadow-sm"
                                     >
                                        Update
                                     </button>
                                 </div>
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex gap-2">
                                <button onClick={handleDownloadPdf} className="flex items-center px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-700">
                                    <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
                                    PDF
                                </button>
                                <button onClick={() => {
                                    const printContent = document.getElementById('invoice-content-area');
                                    window.print();
                                }} className="flex items-center px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700">
                                    <PrinterIcon className="h-4 w-4 mr-2" />
                                    Print
                                </button>
                            </div>
                        </div>
                    </div>
                </Modal>
            )}

            {isCustomItemModalOpen && (
                <Modal title="Add Custom Item" onClose={() => setIsCustomItemModalOpen(false)}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Item Name</label>
                            <input 
                                type="text" 
                                className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                placeholder="e.g. Service Charge, Repair"
                                value={customItemDetails.name}
                                onChange={e => setCustomItemDetails({...customItemDetails, name: e.target.value})}
                                autoFocus
                            />
                        </div>
                         <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Price (Sold At)</label>
                                <input 
                                    type="number" 
                                    className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    placeholder="0.00"
                                    value={customItemDetails.price}
                                    onChange={e => setCustomItemDetails({...customItemDetails, price: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cost (Your Cost)</label>
                                <input 
                                    type="number" 
                                    className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    placeholder="0.00"
                                    value={customItemDetails.cost}
                                    onChange={e => setCustomItemDetails({...customItemDetails, cost: e.target.value})}
                                />
                            </div>
                         </div>
                         <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Quantity</label>
                            <input 
                                type="number" 
                                className="w-full mt-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                value={customItemDetails.quantity}
                                onChange={e => setCustomItemDetails({...customItemDetails, quantity: e.target.value})}
                            />
                        </div>
                        <div className="flex justify-end gap-2 mt-4">
                            <button onClick={() => setIsCustomItemModalOpen(false)} className="px-4 py-2 bg-gray-200 rounded dark:bg-gray-600 dark:text-white">Cancel</button>
                            <button onClick={handleAddCustomItem} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700">Add Item</button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Hidden Container for PDF Generation */}
            {completedSale && (
                <div id="invoice-pdf-hidden" className="fixed top-0 left-[-10000px] w-[210mm] bg-white text-black">
                     <Invoice 
                        sale={completedSale} 
                        customer={customers.find(c => c.id === completedSale.customerId)} 
                        products={products}
                    />
                </div>
            )}
        </div>
    );
};

export default Sales;
