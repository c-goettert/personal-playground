#!/usr/bin/env node

/**
 * Script to import postal codes and municipalities from CSV to JSON
 * Usage: node scripts/import-postal-codes.js
 * 
 * This script reads CSV data and writes it to data/municipalities.json
 */

const fs = require('fs');
const path = require('path');
const logger = require('../src/utils/logger');

const COURT_ID = 'mannheim';
const MUNICIPALITIES_FILE = path.join(__dirname, '../data/municipalities.json');

async function importPostalCodes() {
    // Try multiple possible paths
    const possiblePaths = [
        path.join(__dirname, '../../Downloads/Amtsgericht_Mannheim_Zustaendigkeit_Zwangsversteigerung.csv'),
        path.join(__dirname, '../../../Downloads/Amtsgericht_Mannheim_Zustaendigkeit_Zwangsversteigerung.csv'),
        path.join(process.cwd(), 'Amtsgericht_Mannheim_Zustaendigkeit_Zwangsversteigerung.csv'),
    ];
    
    let csvPath = null;
    for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
            csvPath = p;
            break;
        }
    }
    
    if (!csvPath) {
        logger.error('CSV file not found. Tried:');
        possiblePaths.forEach(p => logger.info(`  - ${p}`));
        logger.info('Please place the CSV file in one of these locations or run the script from the project root.');
        process.exit(1);
    }
    
    logger.info(`Using CSV file: ${csvPath}`);

    try {
        // Read CSV file
        const csvContent = fs.readFileSync(csvPath, 'utf-8');
        const lines = csvContent.split('\n').filter(line => line.trim());
        
        // Skip header
        const dataLines = lines.slice(1);

        let imported = 0;
        let skipped = 0;

        // Group by municipality
        const municipalityMap = {};
        
        for (const line of dataLines) {
            if (!line.trim()) continue;
            
            const [postalCode, municipality] = line.split(',').map(s => s.trim());
            
            if (!postalCode || !municipality) {
                skipped++;
                continue;
            }

            if (!municipalityMap[municipality]) {
                municipalityMap[municipality] = [];
            }
            municipalityMap[municipality].push(postalCode);
            imported++;
        }

        // Load existing JSON or create new structure
        let municipalitiesData = {};
        if (fs.existsSync(MUNICIPALITIES_FILE)) {
            try {
                const existingContent = fs.readFileSync(MUNICIPALITIES_FILE, 'utf-8');
                municipalitiesData = JSON.parse(existingContent);
            } catch (error) {
                logger.warn('Failed to read existing municipalities.json, creating new file');
                municipalitiesData = {};
            }
        }

        // Update or add court data
        municipalitiesData[COURT_ID] = municipalityMap;

        // Ensure data directory exists
        const dataDir = path.dirname(MUNICIPALITIES_FILE);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }

        // Write to JSON file
        fs.writeFileSync(
            MUNICIPALITIES_FILE,
            JSON.stringify(municipalitiesData, null, 2),
            'utf-8'
        );

        logger.info(`Import completed: ${imported} postal codes imported, ${skipped} skipped`);
        logger.info(`Municipalities: ${Object.keys(municipalityMap).join(', ')}`);
        logger.info(`Data written to: ${MUNICIPALITIES_FILE}`);

    } catch (error) {
        logger.error('Import failed:', error);
        process.exit(1);
    }
}

importPostalCodes();

