#!/usr/bin/env node

/**
 * Script to update existing auctions with images by re-crawling
 * Usage: node scripts/update-auction-images.js
 */

require('dotenv').config();
const CrawlerManager = require('../src/services/crawlerManager');
const Database = require('../src/services/database');
const logger = require('../src/utils/logger');

async function updateAuctionImages() {
    const database = new Database();
    const crawlerManager = new CrawlerManager();
    
    try {
        await database.initialize();
        logger.info('Database initialized');

        await crawlerManager.initialize(database);
        logger.info('Crawler manager initialized');

        // Crawl all courts to get fresh data with images
        logger.info('Starting crawl to update auction images...');
        const allAuctions = await crawlerManager.crawlAllCourts();
        logger.info(`Found ${allAuctions.length} auctions from crawl`);

        let updatedCount = 0;
        let newCount = 0;
        let skippedCount = 0;

        for (const auction of allAuctions) {
            try {
                const result = await database.updateOrInsertAuction(auction);
                if (result.new) {
                    newCount++;
                    logger.info(`Inserted new auction: ${auction.title}`);
                } else {
                    updatedCount++;
                    if (auction.image || (auction.details && auction.details.image)) {
                        logger.info(`Updated auction with image: ${auction.title}`);
                    } else {
                        logger.debug(`Updated auction (no image): ${auction.title}`);
                    }
                }
            } catch (error) {
                logger.error(`Failed to update auction ${auction.id}:`, error);
                skippedCount++;
            }
        }

        logger.info(`\nUpdate complete:`);
        logger.info(`  - Updated: ${updatedCount} auctions`);
        logger.info(`  - New: ${newCount} auctions`);
        logger.info(`  - Skipped: ${skippedCount} auctions`);

        await database.close();
        logger.info('Database connection closed');

    } catch (error) {
        logger.error('Failed to update auction images:', error);
        await database.close();
        process.exit(1);
    }
}

updateAuctionImages();

