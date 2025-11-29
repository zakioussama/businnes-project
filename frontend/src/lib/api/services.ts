import { apiClient } from './client';
import type {
  User,
  Client,
  Supplier,
  Product,
  InventoryAccount,
  Sale,
  Ticket,
  Notification,
  AuditEntry,
  FinanceData,
  PerformanceData,
  WebhookConfig,
} from '../../types';

// Helper to transform backend user to frontend user
const transformUser = (backendUser: any): User => {
  return {
    id: String(backendUser.id),
    name: backendUser.username || backendUser.name || 'User',
    email: backendUser.email || backendUser.username || '',
    role: backendUser.role,
    createdAt: backendUser.created_at || backendUser.createdAt || new Date().toISOString(),
    updatedAt: backendUser.updated_at || backendUser.updatedAt || new Date().toISOString(),
  };
};

// Helper to transform backend client to frontend client
const transformClient = (backendClient: any): Client => {
  return {
    id: String(backendClient.id),
    name: backendClient.full_name || backendClient.name,
    email: backendClient.email || '',
    phone: backendClient.phone,
    address: backendClient.notes,
    createdAt: backendClient.created_at || backendClient.createdAt || new Date().toISOString(),
    updatedAt: backendClient.updated_at || backendClient.updatedAt || new Date().toISOString(),
  };
};

// AUTH SERVICE
export const authService = {
  async login(username: string, password: string): Promise<{ token: string; user: User }> {
    const response = await apiClient.post<{ token: string; user: { id: number; username: string; role: string } }>(
      '/auth/login',
      { username, password }
    );
    const user = transformUser(response.user);
    apiClient.setToken(response.token);
    return { token: response.token, user };
  },

  async register(data: { username: string; password: string; role: string }): Promise<{ token: string; user: User }> {
    const response = await apiClient.post<{ userId: number }>('/auth/register', data);
    // After registration, login to get token
    const loginResponse = await this.login(data.username, data.password);
    return loginResponse;
  },
};

// USERS SERVICE
export const userService = {
  async getAll(): Promise<User[]> {
    const users = await apiClient.get<any[]>('/users');
    return users.map(transformUser);
  },

  async getById(id: string): Promise<User> {
    const user = await apiClient.get<any>(`/users/${id}`);
    return transformUser(user);
  },
};

