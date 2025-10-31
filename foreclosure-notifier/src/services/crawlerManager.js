const logger = require('../utils/logger');
const crawlerFactory = require('./crawlers/crawlerFactory');
const Database = require('./database');
const fs = require('fs');
const path = require('path');

/**
 * Manages crawling for all configured courts
 * Replaces the old crawler.js with a modular approach
 */
class CrawlerManager {
    constructor() {
        this.courts = [];
        this.database = null;
    }

    /**
     * Initialize crawler manager with court configurations
     * @param {Database} database - Database instance
     */
    async initialize(database) {
        this.database = database;
        await this.loadCourtConfigurations();
        await this.syncCourtsToDatabase();
    }

    /**
     * Loads court configurations from JSON file
     */
    async loadCourtConfigurations() {
        try {
            const configPath = path.join(__dirname, '../config/courts.json');
            const configData = fs.readFileSync(configPath, 'utf8');
            const config = JSON.parse(configData);
            
            this.courts = config.courts.filter(court => court.active !== false);
            logger.info(`Loaded ${this.courts.length} active court configuration(s)`);
        } catch (error) {
            logger.error('Failed to load court configurations:', error);
            throw error;
        }
    }

    /**
     * Syncs court configurations to database
     */
    async syncCourtsToDatabase() {
        if (!this.database) {
            logger.warn('Database not initialized, skipping court sync');
            return;
        }

        for (const court of this.courts) {
            try {
                await this.database.createCourt(
                    court.id,
                    court.name,
                    court.url,
                    court.crawlerModule
                );
                logger.info(`Synced court to database: ${court.name}`);
            } catch (error) {
                logger.error(`Failed to sync court ${court.id}:`, error);
            }
        }
    }

    /**
     * Crawls all active courts
     * @returns {Promise<Array>} Array of normalized auction objects from all courts
     */
    async crawlAllCourts() {
        const allAuctions = [];

        for (const court of this.courts) {
            try {
                logger.info(`Crawling court: ${court.name} (${court.id})`);
                const auctions = await this.crawlCourt(court);
                allAuctions.push(...auctions);
                logger.info(`Found ${auctions.length} auctions for ${court.name}`);
            } catch (error) {
                logger.error(`Error crawling court ${court.id}:`, error);
            }
        }

        return allAuctions;
    }

    /**
     * Crawls a specific court
     * @param {Object} court - Court configuration object
     * @returns {Promise<Array>} Array of normalized auction objects
     */
    async crawlCourt(court) {
        const crawler = crawlerFactory.createCrawler(court.crawlerModule);
        
        if (!crawler) {
            logger.error(`No crawler available for court: ${court.id}`);
            return [];
        }

        try {
            const auctions = await crawler.crawl(court.url);
            
            // Ensure all auctions have the correct courtId
            auctions.forEach(auction => {
                auction.courtId = court.id;
            });

            return auctions;
        } catch (error) {
            logger.error(`Crawling failed for ${court.id}:`, error);
            return [];
        }
    }

    /**
     * Crawls a specific court by ID
     * @param {string} courtId - Court identifier
     * @returns {Promise<Array>} Array of normalized auction objects
     */
    async crawlCourtById(courtId) {
        const court = this.courts.find(c => c.id === courtId);
        
        if (!court) {
            logger.warn(`Court not found: ${courtId}`);
            return [];
        }

        return await this.crawlCourt(court);
    }

    /**
     * Gets all configured courts
     * @returns {Array} Array of court configurations
     */
    getCourts() {
        return this.courts;
    }

    /**
     * Gets a specific court configuration
     * @param {string} courtId - Court identifier
     * @returns {Object|null} Court configuration or null
     */
    getCourt(courtId) {
        return this.courts.find(c => c.id === courtId) || null;
    }
}

module.exports = CrawlerManager;

