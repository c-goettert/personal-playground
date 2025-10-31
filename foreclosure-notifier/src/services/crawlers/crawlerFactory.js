const logger = require('../../utils/logger');
const MannheimCrawler = require('./mannheimCrawler');

/**
 * Factory for creating crawler instances based on court configuration
 */
class CrawlerFactory {
    constructor() {
        this.crawlerClasses = {
            'mannheim': MannheimCrawler,
            // Add more crawlers here as they are implemented
            // 'koeln': KoelnCrawler,
            // 'muenchen': MuenchenCrawler,
        };
    }

    /**
     * Creates a crawler instance for the given court ID
     * @param {string} courtId - Court identifier (e.g., 'mannheim')
     * @returns {BaseCrawler|null} Crawler instance or null if not found
     */
    createCrawler(courtId) {
        const CrawlerClass = this.crawlerClasses[courtId.toLowerCase()];
        
        if (!CrawlerClass) {
            logger.warn(`No crawler found for court ID: ${courtId}`);
            return null;
        }

        try {
            return new CrawlerClass();
        } catch (error) {
            logger.error(`Failed to create crawler for ${courtId}:`, error);
            return null;
        }
    }

    /**
     * Registers a new crawler class
     * @param {string} courtId - Court identifier
     * @param {Class} CrawlerClass - Crawler class extending BaseCrawler
     */
    registerCrawler(courtId, CrawlerClass) {
        this.crawlerClasses[courtId.toLowerCase()] = CrawlerClass;
        logger.info(`Registered crawler for court: ${courtId}`);
    }

    /**
     * Gets list of available crawler IDs
     * @returns {Array<string>} Array of court IDs
     */
    getAvailableCrawlers() {
        return Object.keys(this.crawlerClasses);
    }
}

module.exports = new CrawlerFactory();

