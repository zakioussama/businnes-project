import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/ui/Card';
import { saleService, ticketService, financeService } from '../lib/api/services';
import type { Sale, Ticket, FinanceData, PerformanceData } from '../types';
import { Link } from 'react-router-dom';
import { ArrowRight, TrendingUp, DollarSign, Users } from 'lucide-react';

export function Dashboard() {
  const { user } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [financeData, setFinanceData] = useState<FinanceData[]>([]);
  const [performanceData, setPerformanceData] = useState<PerformanceData[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [salesData, ticketsData, financeData, performanceData] = await Promise.all([
          saleService.getAll(),
          ticketService.getAll(),
          financeService.getFinanceData(),
          financeService.getPerformanceData(),
        ]);
        setSales(salesData);
        setTickets(ticketsData);
        setFinanceData(financeData);
        setPerformanceData(performanceData);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      }
    };
    loadData();
  }, []);

  if (!user) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Loading user data...</p>
        </div>
      </div>
    );
  }

  const today = new Date();
  const expiringToday = sales.filter((sale) => {
    const endDate = new Date(sale.endDate);
    return endDate.toDateString() === today.toDateString() && sale.status === 'active';
  });

  const openTickets = tickets.filter((t) => t.status === 'open' || t.status === 'in_progress');
  const newSalesToday = sales.filter((sale) => {
    const saleDate = new Date(sale.createdAt);
    return saleDate.toDateString() === today.toDateString();
  });

  const latestFinance = financeData[financeData.length - 1] || { revenue: 0, expenses: 0, profit: 0 };

  if (user.role === 'admin') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">System overview and metrics</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Sales</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{sales.length}</p>
              </div>
              <div className="p-3 bg-primary-100 rounded-lg">
                <DollarSign className="text-primary-600" size={24} />
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Open Tickets</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{openTickets.length}</p>
              </div>
              <div className="p-3 bg-accent-100 rounded-lg">
                <Users className="text-accent-600" size={24} />
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Revenue</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">${latestFinance.revenue.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-status-100 rounded-lg">
                <TrendingUp className="text-status-600" size={24} />
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Profit</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">${latestFinance.profit.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-status-100 rounded-lg">
                <TrendingUp className="text-status-600" size={24} />
              </div>
            </div>
          </Card>
        </div>
        <Card title="Recent Activity">
          <div className="space-y-4">
            <p className="text-sm text-gray-600">System is running normally</p>
          </div>
        </Card>
      </div>
    );
  }

  if (user.role === 'supervisor') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Supervisor Dashboard</h1>
          <p className="text-gray-600 mt-1">Team performance and overview</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Requests</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {tickets.filter((t) => t.status === 'open').length}
                </p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Team Performance</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{performanceData.length}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Revenue Today</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">${latestFinance.revenue.toLocaleString()}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Critical Tickets</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {tickets.filter((t) => t.priority === 'critical').length}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (user.role === 'agent') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agent Dashboard</h1>
          <p className="text-gray-600 mt-1">Your sales and tickets overview</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Sales Expiring Today</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{expiringToday.length}</p>
              </div>
            </div>
            {expiringToday.length > 0 && (
              <Link to="/sales" className="mt-4 text-sm text-primary-600 flex items-center gap-1">
                View all <ArrowRight size={16} />
              </Link>
            )}
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Open Support Tickets</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{openTickets.length}</p>
              </div>
            </div>
            <Link to="/kanban" className="mt-4 text-sm text-primary-600 flex items-center gap-1">
              View all <ArrowRight size={16} />
            </Link>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">New Sales Today</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{newSalesToday.length}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Requests</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {tickets.filter((t) => t.type === 'account_request' && t.status === 'open').length}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // Client dashboard
  const clientSales = sales.filter((s) => s.clientId === user.id);
  const activeSales = clientSales.filter((s) => s.status === 'active');
  const pendingRenewals = clientSales.filter((s) => {
    const endDate = new Date(s.endDate);
    const daysUntilExpiry = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Client Portal</h1>
        <p className="text-gray-600 mt-1">Your account overview</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">My Active Sales</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{activeSales.length}</p>
            </div>
          </div>
          <Link to="/sales" className="mt-4 text-sm text-primary-600 flex items-center gap-1">
            View all <ArrowRight size={16} />
          </Link>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending Renewals</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{pendingRenewals.length}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Open Tickets</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {tickets.filter((t) => t.createdBy === user.id && (t.status === 'open' || t.status === 'in_progress')).length}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Purchases</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{clientSales.length}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

