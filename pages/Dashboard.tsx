
import React, { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { HomeIcon, ArchiveBoxIcon, ShoppingCartIcon, UsersIcon, CurrencyDollarIcon } from '@heroicons/react/24/outline';

const DashboardCard = ({ title, value, icon, color, change }: { title: string, value: string | number, icon: React.ElementType, color: string, change?: string }) => {
    const Icon = icon;
    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md flex items-center justify-between">
            <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
                <p className="text-3xl font-bold text-gray-800 dark:text-white">{value}</p>
                 {change && <p className="text-sm text-green-500 mt-1">{change}</p>}
            </div>
            <div className={`p-3 rounded-full ${color}`}>
                <Icon className="h-7 w-7 text-white" />
            </div>
        </div>
    )
};


const Dashboard: React.FC = () => {
  const { sales, products, customers } = useAppContext();

  const totalRevenue = useMemo(() => sales.reduce((acc, sale) => acc + (sale.total - (sale.discount || 0)), 0), [sales]);
  const totalProfit = useMemo(() => sales.reduce((acc, sale) => acc + sale.profit, 0), [sales]);
  
  const totalSales = sales.length;
  const totalProducts = products.length;
  const totalCustomers = customers.length;
  
  const recentSales = useMemo(() => {
    return [...sales]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [sales]);

  const salesDataForChart = useMemo(() => {
    const monthlySales: { [key: string]: { revenue: number, profit: number } } = {};
    sales.forEach(sale => {
      const month = new Date(sale.date).toLocaleString('default', { month: 'short', year: '2-digit' });
      if (!monthlySales[month]) {
        monthlySales[month] = { revenue: 0, profit: 0 };
      }
      monthlySales[month].revenue += (sale.total - (sale.discount || 0));
      monthlySales[month].profit += sale.profit;
    });

    return Object.keys(monthlySales).map(month => ({
      name: month,
      Revenue: monthlySales[month].revenue,
      Profit: monthlySales[month].profit,
    })).reverse();
  }, [sales]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          <DashboardCard title="Total Revenue" value={`Rs${totalRevenue.toLocaleString('en-US', {minimumFractionDigits: 0})}`} icon={CurrencyDollarIcon} color="bg-green-500" />
          <DashboardCard title="Total Profit" value={`Rs${totalProfit.toLocaleString('en-US', {minimumFractionDigits: 0})}`} icon={CurrencyDollarIcon} color="bg-blue-500" />
          <DashboardCard title="Total Sales" value={totalSales} icon={ShoppingCartIcon} color="bg-yellow-500" />
          <DashboardCard title="Total Products" value={totalProducts} icon={ArchiveBoxIcon} color="bg-purple-500" />
          <DashboardCard title="Total Customers" value={totalCustomers} icon={UsersIcon} color="bg-indigo-500" />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Monthly Sales Performance</h3>
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={salesDataForChart}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128, 128, 128, 0.2)" />
                    <XAxis dataKey="name" tick={{ fill: '#a0aec0' }}/>
                    <YAxis tick={{ fill: '#a0aec0' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#2d3748', border: 'none' }} cursor={{fill: 'rgba(128, 128, 128, 0.1)'}} />
                    <Legend />
                    <Bar dataKey="Revenue" fill="#4299e1" />
                    <Bar dataKey="Profit" fill="#48bb78" />
                </BarChart>
            </ResponsiveContainer>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md flex-1">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Recent Sales</h3>
            <div className="space-y-4">
                {recentSales.map(sale => {
                    const customer = customers.find(c => c.id === sale.customerId);
                    const finalTotal = sale.total - (sale.discount || 0);
                    return (
                        <div key={sale.id} className="flex justify-between items-center border-b dark:border-gray-700 pb-2 last:border-0 last:pb-0">
                            <div>
                                <p className="font-medium text-gray-800 dark:text-white text-sm">{customer?.name || 'Unknown Customer'}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Sale #{sale.id}</p>
                            </div>
                            <p className="font-semibold text-green-500 text-sm">Rs{finalTotal.toFixed(2)}</p>
                        </div>
                    )
                })}
                {recentSales.length === 0 && <p className="text-sm text-gray-500">No sales yet.</p>}
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
