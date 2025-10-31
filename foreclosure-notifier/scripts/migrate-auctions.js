#!/usr/bin/env node

/**
 * Script to migrate existing auctions:
 * - Set courtId for Mannheim auctions (based on address or other criteria)
 * - Extract postalCode from address if missing
 * Usage: node scripts/migrate-auctions.js
 */

require('dotenv').config();
const Database = require('../src/services/database');
const MunicipalityService = require('../src/services/municipalityService');
const logger = require('../src/utils/logger');
const fs = require('fs');
const path = require('path');

async function migrateAuctions() {
    const database = new Database();
    const municipalityService = new MunicipalityService(database);
    
    try {
        await database.initialize();
        municipalityService.loadMunicipalities();
        logger.info('Database and municipality service initialized');

        // Get all Mannheim postal codes from municipalities.json
        const mannheimPostalCodes = new Set();
        const municipalities = municipalityService.getMunicipalitiesByCourt('mannheim');
        const postalCodes = municipalityService.getPostalCodesByCourt('mannheim');
        postalCodes.forEach(pc => {
            if (pc.postal_code) {
                mannheimPostalCodes.add(pc.postal_code);
            }
        });
        
        logger.info(`Loaded ${mannheimPostalCodes.size} Mannheim postal codes from municipalities.json`);

        // Get all auctions
        const allAuctions = await database.getAllAuctions();
        logger.info(`Found ${allAuctions.length} auctions to check`);

        let updatedCount = 0;
        let skippedCount = 0;

        for (const auction of allAuctions) {
            let needsUpdate = false;
            let courtId = auction.courtId;
            let postalCode = auction.postalCode;

            // Extract postal code from address if missing
            if (!postalCode && auction.address) {
                const postalCodeMatch = auction.address.match(/\b(\d{5})\b/);
                if (postalCodeMatch) {
                    postalCode = postalCodeMatch[1];
                    needsUpdate = true;
                    logger.info(`Extracted postal code ${postalCode} from address: ${auction.address}`);
                }
            }

            // Set courtId for Mannheim if missing
            if (!courtId || courtId === 'unknown' || courtId === null) {
                // Check postal code first
                if (postalCode && mannheimPostalCodes.has(postalCode)) {
                    courtId = 'mannheim';
                    needsUpdate = true;
                    logger.info(`Set courtId=mannheim for postal code ${postalCode}`);
                }
                // Check address for Mannheim area names as fallback
                else if (auction.address) {
                    const addressLower = auction.address.toLowerCase();
                    // Check if address contains any Mannheim municipality name
                    for (const municipality of municipalities) {
                        if (addressLower.includes(municipality.toLowerCase())) {
                            courtId = 'mannheim';
                            needsUpdate = true;
                            logger.info(`Set courtId=mannheim for municipality ${municipality} in address: ${auction.address}`);
                            break;
                        }
                    }
                }
            }

            // Update auction in database if needed
            if (needsUpdate) {
                try {
                    const updateData = {};
                    if (courtId && courtId !== auction.courtId) {
                        updateData.courtId = courtId;
                    }
                    if (postalCode && postalCode !== auction.postalCode) {
                        updateData.postalCode = postalCode;
                    }
                    
                    if (Object.keys(updateData).length > 0) {
                        await database.updateAuction(auction.id, updateData);
                        updatedCount++;
                        logger.info(`Updated auction ${auction.id}: ${JSON.stringify(updateData)}`);
                    } else {
                        skippedCount++;
                    }
                } catch (error) {
                    logger.error(`Failed to update auction ${auction.id}:`, error);
                    skippedCount++;
                }
            } else {
                skippedCount++;
            }
        }

        logger.info(`\nMigration complete:`);
        logger.info(`  - Updated: ${updatedCount} auctions`);
        logger.info(`  - Skipped: ${skippedCount} auctions`);

        await database.close();
        logger.info('Database connection closed');

    } catch (error) {
        logger.error('Failed to migrate auctions:', error);
        await database.close();
        process.exit(1);
    }
}

migrateAuctions();