// CLIENTS SERVICE
export const clientService = {
  async getAll(): Promise<Client[]> {
    const clients = await apiClient.get<any[]>('/clients');
    return clients.map(transformClient);
  },

  async getById(id: string): Promise<Client> {
    const client = await apiClient.get<any>(`/clients/${id}`);
    return transformClient(client);
  },

  async create(data: { name: string; phone: string; email?: string; address?: string }): Promise<Client> {
    const payload = { fullName: data.name, phone: data.phone, email: data.email, notes: data.address };
    const client = await apiClient.post<any>('/clients', payload);
    return transformClient(client);
  },

  async update(id: string, data: { name?: string; phone?: string; email?: string; address?: string }): Promise<Client> {
    const payload = { fullName: data.name, phone: data.phone, email: data.email, notes: data.address };
    const client = await apiClient.put<any>(`/clients/${id}`, payload);
    return transformClient(client);
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/clients/${id}`);
  },
};

// SUPPLIERS SERVICE
export const supplierService = {
  async getAll(): Promise<Supplier[]> {
    const suppliers = await apiClient.get<any[]>('/suppliers');
    return suppliers.map((s: any) => ({
      id: String(s.id),
      name: s.name,
      contactEmail: s.contact,
      address: s.notes,
      createdAt: s.created_at || s.createdAt || new Date().toISOString(),
      updatedAt: s.updated_at || s.updatedAt || new Date().toISOString(),
    }));
  },

  async create(data: { name: string; contact?: string; notes?: string }): Promise<Supplier> {
    const supplier = await apiClient.post<any>('/suppliers', data);
    return {
      id: String(supplier.id),
      name: supplier.name,
      contactEmail: supplier.contact,
      createdAt: supplier.created_at || new Date().toISOString(),
      updatedAt: supplier.updated_at || new Date().toISOString(),
    };
  },
};

// PRODUCTS SERVICE
export const productService = {
  async getAll(): Promise<Product[]> {
    const products = await apiClient.get<any[]>('/products');
    return products.map((p: any) => ({
      id: String(p.id),
      name: p.product_name || p.name,
      type: p.type,
      description: p.description,
      duration: p.duration ? parseInt(p.duration) : undefined,
      capacity: p.capacity ? String(p.capacity) : undefined,
      renewable: Boolean(p.renewable),
      warranty: p.warranty,
      cost: p.cost || 0,
      roi: p.roi_target || p.roi,
      createdAt: p.created_at || p.createdAt || new Date().toISOString(),
      updatedAt: p.updated_at || p.updatedAt || new Date().toISOString(),
    }));
  },

  async getById(id: string): Promise<Product> {
    const product = await apiClient.get<any>(`/products/${id}`);
    return {
      id: String(product.id),
      name: product.product_name || product.name,
      type: product.type,
      description: product.description,
      duration: product.duration ? parseInt(product.duration) : undefined,
      capacity: product.capacity ? String(product.capacity) : undefined,
      renewable: Boolean(product.renewable),
      warranty: product.warranty,
      cost: product.cost || 0,
      roi: product.roi_target || product.roi,
      createdAt: product.created_at || product.createdAt || new Date().toISOString(),
      updatedAt: product.updated_at || product.updatedAt || new Date().toISOString(),
    };
  },

  async create(data: {
    supplierId: number;
    productName: string;
    type: string;
    duration: string;
    price: number;
    cost: number;
    renewable: boolean;
    capacity: number;
    roi_target?: number;
  }): Promise<Product> {
    const product = await apiClient.post<any>('/products', data);
    return {
      id: String(product.id),
      name: product.product_name || data.productName,
      type: data.type,
      description: product.description,
      duration: data.duration ? parseInt(data.duration) : undefined,
      capacity: String(data.capacity),
      renewable: data.renewable,
      cost: data.cost,
      roi: data.roi_target,
      createdAt: product.created_at || new Date().toISOString(),
      updatedAt: product.updated_at || new Date().toISOString(),
    };
  },
};

// INVENTORY SERVICE
export const inventoryService = {
  async getAccounts(): Promise<InventoryAccount[]> {
    const accounts = await apiClient.get<any[]>('/inventory/accounts');
    return accounts.map((acc: any) => ({
      id: String(acc.id),
      accountNumber: acc.email || acc.account_number || String(acc.id),
      profiles: acc.profiles || [],
      createdAt: acc.created_at || acc.createdAt || new Date().toISOString(),
      updatedAt: acc.updated_at || acc.updatedAt || new Date().toISOString(),
    }));
  },

  async createAccount(data: { productId: number; email: string; password: string; status: string }): Promise<InventoryAccount> {
    const account = await apiClient.post<any>('/inventory/accounts', data);
    return {
      id: String(account.id),
      accountNumber: account.email || String(account.id),
      profiles: account.profiles || [],
      createdAt: account.created_at || new Date().toISOString(),
      updatedAt: account.updated_at || new Date().toISOString(),
    };
  },

  async getProfiles(): Promise<any[]> {
    const profiles = await apiClient.get<any[]>('/inventory/profiles');
    return profiles.map((p: any) => ({
      id: String(p.id),
      accountId: String(p.account_id),
      profileNumber: p.profile_number || p.profileNumber || 1,
      status: p.status,
      createdAt: p.created_at || p.createdAt || new Date().toISOString(),
      updatedAt: p.updated_at || p.updatedAt || new Date().toISOString(),
    }));
  },
};

// SALES SERVICE
export const saleService = {
  async getAll(): Promise<Sale[]> {
    const sales = await apiClient.get<any[]>('/sales');
    return sales.map((s: any) => ({
      id: String(s.id),
      clientId: String(s.client_id),
      client: s.client ? transformClient(s.client) : undefined,
      productId: String(s.product_id || ''),
      product: s.product,
      inventoryProfileId: String(s.profile_id),
      inventoryProfile: s.profile,
      status: s.status || 'active',
      startDate: s.start_date || s.startDate,
      endDate: s.end_date || s.endDate,
      price: s.price || 0,
      history: s.history || [],
      createdAt: s.created_at || s.createdAt || new Date().toISOString(),
      updatedAt: s.updated_at || s.updatedAt || new Date().toISOString(),
    }));
  },

  async getById(id: string): Promise<Sale> {
    const sale = await apiClient.get<any>(`/sales/${id}`);
    return {
      id: String(sale.id),
      clientId: String(sale.client_id),
      client: sale.client ? transformClient(sale.client) : undefined,
      productId: String(sale.product_id || ''),
      product: sale.product,
      inventoryProfileId: String(sale.profile_id),
      inventoryProfile: sale.profile,
      status: sale.status || 'active',
      startDate: sale.start_date || sale.startDate,
      endDate: sale.end_date || sale.endDate,
      price: sale.price || 0,
      history: sale.history || [],
      createdAt: sale.created_at || sale.createdAt || new Date().toISOString(),
      updatedAt: sale.updated_at || sale.updatedAt || new Date().toISOString(),
    };
  },

  async create(data: { clientId: number; profileId: number; startDate: string }): Promise<Sale> {
    const response = await apiClient.post<{ sale: any }>('/sales', data);
    const sale = response.sale || response;
    return {
      id: String(sale.id),
      clientId: String(sale.client_id || data.clientId),
      productId: String(sale.product_id || ''),
      inventoryProfileId: String(sale.profile_id || data.profileId),
      status: sale.status || 'active',
      startDate: sale.start_date || data.startDate,
      endDate: sale.end_date || sale.endDate,
      price: sale.price || 0,
      history: [],
      createdAt: sale.created_at || new Date().toISOString(),
      updatedAt: sale.updated_at || new Date().toISOString(),
    };
  },

  async renew(id: string): Promise<Sale> {
    const sale = await apiClient.put<any>(`/sales/${id}/renew`);
    return {
      id: String(sale.id),
      clientId: String(sale.client_id),
      productId: String(sale.product_id || ''),
      inventoryProfileId: String(sale.profile_id),
      status: sale.status || 'active',
      startDate: sale.start_date || sale.startDate,
      endDate: sale.end_date || sale.endDate,
      price: sale.price || 0,
      history: sale.history || [],
      createdAt: sale.created_at || sale.createdAt || new Date().toISOString(),
      updatedAt: sale.updated_at || sale.updatedAt || new Date().toISOString(),
    };
  },

  async reactivate(id: string): Promise<Sale> {
    // Backend doesn't have reactivate, use renew
    return this.renew(id);
  },

  async expel(id: string): Promise<Sale> {
    const sale = await apiClient.put<any>(`/sales/${id}/expel`);
    return {
      id: String(sale.id),
      clientId: String(sale.client_id),
      productId: String(sale.product_id || ''),
      inventoryProfileId: String(sale.profile_id),
      status: 'evicted',
      startDate: sale.start_date || sale.startDate,
      endDate: sale.end_date || sale.endDate,
      price: sale.price || 0,
      history: sale.history || [],
      createdAt: sale.created_at || sale.createdAt || new Date().toISOString(),
      updatedAt: sale.updated_at || sale.updatedAt || new Date().toISOString(),
    };
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/sales/${id}`);
  },
};

