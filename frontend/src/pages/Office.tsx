import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { financeService } from '../lib/api/services';
import type { FinanceData, PerformanceData } from '../types';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export function Office() {
  const [financeData, setFinanceData] = useState<FinanceData[]>([]);
  const [performanceData, setPerformanceData] = useState<PerformanceData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [finance, performance] = await Promise.all([
        financeService.getFinanceData(),
        financeService.getPerformanceData(),
      ]);
      setFinanceData(finance);
      setPerformanceData(performance);
    } catch (error) {
      console.error('Failed to load finance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const latestFinance = financeData[financeData.length - 1] || { revenue: 0, expenses: 0, profit: 0 };
  const totalRevenue = financeData.reduce((sum, d) => sum + d.revenue, 0);
  const totalExpenses = financeData.reduce((sum, d) => sum + d.expenses, 0);
  const totalProfit = financeData.reduce((sum, d) => sum + d.profit, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Office & Finance</h1>
        <p className="text-gray-600 mt-1">Financial overview and team performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">${totalRevenue.toLocaleString()}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Expenses</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">${totalExpenses.toLocaleString()}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Profit</p>
              <p className="text-2xl font-bold text-status-600 mt-1">${totalProfit.toLocaleString()}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Revenue vs Expenses">
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={financeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#3B82F6" name="Revenue" />
              <Line type="monotone" dataKey="expenses" stroke="#EF4444" name="Expenses" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card title="Team Performance">
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="userName" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="salesCount" fill="#8B5CF6" name="Sales Count" />
              <Bar dataKey="revenue" fill="#10B981" name="Revenue" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>
    </div>
  );
}

