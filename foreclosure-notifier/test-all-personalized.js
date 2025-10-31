#!/usr/bin/env node

/**
 * Test script to send personalized newsletters with ALL auctions from database
 * This sends newsletters to all users based on their subscriptions
 * For development/testing purposes only
 */

require('dotenv').config();
const CrawlerManager = require('./src/services/crawlerManager');
const Database = require('./src/services/database');
const EmailService = require('./src/services/emailService');
const MunicipalityService = require('./src/services/municipalityService');
const logger = require('./src/utils/logger');

async function testAllPersonalized() {
    logger.info('='.repeat(60));
    logger.info('TEST: Sending personalized newsletters with ALL auctions');
    logger.info('='.repeat(60));
    logger.warn('⚠️  This is a TEST script - will send emails to all users!');

    try {
        // Initialize services
        const crawlerManager = new CrawlerManager();
        const database = new Database();
        const emailService = new EmailService();
        const municipalityService = new MunicipalityService(database);

        await database.initialize();
        logger.info('Database initialized');

        await emailService.initialize();
        logger.info('Email service initialized');

        municipalityService.loadMunicipalities();
        logger.info('Municipality service initialized');

        await crawlerManager.initialize(database);
        logger.info('Crawler manager initialized');

        // Get ALL auctions from database (not just new ones)
        logger.info('Fetching all auctions from database...');
        const allAuctions = await database.getAllAuctions();
        logger.info(`Found ${allAuctions.length} total auctions in database`);

        if (allAuctions.length === 0) {
            logger.warn('No auctions found in database. Run the crawler first with: npm start');
            await database.close();
            return;
        }

        // Send personalized newsletters to all users based on their subscriptions
        await sendPersonalizedNewsletters(allAuctions, database, emailService, municipalityService);

        // Close database connection
        await database.close();
        logger.info('Database connection closed');

        logger.info('='.repeat(60));
        logger.info('TEST completed successfully');
        logger.info('='.repeat(60));

        process.exit(0);

    } catch (error) {
        logger.error('Fatal error during test:', error);
        process.exit(1);
    }
}


/**
 * Sends personalized newsletters to users based on their subscriptions
 * @param {Array} allAuctions - Array of all auction objects
 * @param {Database} database - Database instance
 * @param {EmailService} emailService - Email service instance
 * @param {MunicipalityService} municipalityService - Municipality service instance
 */
async function sendPersonalizedNewsletters(allAuctions, database, emailService, municipalityService) {
    // Group auctions by court and postal code
    const auctionsByPostalCode = {};

    for (const auction of allAuctions) {
        if (!auction.postalCode || !auction.courtId) {
            logger.warn(`Auction ${auction.id} missing postalCode or courtId, skipping`);
            continue;
        }

        const key = `${auction.courtId}:${auction.postalCode}`;
        if (!auctionsByPostalCode[key]) {
            auctionsByPostalCode[key] = [];
        }
        auctionsByPostalCode[key].push(auction);
    }

    logger.info(`Grouped auctions into ${Object.keys(auctionsByPostalCode).length} postal code groups`);

    // Get all users with subscriptions
    const allUsers = await getAllUsersWithSubscriptions(database);
    logger.info(`Found ${allUsers.length} users with subscriptions`);

    // Track which users we've already sent emails to (to avoid duplicates)
    const usersProcessed = new Set();
    let totalEmailsSent = 0;

    // Process each user
    for (const userEmail of allUsers) {
        if (usersProcessed.has(userEmail)) {
            continue;
        }

        try {
            // Get user's subscriptions
            const userSubscriptions = await database.getUserSubscriptions(userEmail);
            
            if (userSubscriptions.length === 0) {
                continue;
            }

            // Find all relevant auctions for this user
            const relevantAuctions = new Map(); // Use Map to avoid duplicates

            for (const auction of allAuctions) {
                if (!auction.postalCode || !auction.courtId) continue;

                // Check if user subscribed to this postal code or area
                for (const sub of userSubscriptions) {
                    if (sub.court_id !== auction.courtId) continue;
                    
                    // Direct postal code subscription
                    if (sub.postal_code === auction.postalCode) {
                        relevantAuctions.set(auction.id, auction);
                        continue;
                    }
                    
                    // Area subscription - check if postal code belongs to area
                    if (sub.area_name && !sub.postal_code) {
                        // Check if this postal code belongs to the subscribed area using MunicipalityService
                        if (municipalityService.isPostalCodeInMunicipality(auction.postalCode, sub.area_name, sub.court_id)) {
                            relevantAuctions.set(auction.id, auction);
                        }
                    }
                }
            }

            // Convert Map to Array
            const relevantAuctionsArray = Array.from(relevantAuctions.values());

            if (relevantAuctionsArray.length > 0) {
                try {
                    logger.info(`Sending newsletter to ${userEmail} with ${relevantAuctionsArray.length} auctions`);
                    await emailService.sendPersonalizedNewsletter(userEmail, relevantAuctionsArray);
                    usersProcessed.add(userEmail);
                    totalEmailsSent++;
                    logger.info(`✅ Newsletter sent to ${userEmail}`);
                } catch (error) {
                    logger.error(`❌ Failed to send newsletter to ${userEmail}:`, error);
                }
            } else {
                logger.info(`No relevant auctions for ${userEmail}`);
            }
        } catch (error) {
            logger.error(`Error processing user ${userEmail}:`, error);
        }
    }

    logger.info(`📧 Sent personalized newsletters to ${totalEmailsSent} users`);
}

/**
 * Gets all users who have at least one subscription
 * @param {Database} database - Database instance
 * @returns {Promise<Array<string>>} Array of user email addresses
 */
async function getAllUsersWithSubscriptions(database) {
    return new Promise((resolve, reject) => {
        database.db.all(
            'SELECT DISTINCT user_email FROM user_subscriptions',
            [],
            (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows.map(row => row.user_email));
                }
            }
        );
    });
}

// Run the test
testAllPersonalized().catch(error => {
    logger.error('Unexpected error:', error);
    process.exit(1);
});

