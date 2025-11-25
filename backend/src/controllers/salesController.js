import Sale from '../models/salesModel.js';
import { parse, addMonths } from 'date-fns';

// Helper to calculate end date based on product duration string (e.g., "3 months")
const calculateEndDate = (startDate, durationStr) => {
    const durationNum = parseInt(durationStr, 10);
    if (isNaN(durationNum) || !durationStr) return null;
    
    // Assuming duration is in months for simplicity. This can be expanded.
    // e.g., "1 month", "3 months", "12 months"
    const result = addMonths(new Date(startDate), durationNum);
    return result.toISOString().split('T')[0]; // Format as YYYY-MM-DD
};


// @desc    Create a new sale
// @route   POST /api/sales
// @access  Private (Admin, Supervisor, Agent)
export const createSale = async (req, res) => {
    const { clientId, profileId, startDate } = req.body;
    const agentId = req.user.id; // from 'protect' middleware

    if (!clientId || !profileId || !startDate) {
        return res.status(400).json({ message: 'Client ID, Profile ID, and Start Date are required.' });
    }

    try {
        // 1. Validate that client and profile exist and profile is available
        const client = await Sale.getClient(clientId);
        if (!client) return res.status(404).json({ message: 'Client not found.' });

        const profile = await Sale.getProfile(profileId);
        if (!profile) return res.status(404).json({ message: 'Profile not found.' });
        if (profile.status !== 'available') {
            return res.status(409).json({ message: 'Profile is not available for sale.' });
        }

        // 2. Get product details to calculate end date and get price/cost
        const productDetails = await Sale.getProductDetailsFromProfile(profileId);
        if (!productDetails) {
            return res.status(404).json({ message: 'Could not find associated product details for this profile.' });
        }
        
        const endDate = calculateEndDate(startDate, productDetails.duration);
        if(!endDate) {
            return res.status(400).json({ message: 'Invalid product duration. Could not calculate end date.' });
        }

        // 3. Create sale using the transactional model method
        const sale = await Sale.create({
            clientId,
            agentId,
            profileId,
            startDate,
            endDate,
            price: productDetails.price,
            cost: productDetails.cost
        });

        res.status(201).json({ message: 'Sale created successfully.', sale });

    } catch (error) {
        console.error('Error creating sale:', error.message);
        res.status(500).json({ message: 'Server error while creating sale.', error: error.message });
    }
};

// @desc    Get all sales
// @route   GET /api/sales
// @access  Private (All Roles)
export const getAllSales = async (req, res) => {
    try {
        const sales = await Sale.findAll();
        res.status(200).json(sales);
    } catch (error) {
        console.error('Error fetching sales:', error.message);
        res.status(500).json({ message: 'Server error while fetching sales.' });
    }
};

// @desc    Get a single sale by ID
// @route   GET /api/sales/:id
// @access  Private (All Roles)
export const getSaleById = async (req, res) => {
    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) {
            return res.status(404).json({ message: 'Sale not found.' });
        }
        res.status(200).json(sale);
    } catch (error) {
        console.error('Error fetching sale:', error.message);
        res.status(500).json({ message: 'Server error while fetching sale.' });
    }
};

// @desc    Update a sale (basic fields)
// @route   PUT /api/sales/:id
// @access  Private (Admin, Supervisor)
export const updateSale = async (req, res) => {
    // Limited fields that can be updated via this generic endpoint
    const { clientId, startDate, endDate, status, price, cost } = req.body;
    try {
        const saleExists = await Sale.findById(req.params.id);
        if (!saleExists) {
            return res.status(404).json({ message: 'Sale not found.' });
        }
        
        const updated = await Sale.update(req.params.id, { clientId, startDate, endDate, status, price, cost });
        if (updated) {
            const updatedSale = await Sale.findById(req.params.id);
            res.status(200).json(updatedSale);
        } else {
            res.status(400).json({ message: 'Could not update sale.' });
        }
    } catch (error) {
        console.error('Error updating sale:', error.message);
        res.status(500).json({ message: 'Server error while updating sale.' });
    }
};


// @desc    Renew a sale
// @route   PUT /api/sales/:id/renew
// @access  Private (Admin, Supervisor)
export const renewSale = async (req, res) => {
    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) return res.status(404).json({ message: 'Sale not found.' });

        const productDetails = await Sale.getProductDetailsFromProfile(sale.profile_id);
        if (!productDetails) return res.status(404).json({ message: 'Could not find product details to calculate renewal.' });

        const newEndDate = calculateEndDate(sale.end_date, productDetails.duration);
        if (!newEndDate) return res.status(400).json({ message: 'Invalid product duration for renewal.' });

        const renewed = await Sale.renew(req.params.id, newEndDate);
        if (renewed) {
            res.status(200).json({ message: 'Sale renewed successfully.', newEndDate });
        } else {
            res.status(400).json({ message: 'Could not renew sale.' });
        }
    } catch (error) {
        console.error('Error renewing sale:', error.message);
        res.status(500).json({ message: 'Server error while renewing sale.' });
    }
};

// @desc    Reactivate an expired sale with a new profile
// @route   PUT /api/sales/:id/reactivate
// @access  Private (Admin, Supervisor)
export const reactivateSale = async (req, res) => {
    const { newProfileId } = req.body;
    if(!newProfileId) return res.status(400).json({ message: 'A new Profile ID is required to reactivate.' });

    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) return res.status(404).json({ message: 'Sale not found.' });
        if (sale.status !== 'expired') return res.status(409).json({ message: 'Only expired sales can be reactivated.' });

        const reactivated = await Sale.reactivate(req.params.id, newProfileId);
        if(reactivated) {
            res.status(200).json({ message: 'Sale reactivated successfully with new profile.' });
        } else {
            res.status(400).json({ message: 'Could not reactivate sale.' });
        }
    } catch (error) {
        console.error('Error reactivating sale:', error.message);
        res.status(500).json({ message: 'Server error while reactivating sale.', error: error.message });
    }
};

// @desc    Cancel/Expel a sale
// @route   PUT /api/sales/:id/expel
// @access  Private (Admin, Supervisor)
export const expelSale = async (req, res) => {
    try {
        const expelled = await Sale.expel(req.params.id);
        if (expelled) {
            res.status(200).json({ message: 'Sale has been cancelled and the profile is now available.' });
        } else {
            res.status(400).json({ message: 'Could not cancel sale.' });
        }
    } catch (error) {
        console.error('Error cancelling sale:', error.message);
        res.status(500).json({ message: 'Server error while cancelling sale.', error: error.message });
    }
};

// @desc    Delete a sale
// @route   DELETE /api/sales/:id
// @access  Private (Admin)
export const deleteSale = async (req, res) => {
    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) {
            return res.status(404).json({ message: 'Sale not found.' });
        }
        
        // Important: Deleting a sale directly does NOT free up the profile. 'expelSale' should be preferred.
        // This is a hard delete for administrative cleanup.
        if(sale.status === 'active') {
            return res.status(409).json({ message: "Cannot delete an active sale. Please 'expel' (cancel) it first." });
        }
        
        const deleted = await Sale.delete(req.params.id);
        if (deleted) {
            res.status(200).json({ message: 'Sale record deleted successfully.' });
        } else {
            res.status(400).json({ message: 'Could not delete sale.' });
        }
    } catch (error) {
        console.error('Error deleting sale:', error.message);
        res.status(500).json({ message: 'Server error while deleting sale.' });
    }
};