// TICKETS SERVICE
export const ticketService = {
  async getAll(): Promise<Ticket[]> {
    const tickets = await apiClient.get<any[]>('/tickets');
    return tickets.map((t: any) => ({
      id: String(t.id),
      title: t.title || `Ticket #${t.id}`,
      description: t.description || '',
      type: t.type === 'issue' ? 'account_report' : 'account_request',
      status: t.status || 'open',
      priority: (t.priority || 'medium') as any,
      createdBy: String(t.created_by || t.user_id),
      assignedTo: t.assigned_to ? String(t.assigned_to) : undefined,
      createdAt: t.created_at || t.createdAt || new Date().toISOString(),
      updatedAt: t.updated_at || t.updated_at || new Date().toISOString(),
    }));
  },

  async getById(id: string): Promise<Ticket> {
    const ticket = await apiClient.get<any>(`/tickets/${id}`);
    return {
      id: String(ticket.id),
      title: ticket.title || `Ticket #${ticket.id}`,
      description: ticket.description || '',
      type: ticket.type === 'issue' ? 'account_report' : 'account_request',
      status: ticket.status || 'open',
      priority: (ticket.priority || 'medium') as any,
      createdBy: String(ticket.created_by || ticket.user_id),
      assignedTo: ticket.assigned_to ? String(ticket.assigned_to) : undefined,
      createdAt: ticket.created_at || ticket.createdAt || new Date().toISOString(),
      updatedAt: ticket.updated_at || ticket.updatedAt || new Date().toISOString(),
    };
  },

  async create(data: { clientId?: number; title: string; type: string; priority?: string; description: string }): Promise<Ticket> {
    const response = await apiClient.post<{ ticketId: number }>('/tickets', {
      clientId: data.clientId,
      title: data.title,
      type: data.type === 'account_report' ? 'issue' : 'request_account', // Corrected mapping
      priority: data.priority || 'medium',
      description: data.description,
    });
    // Fetch the created ticket
    return this.getById(String(response.ticketId));
  },

  async assign(id: string, userId: string): Promise<Ticket> {
    await apiClient.put(`/tickets/${id}/assign`, { assignedTo: parseInt(userId, 10) });
    return this.getById(id);
  },

  async updateStatus(id: string, status: Ticket['status']): Promise<Ticket> {
    await apiClient.put(`/tickets/${id}/status`, { status });
    return this.getById(id);
  },
};

