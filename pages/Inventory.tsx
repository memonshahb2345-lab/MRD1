
import React, { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Product } from '../types';
import Modal from '../components/Modal';
import { downloadJson } from '../utils';
import { PencilIcon, TrashIcon, PlusIcon, ExclamationTriangleIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, CheckCircleIcon, PhotoIcon, XMarkIcon, ChevronUpIcon, ChevronDownIcon, DocumentArrowDownIcon } from '@heroicons/react/24/outline';

const Inventory: React.FC = () => {
  const { products, setProducts, logActivity } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [notification, setNotification] = useState<{message: string, type: 'success'|'error'} | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Product | 'profit' | 'margin'; direction: 'ascending' | 'descending' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
      const uniqueCategories = Array.from(new Set(products.map(p => p.category).filter(c => c && c.trim() !== '')));
      return ['All', ...uniqueCategories.sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const lowerTerm = searchTerm.toLowerCase();
      const matchesSearch = p.name.toLowerCase().includes(lowerTerm) ||
                            p.sku.toLowerCase().includes(lowerTerm) ||
                            p.category.toLowerCase().includes(lowerTerm);
      
      const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, categoryFilter]);

  const sortedProducts = useMemo(() => {
    let sortableItems = [...filteredProducts];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aValue: any;
        let bValue: any;

        if (sortConfig.key === 'profit') {
            aValue = a.sellingPrice - a.purchasePrice;
            bValue = b.sellingPrice - b.purchasePrice;
        } else if (sortConfig.key === 'margin') {
            const aProfit = a.sellingPrice - a.purchasePrice;
            aValue = a.sellingPrice > 0 ? (aProfit / a.sellingPrice) * 100 : 0;
            const bProfit = b.sellingPrice - b.purchasePrice;
            bValue = b.sellingPrice > 0 ? (bProfit / b.sellingPrice) * 100 : 0;
        } else {
            aValue = a[sortConfig.key as keyof Product];
            bValue = b[sortConfig.key as keyof Product];
        }

        if (typeof aValue === 'string') {
            aValue = aValue.toLowerCase();
            bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredProducts, sortConfig]);

  const handleSort = (key: keyof Product | 'profit' | 'margin') => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const showNotification = (message: string, type: 'success'|'error' = 'success') => {
      setNotification({ message, type });
      setTimeout(() => setNotification(null), 3000);
  };

  const handleOpenModal = (product?: Product) => {
    if (product) {
        setEditingProduct({ ...product, image: product.image || '' });
    } else {
        setEditingProduct({ 
            id: 0, 
            name: '', 
            sku: '', 
            category: '', 
            stock: '', 
            purchasePrice: '', 
            sellingPrice: '',
            image: ''
        });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if (file.size > 500000) { // 500KB limit
              showNotification('Image size too large. Max 500KB.', 'error');
              return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
              if (editingProduct) {
                setEditingProduct({ ...editingProduct, image: reader.result as string });
              }
          };
          reader.readAsDataURL(file);
      }
  };

  const handleSaveProduct = () => {
    if (!editingProduct) return;
    
    const productToSave: Product = {
        id: editingProduct.id,
        name: editingProduct.name,
        sku: editingProduct.sku,
        category: editingProduct.category,
        stock: Number(editingProduct.stock) || 0,
        purchasePrice: Number(editingProduct.purchasePrice) || 0,
        sellingPrice: Number(editingProduct.sellingPrice) || 0,
        image: editingProduct.image || undefined
    };

    if (productToSave.id === 0) {
      const newProduct = { ...productToSave, id: Date.now() };
      setProducts([...products, newProduct]);
      logActivity('Inventory', 'Created', `Added new product: ${newProduct.name}`);
      setSearchTerm('');
      showNotification('Product added successfully');
    } else {
      setProducts(products.map(p => p.id === productToSave.id ? productToSave : p));
      logActivity('Inventory', 'Updated', `Updated product: ${productToSave.name}`);
      showNotification('Product updated successfully');
    }
    handleCloseModal();
  };

  const handleDeleteProduct = () => {
    if (!productToDelete) return;
    setProducts(products.filter(p => p.id !== productToDelete.id));
    logActivity('Inventory', 'Deleted', `Deleted product: ${productToDelete.name}`);
    setProductToDelete(null);
    showNotification('Product deleted successfully');
  };

  const handleExport = () => {
      if (products.length === 0) {
          showNotification('No products to export', 'error');
          return;
      }
      downloadJson(products, `inventory-backup-${new Date().toISOString().split('T')[0]}.json`);
      showNotification('Inventory exported successfully');
  };

  const handlePdfExport = () => {
      const element = document.getElementById('inventory-pdf-report');
      if (!element) return;

      const opt = {
          margin: [10, 10, 10, 10],
          filename: `inventory-list-${new Date().toISOString().split('T')[0]}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
          pagebreak: { mode: 'avoid-all' }
      };

      const html2pdf = (window as any).html2pdf;

      if (html2pdf) {
           html2pdf().set(opt).from(element).save();
           showNotification('Inventory PDF generated successfully');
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
                  // Validate basic structure of first item
                  if (data.length > 0 && (!data[0].name || data[0].stock === undefined)) {
                       showNotification('Invalid format. Expected list of products.', 'error');
                       return;
                  }
                  
                  // Replace current products
                  setProducts(data);
                  logActivity('Inventory', 'Import', 'Imported inventory from JSON file');
                  showNotification('Inventory restored successfully');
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

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { text: 'Out of Stock', color: 'text-red-500', icon: <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-1 inline" /> };
    if (stock <= 10) return { text: 'Low Stock', color: 'text-yellow-500', icon: <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 mr-1 inline" /> };
    return { text: 'In Stock', color: 'text-green-500', icon: null };
  };

  const SortIcon = ({ column }: { column: string }) => {
      if (sortConfig?.key !== column) return <span className="w-4 h-4 ml-1 inline-block"></span>;
      return sortConfig.direction === 'ascending' 
        ? <ChevronUpIcon className="h-4 w-4 ml-1 inline-block text-primary-600" />
        : <ChevronDownIcon className="h-4 w-4 ml-1 inline-block text-primary-600" />;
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
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white">Product Inventory</h2>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <input 
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="flex-grow md:flex-grow-0 px-3 py-2 text-gray-900 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white w-full md:w-64"
            />
            
            <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-gray-900 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white w-full md:w-auto"
            >
                {categories.map(cat => (
                    <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
                ))}
            </select>
            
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
                    title="Import Inventory (JSON)"
                >
                    <ArrowUpTrayIcon className="h-5 w-5" />
                </button>
                <button 
                    onClick={handleExport} 
                    className="p-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md dark:text-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
                    title="Export Inventory (JSON)"
                >
                    <ArrowDownTrayIcon className="h-5 w-5" />
                </button>
                <button 
                    onClick={handlePdfExport} 
                    className="p-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md dark:text-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
                    title="Export Inventory (PDF)"
                >
                    <DocumentArrowDownIcon className="h-5 w-5" />
                </button>
            </div>

            <button onClick={() => handleOpenModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 whitespace-nowrap">
              <PlusIcon className="h-5 w-5 mr-2" />
              Add Product
            </button>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
            <tr>
              <th scope="col" className="px-6 py-3">Image</th>
              <th scope="col" className="px-6 py-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('name')}>
                <div className="flex items-center">
                    Product Name
                    <SortIcon column="name" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('sku')}>
                <div className="flex items-center">
                    SKU
                    <SortIcon column="sku" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('category')}>
                <div className="flex items-center">
                    Category
                    <SortIcon column="category" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('stock')}>
                <div className="flex items-center justify-end">
                    Stock
                    <SortIcon column="stock" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('purchasePrice')}>
                <div className="flex items-center justify-end">
                    Purchase Price
                    <SortIcon column="purchasePrice" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('sellingPrice')}>
                <div className="flex items-center justify-end">
                    Selling Price
                    <SortIcon column="sellingPrice" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('profit')}>
                <div className="flex items-center justify-end">
                    Profit
                    <SortIcon column="profit" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('margin')}>
                <div className="flex items-center justify-end">
                    Margin (%)
                    <SortIcon column="margin" />
                </div>
              </th>
              <th scope="col" className="px-6 py-3 text-center">Status</th>
              <th scope="col" className="px-6 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedProducts.map(product => {
              const profit = product.sellingPrice - product.purchasePrice;
              const profitMargin = product.sellingPrice > 0 ? (profit / product.sellingPrice) * 100 : 0;
              const status = getStockStatus(product.stock);
              return (
              <tr key={product.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                <td className="px-6 py-4">
                    {product.image ? (
                        <img src={product.image} alt={product.name} className="h-10 w-10 object-cover rounded-md border dark:border-gray-600" />
                    ) : (
                        <div className="h-10 w-10 rounded-md bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 flex items-center justify-center">
                             <PhotoIcon className="h-5 w-5 text-gray-400" />
                        </div>
                    )}
                </td>
                <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white">
                    {product.name}
                    {product.stock === 0 && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                            Out
                        </span>
                    )}
                    {product.stock > 0 && product.stock <= 10 && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                            Low
                        </span>
                    )}
                </th>
                <td className="px-6 py-4">{product.sku}</td>
                <td className="px-6 py-4">{product.category}</td>
                <td className="px-6 py-4 text-right">{product.stock}</td>
                <td className="px-6 py-4 text-right">Rs{product.purchasePrice.toFixed(2)}</td>
                <td className="px-6 py-4 text-right">Rs{product.sellingPrice.toFixed(2)}</td>
                <td className={`px-6 py-4 text-right font-semibold ${profit > 0 ? 'text-green-500' : 'text-red-500'}`}>
                    Rs{profit.toFixed(2)}
                </td>
                 <td 
                  className={`px-6 py-4 text-right font-semibold ${profit > 0 ? 'text-green-500' : 'text-red-500'}`}
                  title={profit < 0 ? 'This product is being sold at a loss.' : `Profit Margin: ${profitMargin.toFixed(1)}%`}
                >
                    {profitMargin.toFixed(1)}%
                </td>
                <td className={`px-6 py-4 text-center font-medium ${status.color}`}>
                  {status.icon}{status.text}
                </td>
                <td className="px-6 py-4 text-center">
                  <button onClick={() => handleOpenModal(product)} className="text-primary-600 hover:text-primary-800 dark:text-primary-500 dark:hover:text-primary-300 mr-4"><PencilIcon className="h-5 w-5" /></button>
                  <button onClick={() => setProductToDelete(product)} className="text-red-600 hover:text-red-800 dark:text-red-500 dark:hover:text-red-300"><TrashIcon className="h-5 w-5" /></button>
                </td>
              </tr>
            )})}
            {sortedProducts.length === 0 && (
                <tr>
                    <td colSpan={11} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                        No products found.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && editingProduct && (
        <Modal title={editingProduct.id === 0 ? 'Add Product' : 'Edit Product'} onClose={handleCloseModal}>
          <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product Image</label>
                <div className="flex items-center gap-4">
                    {editingProduct.image ? (
                        <div className="relative h-16 w-16 shrink-0">
                            <img src={editingProduct.image} alt="Preview" className="h-16 w-16 object-cover rounded-md border dark:border-gray-600" />
                            <button 
                                onClick={() => setEditingProduct({...editingProduct, image: ''})}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-sm"
                            >
                                <XMarkIcon className="h-3 w-3" />
                            </button>
                        </div>
                    ) : (
                        <div className="h-16 w-16 shrink-0 rounded-md border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center text-gray-400 bg-gray-50 dark:bg-gray-700">
                            <PhotoIcon className="h-8 w-8" />
                        </div>
                    )}
                    <div className="flex-1">
                        <input 
                            type="file" 
                            accept="image/*"
                            onChange={handleImageChange}
                            className="block w-full text-sm text-gray-500 dark:text-gray-400
                                file:mr-4 file:py-2 file:px-4
                                file:rounded-md file:border-0
                                file:text-sm file:font-semibold
                                file:bg-primary-50 file:text-primary-700
                                hover:file:bg-primary-100
                                dark:file:bg-gray-700 dark:file:text-gray-300
                            "
                        />
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">PNG, JPG up to 500KB</p>
                    </div>
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product Name</label>
                <input type="text" placeholder="e.g. Laptop Pro" value={editingProduct.name} onChange={e => setEditingProduct({...editingProduct, name: e.target.value})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" autoFocus />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">SKU</label>
                    <input type="text" placeholder="e.g. LP-001" value={editingProduct.sku} onChange={e => setEditingProduct({...editingProduct, sku: e.target.value})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                    <input type="text" placeholder="e.g. Electronics" value={editingProduct.category} onChange={e => setEditingProduct({...editingProduct, category: e.target.value})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Stock</label>
                <input 
                    type="number" 
                    min="0"
                    placeholder="0" 
                    value={editingProduct.stock} 
                    onChange={e => setEditingProduct({...editingProduct, stock: e.target.value })} 
                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" 
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Purchase Price (Rs)</label>
                    <input 
                        type="number" 
                        min="0"
                        step="any"
                        placeholder="0.00" 
                        value={editingProduct.purchasePrice} 
                        onChange={e => setEditingProduct({...editingProduct, purchasePrice: e.target.value })} 
                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" 
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Selling Price (Rs)</label>
                    <input 
                        type="number" 
                        min="0"
                        step="any"
                        placeholder="0.00" 
                        value={editingProduct.sellingPrice} 
                        onChange={e => setEditingProduct({...editingProduct, sellingPrice: e.target.value })} 
                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" 
                    />
                </div>
            </div>
            <div className="flex justify-end space-x-2 mt-4 pt-4 border-t dark:border-gray-700">
              <button onClick={handleCloseModal} className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
              <button onClick={handleSaveProduct} className="px-4 py-2 text-white bg-primary-600 rounded-md hover:bg-primary-700">Save</button>
            </div>
          </div>
        </Modal>
      )}

      {productToDelete && (
        <Modal title="Confirm Deletion" onClose={() => setProductToDelete(null)}>
            <p>Are you sure you want to delete the product "{productToDelete.name}"?</p>
            <div className="flex justify-end space-x-2 mt-4">
              <button onClick={() => setProductToDelete(null)} className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
              <button onClick={handleDeleteProduct} className="px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700">Delete</button>
            </div>
        </Modal>
      )}

      {/* Off-screen Container for PDF Generation */}
       <div id="inventory-pdf-report" className="fixed top-0 left-[-10000px] w-[297mm] bg-white p-8 text-black">
          <div className="text-center mb-6">
                <h1 className="text-2xl font-bold uppercase">Inventory Report</h1>
                <p className="text-sm text-gray-600">Generated on: {new Date().toLocaleString()}</p>
          </div>
          <table className="w-full text-xs text-left border-collapse">
              <thead>
                  <tr className="bg-gray-100 border-b border-gray-300">
                    <th className="p-2 border border-gray-300 font-bold text-gray-800">Name</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800">SKU</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800">Category</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800 text-right">Stock</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800 text-right">Purchase Price</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800 text-right">Selling Price</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800 text-right">Profit</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800 text-right">Margin</th>
                    <th className="p-2 border border-gray-300 font-bold text-gray-800 text-center">Status</th>
                  </tr>
              </thead>
              <tbody>
                {sortedProducts.map(p => {
                   const profit = p.sellingPrice - p.purchasePrice;
                   const margin = p.sellingPrice > 0 ? (profit / p.sellingPrice) * 100 : 0;
                   return (
                       <tr key={p.id} className="border-b border-gray-200">
                           <td className="p-2 border border-gray-200 font-medium">{p.name}</td>
                           <td className="p-2 border border-gray-200">{p.sku}</td>
                           <td className="p-2 border border-gray-200">{p.category}</td>
                           <td className="p-2 border border-gray-200 text-right">{p.stock}</td>
                           <td className="p-2 border border-gray-200 text-right">{p.purchasePrice.toFixed(2)}</td>
                           <td className="p-2 border border-gray-200 text-right">{p.sellingPrice.toFixed(2)}</td>
                           <td className="p-2 border border-gray-200 text-right">{profit.toFixed(2)}</td>
                           <td className="p-2 border border-gray-200 text-right">{margin.toFixed(1)}%</td>
                           <td className="p-2 border border-gray-200 text-center">{p.stock === 0 ? 'Out' : (p.stock <= 10 ? 'Low' : 'OK')}</td>
                       </tr>
                   )
                })}
              </tbody>
          </table>
       </div>

    </div>
  );
};

export default Inventory;
