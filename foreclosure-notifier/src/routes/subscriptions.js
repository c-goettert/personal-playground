const express = require('express');
const router = express.Router();
const { requireAuthApi } = require('../middleware/auth');
const logger = require('../utils/logger');

let database;
let municipalityService;

function initialize(services) {
    database = services.database;
    municipalityService = services.municipalityService;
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
 * GET /api/subscriptions/municipalities - Get all available municipalities
 */
router.get('/municipalities', requireAuthApi, async (req, res) => {
    try {
        // Get municipalities from MunicipalityService (reads from JSON)
        const municipalities = municipalityService.getMunicipalitiesByCourt('mannheim');
        res.json({ municipalities });
    } catch (error) {
        logger.error('Failed to get municipalities:', error);
        res.status(500).json({ error: 'Failed to get municipalities' });
    }
});

/**
 * GET /api/subscriptions/postal-codes/:courtId - Get postal codes for a court
 */
router.get('/postal-codes/:courtId', requireAuthApi, async (req, res) => {
    try {
        const { courtId } = req.params;
        const postalCodes = municipalityService.getPostalCodesByCourt(courtId);
        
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
 * POST /api/subscriptions - Add subscription (simplified - only municipality)
 */
router.post('/', requireAuthApi, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        const { municipality } = req.body;

        if (!municipality) {
            return res.status(400).json({ error: 'Gemeinde ist erforderlich' });
        }

        // Fixed to Mannheim court
        const courtId = 'mannheim';

        // Validate municipality exists
        if (!municipalityService.isValidMunicipality(courtId, municipality)) {
            return res.status(400).json({ error: 'Ungültige Gemeinde' });
        }

        const success = await database.addSubscription(userEmail, null, municipality, courtId);
        
        if (success) {
            res.json({ success: true, message: 'Abonnement hinzugefügt' });
        } else {
            res.status(400).json({ error: 'Abonnement existiert bereits' });
        }
    } catch (error) {
        logger.error('Failed to add subscription:', error);
        res.status(500).json({ error: 'Fehler beim Hinzufügen des Abonnements' });
    }
});

/**
 * DELETE /api/subscriptions - Remove subscription (simplified - only municipality)
 */
router.delete('/', requireAuthApi, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        const { municipality } = req.body;

        if (!municipality) {
            return res.status(400).json({ error: 'Gemeinde ist erforderlich' });
        }

        // Fixed to Mannheim court
        const courtId = 'mannheim';

        const success = await database.removeAreaSubscription(userEmail, municipality, courtId);

        if (success) {
            res.json({ success: true, message: 'Abonnement entfernt' });
        } else {
            res.status(404).json({ error: 'Abonnement nicht gefunden' });
        }
    } catch (error) {
        logger.error('Failed to remove subscription:', error);
        res.status(500).json({ error: 'Fehler beim Entfernen des Abonnements' });
    }
});

module.exports = { router, initialize };

