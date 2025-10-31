#!/usr/bin/env node

/**
 * Single-run script for cron job execution
 * This script runs once, checks for new auctions, and exits
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');
const Database = require('./src/services/database');
const EmailService = require('./src/services/emailService');
const logger = require('./src/utils/logger');

async function runOnce() {
    logger.info('='.repeat(60));
    logger.info('Starting Foreclosure Notifier - Single Run');
    logger.info('='.repeat(60));

    try {
        // Initialize services
        const crawler = new Crawler();
        const database = new Database();
        const emailService = new EmailService();

        await database.initialize();
        logger.info('Database initialized');

        await emailService.initialize();
        logger.info('Email service initialized');

        // Get target websites
        const targetWebsites = process.env.TARGET_WEBSITES?.split(',') || [];
        
        if (targetWebsites.length === 0) {
            logger.warn('No target websites configured');
            await database.close();
            return;
        }

        logger.info(`Crawling ${targetWebsites.length} website(s)`);

        // Process each website
        for (const website of targetWebsites) {
            logger.info(`Crawling: ${website}`);

            try {
                const allAuctions = await crawler.crawlWebsite(website);
                logger.info(`Found ${allAuctions.length} total auctions`);

                if (allAuctions.length > 0) {
                    // Save to database (only new ones will be inserted)
                    const newCount = await database.saveAuctions(allAuctions);

                    if (newCount > 0) {
                        logger.info(`Detected ${newCount} NEW auctions`);

                        // Get only the new auctions for email
                        const newAuctions = allAuctions.filter(auction => auction.isNew);

                        if (newAuctions.length !== newCount) {
                            logger.warn(`Expected ${newCount} new auctions, but identified ${newAuctions.length}. Proceeding with identified new auctions.`);
                        }

                        // Send email notification
                        await emailService.sendNotification(newAuctions);
                        logger.info(`Email sent with ${newAuctions.length} new auctions`);
                    } else {
                        logger.info('No new auctions - no email sent');
                    }

                    // Log crawl history
                    await database.logCrawlHistory(website, allAuctions.length, newCount);
                } else {
                    logger.info('No auctions found on website');
                }

            } catch (error) {
                logger.error(`Error crawling ${website}:`, error);
            }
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

// Run the script
runOnce().catch(error => {
    logger.error('Unexpected error:', error);
    process.exit(1);
});


