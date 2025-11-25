import pool from '../config/database.js';

class Dashboard {

  /**
   * Fetches all KPIs for the Admin Dashboard.
   */
  static async getAdminStats() {
    const queries = [
      // Basic financial summary
      pool.query("SELECT SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as total_income, SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as total_expenses FROM finance_movements"),
      // Today's financials
      pool.query("SELECT SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as revenue_today, SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as expenses_today FROM finance_movements WHERE DATE(created_at) = CURDATE()"),
      // Sales summary
      pool.query("SELECT COUNT(*) as total_sales, SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as sales_today FROM sales"),
      // Client and product counts
      pool.query("SELECT (SELECT COUNT(*) FROM clients) as active_clients, (SELECT COUNT(*) FROM products) as total_products"),
      // Low inventory alert (e.g., products with less than 3 available profiles)
      pool.query(`
        SELECT p.product_name, COUNT(ip.id) as available_profiles
        FROM products p
        JOIN inventory i ON p.id = i.product_id
        JOIN inventory_profiles ip ON i.id = ip.inventory_id
        WHERE ip.status = 'available'
        GROUP BY p.id
        HAVING available_profiles < 3
      `),
      // Top 3 profitable products
      pool.query(`
        SELECT p.product_name, SUM(s.price - p.cost) as total_profit
        FROM sales s
        JOIN inventory_profiles ip ON s.profile_id = ip.id
        JOIN inventory i ON ip.inventory_id = i.id
        JOIN products p ON i.product_id = p.id
        GROUP BY p.id
        ORDER BY total_profit DESC
        LIMIT 3
      `),
       // ROI by Product
      pool.query(`
        SELECT p.product_name, p.roi_target, (SUM(s.price - p.cost) / SUM(p.cost)) * 100 as actual_roi
        FROM sales s
        JOIN inventory_profiles ip ON s.profile_id = ip.id
        JOIN inventory i ON ip.inventory_id = i.id
        JOIN products p ON i.product_id = p.id
        WHERE p.cost > 0
        GROUP BY p.id
      `),
      // Ticket summary
      pool.query("SELECT COUNT(CASE WHEN status != 'closed' THEN 1 END) as tickets_open, COUNT(CASE WHEN priority = 'high' AND status != 'closed' THEN 1 END) as tickets_critical FROM tickets"),
      // Recent logs
      pool.query("SELECT l.action, l.details, l.created_at, u.username FROM logs l JOIN users u ON l.user_id = u.id ORDER BY l.created_at DESC LIMIT 10")
    ];

    const results = await Promise.all(queries);

    return {
      total_income: results[0][0][0].total_income || 0,
      total_expenses: results[0][0][0].total_expenses || 0,
      net_profit: (results[0][0][0].total_income || 0) - (results[0][0][0].total_expenses || 0),
      revenue_today: results[1][0][0].revenue_today || 0,
      expenses_today: results[1][0][0].expenses_today || 0,
      total_sales: results[2][0][0].total_sales || 0,
      sales_today: results[2][0][0].sales_today || 0,
      active_clients: results[3][0][0].active_clients || 0,
      total_products: results[3][0][0].total_products || 0,
      low_inventory_alert: results[4][0],
      top_profitable_products: results[5][0],
      roi_by_product: results[6][0],
      tickets_open: results[7][0][0].tickets_open || 0,
      tickets_critical: results[7][0][0].tickets_critical || 0,
      logs_recent: results[8][0]
    };
  }

  /**
   * Fetches all KPIs for the Supervisor Dashboard.
   */
  static async getSupervisorStats() {
    const queries = [
        // Pending account requests
        pool.query("SELECT COUNT(*) as pending_requests FROM tickets WHERE type = 'request_account' AND status != 'closed'"),
        // Team performance summary (avg sales and revenue)
        pool.query("SELECT AVG(sales_count) as avg_sales, AVG(revenue_generated) as avg_revenue FROM agent_performance WHERE date = CURDATE()"),
        // Today's financials
        pool.query("SELECT SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) as revenue_today, SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) as expenses_today FROM finance_movements WHERE DATE(created_at) = CURDATE()"),
        // Inventory status
        pool.query("SELECT status, COUNT(*) as count FROM inventory GROUP BY status"),
        // Critical tickets
        pool.query("SELECT COUNT(*) as tickets_critical FROM tickets WHERE priority = 'high' AND status != 'closed'"),
        // Sales by team today
        pool.query("SELECT u.username as agent, COUNT(s.id) as sales_count FROM sales s JOIN users u ON s.agent_id = u.id WHERE DATE(s.created_at) = CURDATE() GROUP BY s.agent_id")
    ];

    const results = await Promise.all(queries);

    return {
        account_requests_pending: results[0][0][0].pending_requests || 0,
        team_performance_summary: results[1][0][0],
        revenue_today: results[2][0][0].revenue_today || 0,
        expenses_today: results[2][0][0].expenses_today || 0,
        inventory_status: results[3][0],
        tickets_critical: results[4][0][0].tickets_critical || 0,
        sales_team_today: results[5][0]
    };
  }

  /**
   * Fetches all KPIs for the Agent Dashboard.
   */
  static async getAgentStats(agentId) {
    const queries = [
        // My sales today and total
        pool.query("SELECT COUNT(*) as my_sales_total, SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as my_sales_today FROM sales WHERE agent_id = ?", [agentId]),
        // My sales expiring today
        pool.query("SELECT COUNT(*) as expiring_today FROM sales WHERE agent_id = ? AND end_date = CURDATE()", [agentId]),
        // My open tickets
        pool.query("SELECT COUNT(*) as my_tickets_open FROM tickets WHERE user_id = ? AND status != 'closed'", [agentId]),
        // My new sales today (details)
        pool.query("SELECT s.id, c.full_name as client, s.price FROM sales s JOIN clients c ON s.client_id = c.id WHERE s.agent_id = ? AND DATE(s.created_at) = CURDATE()", [agentId]),
        // My performance today
        pool.query("SELECT * FROM agent_performance WHERE agent_id = ? AND date = CURDATE()", [agentId])
    ];

    const results = await Promise.all(queries);
    
    return {
        my_sales_total: results[0][0][0].my_sales_total || 0,
        my_sales_today: results[0][0][0].my_sales_today || 0,
        sales_expiring_today: results[1][0][0].expiring_today || 0,
        my_tickets_open: results[2][0][0].my_tickets_open || 0,
        my_new_sales_today: results[3][0],
        my_performance_today: results[4][0][0] || null
    };
  }
}

export default Dashboard;
