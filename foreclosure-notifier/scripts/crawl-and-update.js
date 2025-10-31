#!/usr/bin/env node

/**
 * Script to crawl all configured courts and update the database
 * - Crawls all courts
 * - Saves new auctions (as active)
 * - Updates existing auctions (reactivates if they were deactivated)
 * - Deactivates expired auctions
 * - Validates links and deactivates auctions with invalid links
 * - Deletes old deactivated auctions (>2 weeks)
 * 
 * Usage: npm run crawl
 */

require('dotenv').config();
const CrawlerManager = require('../src/services/crawlerManager');
const Database = require('../src/services/database');
const MunicipalityService = require('../src/services/municipalityService');
const LinkValidator = require('../src/services/linkValidator');
const logger = require('../src/utils/logger');

async function crawlAndUpdate() {
    logger.info('='.repeat(60));
    logger.info('Starting Crawl and Update Process');
    logger.info('='.repeat(60));

    const database = new Database();
    const crawlerManager = new CrawlerManager();
    const municipalityService = new MunicipalityService(database);
    const linkValidator = new LinkValidator();

    try {
        // Initialize services
        await database.initialize();
        logger.info('Database initialized');

        municipalityService.loadMunicipalities();
        logger.info('Municipality service initialized');

        await crawlerManager.initialize(database);
        logger.info('Crawler manager initialized');

        // Step 1: Crawl all configured courts
        logger.info('Step 1: Crawling all configured courts...');
        const allAuctions = await crawlerManager.crawlAllCourts();
        logger.info(`Found ${allAuctions.length} total auctions across all courts`);

        if (allAuctions.length > 0) {
            // Step 2: Save/update auctions
            logger.info('Step 2: Saving and updating auctions...');
            let newCount = 0;
            let updatedCount = 0;
            let reactivatedCount = 0;

            // First, get all existing auction IDs for quick lookup
            const existingAuctions = await database.getAllAuctions(false);
            const existingAuctionMap = new Map(existingAuctions.map(a => [a.id, a]));

            for (const auction of allAuctions) {
                try {
                    const existingAuction = existingAuctionMap.get(auction.id);

                    if (existingAuction) {
                        // Update existing auction (including reactivation if it was deactivated)
                        const wasDeactivated = existingAuction.active === 0;
                        const result = await database.updateOrInsertAuction(auction);
                        
                        if (wasDeactivated && result.updated) {
                            // Reactivate if it was deactivated but is now available again
                            await database.reactivateAuction(auction.id);
                            reactivatedCount++;
                            logger.info(`Reactivated auction: ${auction.title}`);
                        } else if (result.updated) {
                            updatedCount++;
                        }
                    } else {
                        // New auction - save it
                        await database.updateOrInsertAuction(auction);
                        newCount++;
                        logger.info(`New auction: ${auction.title}`);
                    }
                } catch (error) {
                    logger.error(`Failed to save/update auction ${auction.id}:`, error);
                }
            }

            logger.info(`Saved ${newCount} new auctions, updated ${updatedCount} existing auctions, reactivated ${reactivatedCount} auctions`);

            // Step 3: Deactivate expired auctions
            logger.info('Step 3: Deactivating expired auctions...');
            const expiredCount = await database.deactivateExpiredAuctions();
            logger.info(`Deactivated ${expiredCount} expired auctions`);

            // Step 4: Validate links of active auctions
            logger.info('Step 4: Validating links of active auctions...');
            const activeAuctions = await database.getActiveAuctions();
            const auctionsWithLinks = activeAuctions.filter(a => a.link);
            
            if (auctionsWithLinks.length > 0) {
                logger.info(`Validating ${auctionsWithLinks.length} active auctions with links...`);
                const invalidLinkIds = await linkValidator.validateLinks(auctionsWithLinks);
                
                if (invalidLinkIds.length > 0) {
                    const invalidCount = await database.deactivateAuctionsWithInvalidLinks(invalidLinkIds);
                    logger.info(`Deactivated ${invalidCount} auctions with invalid links`);
                } else {
                    logger.info('All links are valid');
                }
            } else {
                logger.info('No active auctions with links to validate');
            }

            // Step 5: Delete old deactivated auctions (>2 weeks)
            logger.info('Step 5: Deleting old deactivated auctions (>2 weeks)...');
            const deletedCount = await database.deleteOldDeactivatedAuctions(14);
            logger.info(`Deleted ${deletedCount} old deactivated auctions`);

            // Step 6: Log crawl history
            logger.info('Step 6: Logging crawl history...');
            const courts = crawlerManager.getCourts();
            for (const court of courts) {
                const courtAuctions = allAuctions.filter(a => a.courtId === court.id);
                await database.logCrawlHistory(court.url, courtAuctions.length, newCount);
            }
        } else {
            logger.info('No auctions found during crawl');
            
            // Still check for expired/invalid auctions even if no new ones found
            logger.info('Deactivating expired auctions...');
            await database.deactivateExpiredAuctions();
            
            logger.info('Deleting old deactivated auctions...');
            await database.deleteOldDeactivatedAuctions(14);
        }

        // Close database connection
        await database.close();
        logger.info('Database connection closed');

        logger.info('='.repeat(60));
        logger.info('Crawl and Update Process completed successfully');
        logger.info('='.repeat(60));

        process.exit(0);

    } catch (error) {
        logger.error('Fatal error during crawl and update:', error);
        await database.close();
        process.exit(1);
    }
}

// Note: getExistingAuctions is already defined in Database class

// Run the script
crawlAndUpdate().catch(error => {
    logger.error('Unexpected error:', error);
    process.exit(1);
});

