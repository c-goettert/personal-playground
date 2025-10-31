const express = require('express');
const router = express.Router();
const { requireAuthApi } = require('../middleware/auth');
const logger = require('../utils/logger');

let database;

function initialize(services) {
    database = services.database;
}

/**
 * GET /api/subscriptions - Get user's subscriptions
 */
router.get('/', requireAuthApi, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        const subscriptions = await database.getUserSubscriptions(userEmail);
        res.json({ subscriptions });
    } catch (error) {
        logger.error('Failed to get subscriptions:', error);
        res.status(500).json({ error: 'Failed to get subscriptions' });
    }
});

/**
 * GET /api/subscriptions/courts - Get all available courts
 */
router.get('/courts', requireAuthApi, async (req, res) => {
    try {
        const courts = await database.getAllCourts();
        res.json({ courts });
    } catch (error) {
        logger.error('Failed to get courts:', error);
        res.status(500).json({ error: 'Failed to get courts' });
    }
});

/**
 * GET /api/subscriptions/postal-codes/:courtId - Get postal codes for a court
 */
router.get('/postal-codes/:courtId', requireAuthApi, async (req, res) => {
    try {
        const { courtId } = req.params;
        const postalCodes = await database.getPostalCodesByCourt(courtId);
        
        // Group by area name
        const areas = {};
        postalCodes.forEach(pc => {
            const areaName = pc.area_name || 'Sonstige';
            if (!areas[areaName]) {
                areas[areaName] = [];
            }
            areas[areaName].push(pc.postal_code);
        });

        res.json({ postalCodes, areas });
    } catch (error) {
        logger.error('Failed to get postal codes:', error);
        res.status(500).json({ error: 'Failed to get postal codes' });
    }
});

/**
 * POST /api/subscriptions - Add subscription
 */
router.post('/', requireAuthApi, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        const { postalCode, areaName, courtId } = req.body;

        if (!courtId) {
            return res.status(400).json({ error: 'courtId is required' });
        }

        if (!postalCode && !areaName) {
            return res.status(400).json({ error: 'Either postalCode or areaName is required' });
        }

        const success = await database.addSubscription(userEmail, postalCode || null, areaName || null, courtId);
        
        if (success) {
            res.json({ success: true, message: 'Subscription added' });
        } else {
            res.status(400).json({ error: 'Subscription already exists' });
        }
    } catch (error) {
        logger.error('Failed to add subscription:', error);
        res.status(500).json({ error: 'Failed to add subscription' });
    }
});

/**
 * DELETE /api/subscriptions - Remove subscription
 */
router.delete('/', requireAuthApi, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        const { postalCode, areaName, courtId } = req.body;

        if (!courtId) {
            return res.status(400).json({ error: 'courtId is required' });
        }

        let success = false;
        if (areaName) {
            success = await database.removeAreaSubscription(userEmail, areaName, courtId);
        } else if (postalCode) {
            success = await database.removeSubscription(userEmail, postalCode, courtId);
        } else {
            return res.status(400).json({ error: 'Either postalCode or areaName is required' });
        }

        if (success) {
            res.json({ success: true, message: 'Subscription removed' });
        } else {
            res.status(404).json({ error: 'Subscription not found' });
        }
    } catch (error) {
        logger.error('Failed to remove subscription:', error);
        res.status(500).json({ error: 'Failed to remove subscription' });
    }
});

module.exports = { router, initialize };