// NOTIFICATIONS SERVICE
export const notificationService = {
  async getAll(): Promise<Notification[]> {
    const notifications = await apiClient.get<any[]>('/notifications');
    return notifications.map((n: any) => ({
      id: String(n.id),
      userId: String(n.user_id),
      title: n.title || '',
      message: n.message || n.description || '',
      type: (n.type || 'info') as 'info' | 'success' | 'warning' | 'error',
      read: Boolean(n.is_read || n.read),
      link: n.link,
      createdAt: n.created_at || n.createdAt || new Date().toISOString(),
    }));
  },

  async markAsRead(id: string): Promise<Notification> {
    await apiClient.put(`/notifications/${id}/read`);
    // Fetch updated notification
    const notifications = await this.getAll();
    const notification = notifications.find((n) => n.id === id);
    if (!notification) throw new Error('Notification not found');
    return notification;
  },
};

// LOGS/AUDIT SERVICE
export const auditService = {
  async getAll(): Promise<AuditEntry[]> {
    const logs = await apiClient.get<any[]>('/logs');
    return logs.map((log: any) => ({
      id: String(log.id),
      userId: String(log.user_id),
      action: log.action || log.action_type,
      targetType: log.target_type || 'unknown',
      targetId: String(log.target_id || ''),
      details: log.details ? (typeof log.details === 'string' ? JSON.parse(log.details) : log.details) : undefined,
      timestamp: log.timestamp || log.created_at || new Date().toISOString(),
    }));
  },
};

// FINANCE/OFFICE SERVICE
export const financeService = {
  async getFinanceData(): Promise<FinanceData[]> {
    const dashboard = await apiClient.get<any>('/finance/dashboard');
    // Transform dashboard response to FinanceData array
    return [
      {
        revenue: dashboard.total_income || 0,
        expenses: dashboard.total_expenses || 0,
        profit: dashboard.net_profit || 0,
        period: dashboard.period || new Date().toISOString().slice(0, 7),
      },
    ];
  },

  async getPerformanceData(): Promise<PerformanceData[]> {
    const data = await apiClient.get<any[]>('/performance/leaderboard');
    return data.map((p: any) => ({
      userId: String(p.agent_id),
      userName: p.agent_name || 'Unknown',
      salesCount: p.sales_count || 0, // Leaderboard doesn't provide this, default to 0
      revenue: p.total_revenue || 0,
      period: p.period || new Date().toISOString().slice(0, 7),
    }));
  },

  async createExpense(data: { category: string; amount: number; description?: string }): Promise<void> {
    await apiClient.post('/expenses', data);
  },

  async createPerformance(data: {
    agentId: number;
    date: string;
    salesCount: number;
    revenueGenerated: number;
    attendance?: string;
    notes?: string;
  }): Promise<void> {
    await apiClient.post('/performance', data);
  },

  async addToCashbox(data: { amount: number; description?: string }): Promise<void> {
    await apiClient.post('/cashbox/add', data);
  },

  async getCashboxBalance(): Promise<number> {
    const response = await apiClient.get<{ balance: number }>('/cashbox/balance');
    return response.balance || 0;
  },
};

// Performance Service (alias)
export const performanceService = financeService;

// DASHBOARDS SERVICE
export const dashboardService = {
  async getAdminDashboard(): Promise<any> {
    return apiClient.get('/dashboard/admin');
  },

  async getSupervisorDashboard(): Promise<any> {
    return apiClient.get('/dashboard/supervisor');
  },

  async getAgentDashboard(agentId?: number): Promise<any> {
    const params = agentId ? { agentId } : undefined;
    return apiClient.get('/dashboard/agent', { params });
  },
};

// Webhook Services (local storage based - no backend endpoint)
export const webhookService = {
  async getConfigs(): Promise<WebhookConfig[]> {
    const stored = localStorage.getItem('webhook_configs');
    if (stored) {
      return JSON.parse(stored);
    }
    return [];
  },

  async saveConfig(config: WebhookConfig): Promise<WebhookConfig> {
    const configs = await this.getConfigs();
    const index = configs.findIndex((c) => c.id === config.id);
    if (index >= 0) {
      configs[index] = { ...config, updatedAt: new Date().toISOString() };
    } else {
      configs.push(config);
    }
    localStorage.setItem('webhook_configs', JSON.stringify(configs));
    return config;
  },

  async deleteConfig(id: string): Promise<void> {
    const configs = await this.getConfigs();
    const filtered = configs.filter((c) => c.id !== id);
    localStorage.setItem('webhook_configs', JSON.stringify(filtered));
  },

  async testWebhook(endpoint: string, payload: unknown): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return {
        success: response.ok,
        message: response.ok ? 'Webhook sent successfully' : `Error: ${response.statusText}`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  },
};

// SEARCH SERVICE
export const searchService = {
  async search(query: string): Promise<Array<{ id: string; name: string; type: string }>> {
    if (!query.trim()) {
      return [];
    }
    const results = await apiClient.get<any[]>(`/search?q=${encodeURIComponent(query)}`);
    return results.map(r => ({
      id: String(r.id),
      name: r.name,
      type: r.type,
    }));
  }
};
