#!/usr/bin/env node

/**
 * Single-run script for cron job execution
 * This script runs once, checks for new auctions, and exits
 */

require('dotenv').config();
const CrawlerManager = require('./src/services/crawlerManager');
const Database = require('./src/services/database');
const EmailService = require('./src/services/emailService');
const MunicipalityService = require('./src/services/municipalityService');
const logger = require('./src/utils/logger');

async function runOnce() {
    logger.info('='.repeat(60));
    logger.info('Starting Foreclosure Notifier - Single Run');
    logger.info('='.repeat(60));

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

        // Crawl all configured courts
        const allAuctions = await crawlerManager.crawlAllCourts();
        logger.info(`Found ${allAuctions.length} total auctions across all courts`);

        if (allAuctions.length > 0) {
            // Save to database (only new ones will be inserted)
            const newCount = await database.saveAuctions(allAuctions);
            logger.info(`Saved ${newCount} new auctions to database`);

            if (newCount > 0) {
                // Get only the new auctions
                const newAuctions = allAuctions.filter(auction => auction.isNew);

                if (newAuctions.length !== newCount) {
                    logger.warn(`Expected ${newCount} new auctions, but identified ${newAuctions.length}. Proceeding with identified new auctions.`);
                }

                // Send personalized newsletters to users based on their subscriptions
                await sendPersonalizedNewsletters(newAuctions, database, emailService, municipalityService);
            } else {
                logger.info('No new auctions - no emails sent');
            }

            // Log crawl history for each court
            const courts = crawlerManager.getCourts();
            for (const court of courts) {
                const courtAuctions = allAuctions.filter(a => a.courtId === court.id);
                const courtNewAuctions = courtAuctions.filter(a => a.isNew).length;
                await database.logCrawlHistory(court.url, courtAuctions.length, courtNewAuctions);
            }
        } else {
            logger.info('No auctions found');
        }

        // Close database connection
        await database.close();
        logger.info('Database connection closed');

        logger.info('='.repeat(60));
        logger.info('Foreclosure Notifier - Run completed successfully');
        logger.info('='.repeat(60));

        process.exit(0);

    } catch (error) {
        logger.error('Fatal error during execution:', error);
        process.exit(1);
    }
}

/**
 * Sends personalized newsletters to users based on their subscriptions
 * @param {Array} newAuctions - Array of new auction objects
 * @param {Database} database - Database instance
 * @param {EmailService} emailService - Email service instance
 * @param {MunicipalityService} municipalityService - Municipality service instance
 */
async function sendPersonalizedNewsletters(newAuctions, database, emailService, municipalityService) {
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

// Run the script
runOnce().catch(error => {
    logger.error('Unexpected error:', error);
    process.exit(1);
});


