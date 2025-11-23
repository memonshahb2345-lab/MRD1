
import React from 'react';
import { Sale, Customer, Product, SaleStatus } from '../types';
import { useAppContext } from '../context/AppContext';

interface InvoiceProps {
  sale: Sale;
  customer: Customer | undefined;
  products: Product[];
}

const Invoice: React.FC<InvoiceProps> = ({ sale, customer, products }) => {
  const { sales } = useAppContext();

  const grossTotal = sale.total;
  const discount = sale.discount || 0;
  const netTotal = grossTotal - discount;
  const paidAmount = sale.paidAmount || 0;
  const currentDue = netTotal - paidAmount;

  // Calculate Customer Balances
  let previousBalance = 0;
  let totalReceivable = currentDue;

  if (customer) {
      // Sum all *other* sales for this customer that are not cancelled
      const otherSales = sales.filter(s => 
          s.customerId === customer.id && 
          s.status !== SaleStatus.CANCELLED && 
          s.id !== sale.id
      );
      
      previousBalance = otherSales.reduce((sum, s) => {
          const sTotal = s.total - (s.discount || 0);
          const sPaid = s.paidAmount || 0;
          return sum + (sTotal - sPaid);
      }, 0);

      totalReceivable = previousBalance + currentDue;
  }
  
  // Helper to get item name safely
  const getItemName = (item: any) => {
      if (item.name) return item.name;
      const prod = products.find(p => p.id === item.productId);
      return prod ? prod.name : 'Unknown Item';
  };

  return (
    <div className="p-8 bg-white text-black font-sans w-full mx-auto border border-gray-200 shadow-sm print:shadow-none print:border-none print:p-0 relative overflow-hidden text-sm">
        
        {/* Cancelled Watermark */}
        {sale.status === SaleStatus.CANCELLED && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                <div className="border-8 border-red-500 text-red-500 opacity-20 text-[6rem] font-black transform -rotate-45 p-10 uppercase tracking-widest select-none">
                    CANCELLED
                </div>
            </div>
        )}

        {/* --- Header --- */}
        <div className="flex justify-between items-start border-b-2 border-gray-800 pb-6 mb-6">
            <div>
                <h1 className="text-4xl font-extrabold tracking-tight uppercase text-gray-900">Receipt</h1>
                <p className="text-gray-500 mt-1">#{sale.id}</p>
            </div>
            <div className="text-right">
                <h2 className="text-xl font-bold text-gray-900">MRD Inc.</h2>
                <div className="text-gray-600 text-xs mt-1 space-y-0.5">
                    <p>Pakistan Karachi Ramswammi</p>
                    <p>Near Rajkot Memon Hospital</p>
                    <p>support@mrd.com</p>
                </div>
            </div>
        </div>

        {/* --- Customer & Meta Info --- */}
        <div className="flex justify-between gap-8 mb-8">
            <div className="flex-1">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Bill To</h3>
                {customer ? (
                    <div className="text-gray-900">
                        <p className="font-bold text-lg">{customer.name}</p>
                        <p className="text-sm">{customer.phone}</p>
                    </div>
                ) : (
                    <p className="font-bold text-lg text-gray-900">Walk-in Customer</p>
                )}
            </div>
            
            <div className="flex-1 flex justify-end">
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-right">
                    <div>
                        <span className="block text-xs font-bold text-gray-400 uppercase">Date</span>
                        <span className="font-medium text-gray-900">{new Date(sale.date).toLocaleDateString()}</span>
                    </div>
                    <div>
                        <span className="block text-xs font-bold text-gray-400 uppercase">Status</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium uppercase ${
                            sale.status === SaleStatus.COMPLETED ? 'bg-green-100 text-green-800' : 
                            sale.status === SaleStatus.CANCELLED ? 'bg-red-100 text-red-800' : 
                            'bg-yellow-100 text-yellow-800'
                        }`}>
                            {sale.status}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        {/* --- Items Table --- */}
        <div className="mb-8">
            <table className="w-full border-collapse">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="py-2 px-3 text-left text-xs font-bold text-gray-600 uppercase border-b border-gray-200">Description</th>
                        <th className="py-2 px-3 text-center text-xs font-bold text-gray-600 uppercase border-b border-gray-200 w-24">Qty</th>
                        <th className="py-2 px-3 text-right text-xs font-bold text-gray-600 uppercase border-b border-gray-200 w-32">Price</th>
                        <th className="py-2 px-3 text-right text-xs font-bold text-gray-600 uppercase border-b border-gray-200 w-32">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {sale.items.map((item, i) => (
                        <tr key={i} className="border-b border-gray-100">
                            <td className="py-3 px-3">
                                <p className="font-bold text-gray-900">{getItemName(item)}</p>
                                <p className="text-xs text-gray-500">SKU: {item.sku || 'N/A'}</p>
                            </td>
                            <td className="py-3 px-3 text-center text-gray-800">{item.quantity}</td>
                            <td className="py-3 px-3 text-right text-gray-800">Rs{item.unitPrice.toFixed(2)}</td>
                            <td className="py-3 px-3 text-right font-semibold text-gray-900">Rs{(item.quantity * item.unitPrice).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>

        {/* --- Summary Section --- */}
        <div className="flex flex-col md:flex-row gap-8">
            {/* Notes */}
            <div className="flex-1">
                {sale.notes && (
                    <div className="bg-gray-50 p-4 rounded border border-gray-100 text-xs text-gray-600">
                        <span className="font-bold uppercase text-gray-400 mb-1 block">Notes</span>
                        {sale.notes}
                    </div>
                )}
            </div>

            {/* Calculations */}
            <div className="w-full md:w-64 space-y-2">
                <div className="flex justify-between text-gray-600">
                    <span>Subtotal:</span>
                    <span>Rs{grossTotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                    <div className="flex justify-between text-gray-600">
                        <span>Discount:</span>
                        <span>-Rs{discount.toFixed(2)}</span>
                    </div>
                )}
                <div className="flex justify-between font-bold text-gray-900 border-t border-gray-200 pt-2">
                    <span>Net Total:</span>
                    <span>Rs{netTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-blue-600 border-b border-gray-200 pb-2">
                    <span>Paid:</span>
                    <span>Rs{paidAmount.toFixed(2)}</span>
                </div>

                {/* Receivable Section */}
                {customer && (
                    <div className="bg-red-50 p-2 rounded border border-red-100 mt-2 space-y-1">
                        <div className="flex justify-between text-gray-500 text-xs">
                            <span>Previous Balance:</span>
                            <span>Rs{previousBalance.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-gray-500 text-xs">
                            <span>Current Due:</span>
                            <span>Rs{currentDue.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between font-extrabold text-red-600 text-lg border-t border-red-200 pt-1 mt-1">
                            <span>Total Receivable:</span>
                            <span>Rs{totalReceivable.toFixed(2)}</span>
                        </div>
                    </div>
                )}
                
                {!customer && currentDue > 0 && (
                     <div className="flex justify-between font-bold text-red-600 border-t border-gray-200 pt-2">
                        <span>Balance Due:</span>
                        <span>Rs{currentDue.toFixed(2)}</span>
                    </div>
                )}
            </div>
        </div>
        
        <div className="mt-8 text-center text-xs text-gray-400">
            <p>Thank you for your business!</p>
        </div>
    </div>
  );
};

export default Invoice;
