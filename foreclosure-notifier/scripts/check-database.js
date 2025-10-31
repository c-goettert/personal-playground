#!/usr/bin/env node

/**
 * Script to check what auctions are in the database
 * Usage: node scripts/check-database.js
 */

require('dotenv').config();
const Database = require('../src/services/database');
const logger = require('../src/utils/logger');

async function checkDatabase() {
    const database = new Database();
    
    try {
        await database.initialize();
        logger.info('Database initialized');

        // Get all auctions
        const allAuctions = await database.getAllAuctions();
        logger.info(`\nTotal auctions in database: ${allAuctions.length}`);

        if (allAuctions.length > 0) {
            // Group by court_id
            const byCourt = {};
            const byPostalCode = {};
            
            allAuctions.forEach(auction => {
                const courtId = auction.courtId || 'unknown';
                const postalCode = auction.postalCode || 'no-plz';
                
                if (!byCourt[courtId]) {
                    byCourt[courtId] = [];
                }
                byCourt[courtId].push(auction);
                
                if (!byPostalCode[postalCode]) {
                    byPostalCode[postalCode] = [];
                }
                byPostalCode[postalCode].push(auction);
            });

            logger.info('\n=== Auctions by Court ===');
            for (const [courtId, auctions] of Object.entries(byCourt)) {
                logger.info(`${courtId}: ${auctions.length} auctions`);
            }

            logger.info('\n=== Sample auctions (first 5) ===');
            allAuctions.slice(0, 5).forEach((auction, idx) => {
                logger.info(`\n${idx + 1}. ${auction.title || 'No title'}`);
                logger.info(`   Court ID: ${auction.courtId || 'NOT SET'}`);
                logger.info(`   Postal Code: ${auction.postalCode || 'NOT SET'}`);
                logger.info(`   Address: ${auction.address || 'N/A'}`);
                logger.info(`   Date: ${auction.date || 'N/A'}`);
            });

            // Check for Mannheim court
            const mannheimAuctions = allAuctions.filter(a => a.courtId === 'mannheim');
            logger.info(`\n=== Mannheim auctions: ${mannheimAuctions.length} ===`);
            
            if (mannheimAuctions.length > 0) {
                logger.info('\nSample Mannheim auctions:');
                mannheimAuctions.slice(0, 3).forEach((auction, idx) => {
                    logger.info(`\n${idx + 1}. ${auction.title || 'No title'}`);
                    logger.info(`   Postal Code: ${auction.postalCode || 'NOT SET'}`);
                    logger.info(`   Address: ${auction.address || 'N/A'}`);
                });
            } else {
                logger.warn('\n⚠️  No auctions found with courtId="mannheim"');
                logger.info('This could mean:');
                logger.info('  1. No auctions have been crawled yet');
                logger.info('  2. courtId is not being set during crawl');
                logger.info('  3. courtId is stored with a different value');
            }
        } else {
            logger.warn('\n⚠️  Database is empty - no auctions found');
            logger.info('You need to run the crawler first: npm start');
        }

        await database.close();
        logger.info('\nDatabase connection closed');

    } catch (error) {
        logger.error('Failed to check database:', error);
        await database.close();
        process.exit(1);
    }
}

checkDatabase();

