

import React, { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Product } from '../types';

const Reports: React.FC = () => {
    const { sales, products } = useAppContext();

    const reportData = useMemo(() => {
        const monthlyData: { [key: string]: { revenue: number, cost: number, profit: number } } = {};

        sales.forEach(sale => {
            const month = new Date(sale.date).toLocaleString('default', { month: 'short', year: 'numeric' });
            if (!monthlyData[month]) {
                monthlyData[month] = { revenue: 0, cost: 0, profit: 0 };
            }
            monthlyData[month].revenue += (sale.total - (sale.discount || 0));
            monthlyData[month].cost += sale.totalCost;
            monthlyData[month].profit += sale.profit;
        });

        const sortedMonths = Object.keys(monthlyData).sort((a,b) => new Date(a).getTime() - new Date(b).getTime());

        return sortedMonths.map(month => ({
            name: month,
            Revenue: monthlyData[month].revenue,
            Cost: monthlyData[month].cost,
            Profit: monthlyData[month].profit,
        }));
    }, [sales]);

    const overallStats = useMemo(() => {
        const totalRevenue = sales.reduce((sum, s) => sum + (s.total - (s.discount || 0)), 0);
        const totalCost = sales.reduce((sum, s) => sum + s.totalCost, 0);
        const totalProfit = totalRevenue - totalCost;
        const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
        return { totalRevenue, totalCost, totalProfit, profitMargin };
    }, [sales]);

    const topSellingProducts = useMemo(() => {
        const productSales: { [key: number]: { product: Product, quantity: number, revenue: number } } = {};
        sales.forEach(sale => {
            sale.items.forEach(item => {
                if (!productSales[item.productId]) {
                    const product = products.find(p => p.id === item.productId);
                    if (product) {
                        productSales[item.productId] = { product, quantity: 0, revenue: 0 };
                    }
                }
                if (productSales[item.productId]) {
                    productSales[item.productId].quantity += item.quantity;
                    productSales[item.productId].revenue += item.quantity * item.unitPrice;
                }
            });
        });
        return Object.values(productSales)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5);
    }, [sales, products]);


    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Revenue</h3>
                    <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">Rs{overallStats.totalRevenue.toFixed(2)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Cost of Goods</h3>
                    <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">Rs{overallStats.totalCost.toFixed(2)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Gross Profit</h3>
                    <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">Rs{overallStats.totalProfit.toFixed(2)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Profit Margin</h3>
                    <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">{overallStats.profitMargin.toFixed(2)}%</p>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Monthly Profit/Loss</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={reportData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128, 128, 128, 0.2)" />
                        <XAxis dataKey="name" tick={{ fill: '#a0aec0' }}/>
                        <YAxis tick={{ fill: '#a0aec0' }}/>
                        <Tooltip contentStyle={{ backgroundColor: '#2d3748', border: 'none' }} cursor={{fill: 'rgba(128, 128, 128, 0.1)'}}/>
                        <Legend />
                        <Bar dataKey="Revenue" fill="#4299e1" />
                        <Bar dataKey="Cost" fill="#f56565" />
                        <Bar dataKey="Profit" fill="#48bb78" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Profit Trend</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={reportData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128, 128, 128, 0.2)" />
                            <XAxis dataKey="name" tick={{ fill: '#a0aec0' }}/>
                            <YAxis tick={{ fill: '#a0aec0' }} />
                            <Tooltip contentStyle={{ backgroundColor: '#2d3748', border: 'none' }} cursor={{fill: 'rgba(128, 128, 128, 0.1)'}}/>
                            <Legend />
                            <Line type="monotone" dataKey="Profit" stroke="#48bb78" strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Top 5 Selling Products (by Revenue)</h3>
                    <div className="overflow-x-auto">
                         <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                           <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                             <tr>
                               <th scope="col" className="px-4 py-2">Product</th>
                               <th scope="col" className="px-4 py-2 text-right">Quantity Sold</th>
                               <th scope="col" className="px-4 py-2 text-right">Total Revenue</th>
                             </tr>
                           </thead>
                           <tbody>
                           {topSellingProducts.map(item => (
                               <tr key={item.product.id} className="border-b dark:border-gray-700">
                                   <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">{item.product.name}</td>
                                   <td className="px-4 py-2 text-right">{item.quantity}</td>
                                   <td className="px-4 py-2 text-right font-semibold text-green-500">Rs{item.revenue.toFixed(2)}</td>
                               </tr>
                           ))}
                           </tbody>
                         </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Reports;