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
 * GET /api/auctions - Get auctions for user's search areas
 */
router.get('/', requireAuthApi, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        
        // Get user's subscriptions
        const subscriptions = await database.getUserSubscriptions(userEmail);
        logger.info(`User ${userEmail} has ${subscriptions.length} subscriptions`);
        
        const municipalitySubs = subscriptions.filter(sub => sub.area_name && !sub.postal_code);
        logger.info(`Municipality subscriptions: ${municipalitySubs.length}`);
        
        if (municipalitySubs.length === 0) {
            logger.info('No municipality subscriptions found, returning empty array');
            return res.json({ auctions: [] });
        }

        // Log subscriptions for debugging
        municipalitySubs.forEach(sub => {
            logger.info(`  - ${sub.area_name} (court: ${sub.court_id})`);
        });

        // Get all auctions from database (including inactive ones)
        const allAuctions = await database.getAllAuctions(false);
        logger.info(`Total auctions in database: ${allAuctions.length} (active + inactive)`);
        
        // Log sample auctions for debugging
        if (allAuctions.length > 0) {
            const sampleAuctions = allAuctions.slice(0, 3);
            sampleAuctions.forEach(auction => {
                logger.info(`Sample auction: courtId=${auction.courtId}, postalCode=${auction.postalCode}, address=${auction.address}`);
            });
        }
        
        // Filter auctions based on user's search areas
        const relevantAuctions = [];
        let skippedNoPostalCode = 0;
        let skippedNoCourtId = 0;
        let checkedCount = 0;
        
        for (const auction of allAuctions) {
            if (!auction.postalCode) {
                skippedNoPostalCode++;
                continue;
            }
            if (!auction.courtId) {
                skippedNoCourtId++;
                continue;
            }

            checkedCount++;
            
            // Check if auction matches any of user's subscriptions
            for (const sub of municipalitySubs) {
                if (sub.court_id !== auction.courtId) continue;
                
                // Check if postal code belongs to subscribed municipality
                const isMatch = municipalityService.isPostalCodeInMunicipality(
                    auction.postalCode,
                    sub.area_name,
                    sub.court_id
                );
                
                if (isMatch) {
                    logger.info(`Match found: auction postalCode=${auction.postalCode} matches municipality=${sub.area_name}`);
                    relevantAuctions.push(auction);
                    break; // Found match, no need to check other subscriptions
                }
            }
        }

        logger.info(`Filtered results: ${relevantAuctions.length} relevant auctions (skipped: ${skippedNoPostalCode} no postal code, ${skippedNoCourtId} no court ID, checked: ${checkedCount})`);

        // Sort: Active auctions first (by auction date), then inactive auctions (by auction date)
        // Extract date for comparison
        const getAuctionDate = (auction) => {
            if (auction.normalizedDate) {
                return new Date(auction.normalizedDate).getTime();
            }
            if (auction.date) {
                const germanDateMatch = auction.date.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
                if (germanDateMatch) {
                    const [, day, month, year] = germanDateMatch;
                    return new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`).getTime();
                }
            }
            return 0;
        };

        relevantAuctions.sort((a, b) => {
            // First sort by active status (active = 1, inactive = 0)
            // Active auctions come first
            if (a.active !== b.active) {
                return (b.active || 0) - (a.active || 0);
            }
            
            // Then sort by auction date (newest first within each group)
            const dateA = getAuctionDate(a);
            const dateB = getAuctionDate(b);
            return dateB - dateA;
        });

        res.json({ auctions: relevantAuctions });
    } catch (error) {
        logger.error('Failed to get auctions:', error);
        res.status(500).json({ error: 'Failed to get auctions' });
    }
});

module.exports = { router, initialize };

