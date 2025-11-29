import Ticket from '../models/ticketModel.js';
import Log from '../models/logModel.js';
import Notification from '../models/notificationModel.js';
import { sendWebhook } from '../utils/webhook.js';

// @desc    Create a ticket
// @route   POST /api/tickets
// @access  Private (Agent, Supervisor, Admin)
export const createTicket = async (req, res) => {
    const { title, clientId, type, priority, description } = req.body;
    const userId = req.user.id;

    if (!title || !type || !description) {
        return res.status(400).json({ message: 'Title, type, and description are required.' });
    }

    try {
        const { id: ticketId } = await Ticket.create({ title, userId, clientId, type, priority, description });

        // --- Post-creation Actions ---
        const logDetails = `Ticket ID: ${ticketId}, Title: ${title}, Type: ${type}, Priority: ${priority || 'medium'}`;
        // 1. Log event
        await Log.logAction(userId, 'TICKET_CREATED', logDetails);

        // 2. Notify supervisors
        const notifTitle = `New Ticket Created: "${title}" (#${ticketId})`;
        const notifMessage = `A new ticket titled "${title}" of type '${type}' was created by user ID ${userId}.`;
        await Notification.createForRole({ role: 'supervisor', title: notifTitle, message: notifMessage });

        // 3. Trigger webhook
        sendWebhook('ticket_created', { ticketId, createdBy: userId, title, type, status: 'open' });

        res.status(201).json({ message: 'Ticket created successfully.', ticketId });
    } catch (error) {
        console.error('Error creating ticket:', error.message);
        res.status(500).json({ message: 'Server error while creating ticket.' });
    }
};

// @desc    Get tickets
// @route   GET /api/tickets
// @access  Private (Agent, Supervisor, Admin)
export const getTickets = async (req, res) => {
    try {
        let tickets;
        if (req.user.role === 'agent') {
            // Agents see only tickets they created
            tickets = await Ticket.findByCreator(req.user.id);
        } else {
            // Admins and Supervisors see all tickets
            tickets = await Ticket.findAll();
        }
        res.status(200).json(tickets);
    } catch (error) {
        console.error('Error fetching tickets:', error.message);
        res.status(500).json({ message: 'Server error while fetching tickets.' });
    }
};

// @desc    Get a single ticket by ID
// @route   GET /api/tickets/:id
// @access  Private (Agent, Supervisor, Admin)
export const getTicketById = async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }
        // Agents can only see their own tickets, unless they are assigned to it.
        if (req.user.role === 'agent' && ticket.user_id !== req.user.id && ticket.assigned_to !== req.user.id) {
            return res.status(403).json({ message: 'Forbidden: You are not authorized to view this ticket.' });
        }
        res.status(200).json(ticket);
    } catch (error) {
        console.error('Error fetching ticket:', error.message);
        res.status(500).json({ message: 'Server error while fetching ticket.' });
    }
};

// @desc    Assign a ticket to a user
// @route   PUT /api/tickets/:id/assign
// @access  Private (Supervisor, Admin)
export const assignTicket = async (req, res) => {
    const { assignedTo } = req.body; // ID of the user to assign to
    const ticketId = req.params.id;

    if (!assignedTo) {
        return res.status(400).json({ message: 'User ID to assign is required.' });
    }

    try {
        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }
        
        await Ticket.assign(ticketId, assignedTo);
        
        // --- Post-assignment Actions ---
        // 1. Log event
        await Log.logAction(req.user.id, 'TICKET_ASSIGNED', `Ticket ID: ${ticketId} assigned to User ID: ${assignedTo}`);

        // 2. Notify assigned user
        await Notification.create({
            userId: assignedTo,
            title: `You have been assigned a new ticket (#${ticketId})`,
            message: `Ticket #${ticketId} is now assigned to you.`,
        });

        // 3. Trigger webhook
        sendWebhook('ticket_assigned', { ticketId, assignedBy: req.user.id, assignedTo, status: 'assigned' });
        
        res.status(200).json({ message: `Ticket ${ticketId} assigned to user ${assignedTo}.` });
    } catch (error) {
        console.error('Error assigning ticket:', error.message);
        res.status(500).json({ message: 'Server error while assigning ticket.' });
    }
};

// @desc    Update a ticket's status
// @route   PUT /api/tickets/:id/status
// @access  Private (Supervisor, Admin)
export const updateTicketStatus = async (req, res) => {
    const { status } = req.body;
    const ticketId = req.params.id;
    const validStatuses = ['open', 'pending', 'assigned', 'closed'];

    if (!status || !validStatuses.includes(status)) {
        return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }
    
    try {
        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        await Ticket.updateStatus(ticketId, status);

        // --- Post-status-change Actions ---
        // 1. Log event
        await Log.logAction(req.user.id, 'TICKET_STATUS_CHANGED', `Ticket ID: ${ticketId} status changed to ${status}`);

        // 2. Notify ticket creator
        if (ticket.user_id !== req.user.id) { // Avoid notifying user of their own action
            await Notification.create({
                userId: ticket.user_id,
                title: `Status of your ticket #${ticketId} has been updated`,
                message: `The status of your ticket is now: ${status.toUpperCase()}`,
            });
        }
        
        // 3. Trigger Webhook
        const webhookEvent = status === 'closed' ? 'ticket_closed' : 'ticket_status_changed';
        sendWebhook(webhookEvent, { ticketId, updatedBy: req.user.id, status });

        res.status(200).json({ message: `Ticket ${ticketId} status updated to ${status}.` });
    } catch (error) {
        console.error('Error updating ticket status:', error.message);
        res.status(500).json({ message: 'Server error while updating status.' });
    }
};

// @desc    Delete a ticket
// @route   DELETE /api/tickets/:id
// @access  Private (Admin)
export const deleteTicket = async (req, res) => {
    const ticketId = req.params.id;
    try {
        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found.' });
        }

        await Ticket.delete(ticketId);

        // Log event
        await Log.logAction(req.user.id, 'TICKET_DELETED', `Ticket ID: ${ticketId} was deleted.`);

        res.status(200).json({ message: 'Ticket deleted successfully.' });
    } catch (error) {
        console.error('Error deleting ticket:', error.message);
        res.status(500).json({ message: 'Server error while deleting ticket.' });
    }
};
