#!/usr/bin/env node

/**
 * Script to send personalized newsletters to users based on their subscriptions
 * - Loads active auctions since last newsletter (or last 24 hours)
 * - Sends personalized newsletters based on user subscriptions
 * 
 * Usage: npm run send-newsletters
 */

require('dotenv').config();
const Database = require('../src/services/database');
const EmailService = require('../src/services/emailService');
const MunicipalityService = require('../src/services/municipalityService');
const logger = require('../src/utils/logger');

/**
 * Sends personalized newsletters to users based on their subscriptions
 * @param {Array} newAuctions - Array of new auction objects
 * @param {Database} database - Database instance
 * @param {EmailService} emailService - Email service instance
 * @param {MunicipalityService} municipalityService - Municipality service instance
 */
async function sendPersonalizedNewsletters(newAuctions, database, emailService, municipalityService) {
    if (!newAuctions || newAuctions.length === 0) {
        logger.info('No new auctions to send newsletters for');
        return;
    }

    // Group auctions by court and postal code
    const auctionsByPostalCode = {};

    for (const auction of newAuctions) {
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

    // Track which users we've already sent emails to (to avoid duplicates)
    const usersProcessed = new Set();

    // For each postal code, find subscribers and send them relevant auctions
    for (const [key, auctions] of Object.entries(auctionsByPostalCode)) {
        const [courtId, postalCode] = key.split(':');

        try {
            // Get all subscribers for this postal code
            const subscribers = await database.getSubscribersForPostalCode(postalCode, courtId, municipalityService);

            for (const userEmail of subscribers) {
                if (usersProcessed.has(userEmail)) {
                    // User already received an email, skip
                    continue;
                }

                // Get all auctions this user should receive (based on all their subscriptions)
                const userSubscriptions = await database.getUserSubscriptions(userEmail);
                const relevantAuctions = new Map(); // Use Map to avoid duplicates

                for (const auction of newAuctions) {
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
                        await emailService.sendPersonalizedNewsletter(userEmail, relevantAuctionsArray);
                        usersProcessed.add(userEmail);
                        logger.info(`Sent personalized newsletter to ${userEmail} with ${relevantAuctionsArray.length} auctions`);
                    } catch (error) {
                        logger.error(`Failed to send newsletter to ${userEmail}:`, error);
                    }
                }
            }
        } catch (error) {
            logger.error(`Error processing postal code ${postalCode} for court ${courtId}:`, error);
        }
    }

    logger.info(`Sent personalized newsletters to ${usersProcessed.size} users`);
}

async function sendNewsletters() {
    logger.info('='.repeat(60));
    logger.info('Starting Newsletter Sending Process');
    logger.info('='.repeat(60));

    const database = new Database();
    const emailService = new EmailService();
    const municipalityService = new MunicipalityService(database);

    try {
        // Initialize services
        await database.initialize();
        logger.info('Database initialized');

        await emailService.initialize();
        logger.info('Email service initialized');

        municipalityService.loadMunicipalities();
        logger.info('Municipality service initialized');

        // Load active auctions created in the last 24 hours
        // (Alternative: track lastNewsletterSent timestamp in database)
        logger.info('Loading active auctions from last 24 hours...');
        const allActiveAuctions = await database.getActiveAuctions();
        
        // Filter auctions created in last 24 hours
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const recentAuctions = allActiveAuctions.filter(auction => {
            if (!auction.crawledAt) return false;
            const crawledDate = new Date(auction.crawledAt);
            return crawledDate >= yesterday;
        });

        logger.info(`Found ${recentAuctions.length} active auctions from last 24 hours (out of ${allActiveAuctions.length} total active)`);

        if (recentAuctions.length > 0) {
            // Send personalized newsletters
            await sendPersonalizedNewsletters(recentAuctions, database, emailService, municipalityService);
        } else {
            logger.info('No recent active auctions - no newsletters sent');
        }

        // Close database connection
        await database.close();
        logger.info('Database connection closed');

        logger.info('='.repeat(60));
        logger.info('Newsletter Sending Process completed successfully');
        logger.info('='.repeat(60));

        process.exit(0);

    } catch (error) {
        logger.error('Fatal error during newsletter sending:', error);
        await database.close();
        process.exit(1);
    }
}

// Run the script
sendNewsletters().catch(error => {
    logger.error('Unexpected error:', error);
    process.exit(1);
});

