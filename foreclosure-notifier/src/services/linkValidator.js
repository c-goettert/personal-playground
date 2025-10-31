const axios = require('axios');
const logger = require('../utils/logger');

/**
 * Service for validating auction links
 */
class LinkValidator {
    constructor() {
        this.timeout = 5000; // 5 seconds
        this.userAgent = process.env.USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
    }

    /**
     * Validates a single link
     * @param {string} link - URL to validate
     * @returns {Promise<boolean>} True if link is valid, false otherwise
     */
    async validateLink(link) {
        if (!link || !link.startsWith('http')) {
            return false;
        }

        try {
            const response = await axios.head(link, {
                timeout: this.timeout,
                maxRedirects: 5,
                validateStatus: (status) => status >= 200 && status < 300,
                headers: {
                    'User-Agent': this.userAgent
                }
            });

            // If we get here, the link is valid (status 200-299)
            return true;
        } catch (error) {
            // 404, timeout, network error, etc. - link is invalid
            if (error.response) {
                logger.debug(`Link validation failed for ${link}: HTTP ${error.response.status}`);
            } else if (error.code === 'ECONNABORTED') {
                logger.debug(`Link validation timeout for ${link}`);
            } else {
                logger.debug(`Link validation error for ${link}: ${error.message}`);
            }
            return false;
        }
    }

    /**
     * Validates multiple links in parallel (with concurrency limit)
     * @param {Array} auctions - Array of auction objects with id and link properties
     * @param {number} concurrency - Maximum number of concurrent requests (default: 5)
     * @returns {Promise<Array>} Array of auction IDs with invalid links
     */
    async validateLinks(auctions, concurrency = 5) {
        if (!auctions || auctions.length === 0) {
            return [];
        }

        const invalidLinkIds = [];
        const auctionQueue = [...auctions];

        // Process in batches to avoid overwhelming the server
        while (auctionQueue.length > 0) {
            const batch = auctionQueue.splice(0, concurrency);
            const promises = batch.map(async (auction) => {
                if (!auction.link) {
                    // No link means invalid
                    return auction.id;
                }

                const isValid = await this.validateLink(auction.link);
                if (!isValid) {
                    return auction.id;
                }
                return null;
            });

            const results = await Promise.all(promises);
            invalidLinkIds.push(...results.filter(id => id !== null));

            // Small delay between batches to be respectful
            if (auctionQueue.length > 0) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        logger.info(`Validated ${auctions.length} links, found ${invalidLinkIds.length} invalid`);
        return invalidLinkIds;
    }
}

module.exports = LinkValidator;

