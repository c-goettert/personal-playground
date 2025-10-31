#!/usr/bin/env node

/**
 * Debug Script: Complete refresh crawl
 * - Deletes all auctions for specified court(s)
 * - Performs a fresh crawl
 * - Useful for testing crawler improvements without old data interfering
 * 
 * Usage:
 *   npm run debug-refresh              # Deletes all auctions for all courts
 *   npm run debug-refresh mannheim     # Deletes all auctions for Mannheim only
 *   npm run debug-refresh -- --active-only  # Only delete active auctions
 */

require('dotenv').config();
const Database = require('../src/services/database');
const CrawlerManager = require('../src/services/crawlerManager');
const MunicipalityService = require('../src/services/municipalityService');
const LinkValidator = require('../src/services/linkValidator');
const logger = require('../src/utils/logger');

async function debugRefreshCrawl() {
    logger.info('='.repeat(60));
    logger.info('Debug Refresh Crawl - Complete Refresh');
    logger.info('='.repeat(60));

    // Parse command line arguments
    const args = process.argv.slice(2);
    const courtId = args.find(arg => !arg.startsWith('--')) || null;
    const activeOnly = args.includes('--active-only');

    if (courtId) {
        logger.info(`Target court: ${courtId}`);
    } else {
        logger.info('Target: All courts');
    }

    if (activeOnly) {
        logger.info('Mode: Active auctions only');
    } else {
        logger.info('Mode: All auctions');
    }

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

        // Step 1: Delete all auctions for specified court(s)
        logger.info('');
        logger.info('Step 1: Deleting existing auctions...');
        
        let deletedCount = 0;
        if (courtId) {
            deletedCount = await database.deleteAllAuctionsForCourt(courtId, activeOnly);
            logger.info(`Deleted ${deletedCount} auctions for court: ${courtId}`);
        } else {
            deletedCount = await database.deleteAllAuctions(activeOnly);
            logger.info(`Deleted ${deletedCount} auctions for all courts`);
        }

        logger.info('');
        logger.info('Step 2: Starting fresh crawl...');
        logger.info('='.repeat(60));

        // Step 2: Perform crawl (only for specified court if given)
        let allAuctions = [];
        if (courtId) {
            logger.info(`Crawling court: ${courtId}`);
            const courtAuctions = await crawlerManager.crawlCourtById(courtId);
            allAuctions = courtAuctions || [];
            logger.info(`Found ${allAuctions.length} auctions for ${courtId}`);
        } else {
            logger.info('Crawling all configured courts...');
            allAuctions = await crawlerManager.crawlAllCourts();
            logger.info(`Found ${allAuctions.length} total auctions across all courts`);
        }

        if (allAuctions.length > 0) {
            // Step 3: Save all crawled auctions
            logger.info('');
            logger.info('Step 3: Saving crawled auctions...');
            let newCount = 0;
            let updatedCount = 0;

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
                            logger.info(`Reactivated auction: ${auction.title} (${auction.courtId})`);
                            updatedCount++;
                        } else if (result.updated) {
                            updatedCount++;
                            logger.debug(`Updated auction: ${auction.title} (${auction.courtId})`);
                        }
                    } else {
                        // Check if there's a duplicate by link
                        if (auction.link) {
                            const existingByLink = existingAuctions.find(a => a.link === auction.link);
                            if (existingByLink) {
                                logger.warn(`Duplicate by link found: ${auction.title} -> updating existing: ${existingByLink.title}`);
                                // Update the existing auction by link
                                const wasDeactivated = existingByLink.active === 0;
                                const result = await database.updateOrInsertAuction(auction);
                                if (wasDeactivated && result.updated) {
                                    await database.reactivateAuction(existingByLink.id);
                                    logger.info(`Reactivated duplicate auction: ${auction.title} (${auction.courtId})`);
                                }
                                updatedCount++;
                                continue;
                            }
                        }
                        
                        // New auction - save it
                        const result = await database.updateOrInsertAuction(auction);
                        if (result.new) {
                            newCount++;
                            logger.info(`New auction: ${auction.title} (${auction.courtId}) | Link: ${auction.link || 'NO LINK'}`);
                        } else {
                            updatedCount++;
                            logger.info(`Inserted auction (already existed): ${auction.title} (${auction.courtId})`);
                        }
                    }
                } catch (error) {
                    logger.error(`Failed to save auction ${auction.id} (${auction.title}):`, error);
                }
            }

            logger.info(`Saved ${newCount} new auctions, updated ${updatedCount} existing auctions`);

            // Step 4: Validate links
            logger.info('');
            logger.info('Step 4: Validating links...');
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
            }

            // Step 5: Log statistics
            logger.info('');
            logger.info('Step 5: Final statistics...');
            const finalActiveAuctions = await database.getActiveAuctions();
            const finalCourtAuctions = courtId 
                ? finalActiveAuctions.filter(a => a.courtId === courtId)
                : finalActiveAuctions;
            
            logger.info(`Total active auctions: ${finalActiveAuctions.length}`);
            if (courtId) {
                logger.info(`Active auctions for ${courtId}: ${finalCourtAuctions.length}`);
            }

            // Log auctions without links
            const auctionsWithoutLinks = finalCourtAuctions.filter(a => !a.link);
            if (auctionsWithoutLinks.length > 0) {
                logger.warn(`WARNING: ${auctionsWithoutLinks.length} auctions without links:`);
                auctionsWithoutLinks.forEach(a => {
                    logger.warn(`  - ${a.title} (ID: ${a.id})`);
                });
            }
        } else {
            logger.warn('No auctions found during crawl!');
        }

        // Close database connection
        await database.close();
        logger.info('Database connection closed');

        logger.info('');
        logger.info('='.repeat(60));
        logger.info('Debug Refresh Crawl completed successfully');
        logger.info('='.repeat(60));

        process.exit(0);

    } catch (error) {
        logger.error('Fatal error during debug refresh crawl:', error);
        await database.close();
        process.exit(1);
    }
}

// Run the script
debugRefreshCrawl().catch(error => {
    logger.error('Unexpected error:', error);
    process.exit(1);
});

