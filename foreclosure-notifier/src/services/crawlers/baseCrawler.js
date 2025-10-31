const logger = require('../../utils/logger');

/**
 * Base Crawler class that all court-specific crawlers should extend
 * Provides normalization of auction data to ensure consistent structure
 */
class BaseCrawler {
    constructor(courtId, courtName) {
        this.courtId = courtId;
        this.courtName = courtName;
        this.userAgent = process.env.USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
        this.timeout = 30000; // 30 seconds
    }

    /**
     * Main crawl method - must be implemented by subclasses
     * @param {string} url - The URL to crawl
     * @returns {Promise<Array>} Array of normalized auction objects
     */
    async crawl(url) {
        throw new Error('crawl() method must be implemented by subclass');
    }

    /**
     * Normalizes auction data to ensure consistent structure
     * @param {Object} rawAuction - Raw auction data from crawler
     * @param {string} sourceUrl - Source URL where auction was found
     * @returns {Object} Normalized auction object
     */
    normalizeAuction(rawAuction, sourceUrl) {
        const details = rawAuction.details || {};
        // Store image in details if it exists
        if (rawAuction.image) {
            details.image = rawAuction.image;
        }
        
        const normalized = {
            id: this.generateAuctionId(rawAuction, sourceUrl),
            title: rawAuction.title || null,
            address: rawAuction.address || null,
            postalCode: this.extractPostalCode(rawAuction.address || rawAuction.postalCode),
            price: rawAuction.price || null,
            date: rawAuction.date || null,
            link: rawAuction.link || null,
            image: rawAuction.image || null,
            description: rawAuction.description || null,
            courtId: this.courtId,
            aktenzeichen: rawAuction.aktenzeichen || null,
            amtsgericht: rawAuction.amtsgericht || this.courtName,
            normalizedDate: this.normalizeDate(rawAuction.date),
            normalizedPrice: this.normalizePrice(rawAuction.price),
            crawledAt: rawAuction.crawledAt || new Date().toISOString(),
            source: sourceUrl,
            details: details
        };

        return normalized;
    }

    /**
     * Extracts postal code from address string
     * @param {string} address - Address string (e.g., "68159 Mannheim" or "68159")
     * @returns {string|null} Postal code (5 digits) or null
     */
    extractPostalCode(address) {
        if (!address) return null;
        
        // Try to find 5-digit postal code pattern
        const postalCodeMatch = address.match(/\b(\d{5})\b/);
        if (postalCodeMatch) {
            return postalCodeMatch[1];
        }
        
        return null;
    }

    /**
     * Normalizes date string to ISO8601 format
     * @param {string} dateStr - Date string (e.g., "15.12.2024")
     * @returns {string|null} ISO8601 date string or null
     */
    normalizeDate(dateStr) {
        if (!dateStr) return null;

        try {
            // Try German date format (DD.MM.YYYY)
            const germanDateMatch = dateStr.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
            if (germanDateMatch) {
                const [, day, month, year] = germanDateMatch;
                const date = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
                if (!isNaN(date.getTime())) {
                    return date.toISOString();
                }
            }

            // Try ISO format
            const isoDate = new Date(dateStr);
            if (!isNaN(isoDate.getTime())) {
                return isoDate.toISOString();
            }
        } catch (error) {
            logger.warn(`Failed to normalize date: ${dateStr}`, error);
        }

        return null;
    }

    /**
     * Normalizes price string to number
     * @param {string} priceStr - Price string (e.g., "150.000 €" or "150000")
     * @returns {number|null} Price as number or null
     */
    normalizePrice(priceStr) {
        if (!priceStr) return null;

        try {
            // Remove currency symbols, spaces, and dots (thousand separators)
            const cleaned = priceStr.toString()
                .replace(/[€$£]/g, '')
                .replace(/\s/g, '')
                .replace(/\./g, '')
                .replace(',', '.');

            const price = parseFloat(cleaned);
            if (!isNaN(price) && price > 0) {
                return price;
            }
        } catch (error) {
            logger.warn(`Failed to normalize price: ${priceStr}`, error);
        }

        return null;
    }

    /**
     * Generates unique ID for auction
     * @param {Object} auction - Auction object
     * @param {string} sourceUrl - Source URL
     * @returns {string} Unique ID
     */
    generateAuctionId(auction, sourceUrl) {
        // Priority: Use link if available (most unique identifier)
        if (auction.link) {
            // Extract unique ID from link pattern: .../property-name.123456
            // Use the numeric ID (e.g., 1086503) as the primary identifier
            const linkMatch = auction.link.match(/\.(\d+)$/);
            if (linkMatch) {
                // Use the numeric ID + property name for uniqueness
                const numericId = linkMatch[1];
                const propertyMatch = auction.link.match(/\/([^\/]+)\.\d+$/);
                const propertyName = propertyMatch ? propertyMatch[1] : '';
                // Combine numeric ID and property name for unique hash
                const uniqueData = `${numericId}-${propertyName}`;
                return Buffer.from(uniqueData).toString('base64').substring(0, 32);
            }
            // Fallback: Use full link hash if pattern doesn't match
            return Buffer.from(auction.link).toString('base64').substring(0, 32);
        }
        
        // Fallback: Combine sourceUrl with title, address, price, date
        const data = `${sourceUrl}-${auction.title || ''}-${auction.address || ''}-${auction.price || ''}-${auction.date || ''}`;
        return Buffer.from(data).toString('base64').substring(0, 32);
    }

    /**
     * Validates that normalized auction has minimum required fields
     * @param {Object} auction - Normalized auction object
     * @returns {boolean} True if valid
     */
    isValidAuction(auction) {
        return !!(auction.id && (auction.title || auction.address));
    }
}

module.exports = BaseCrawler;

