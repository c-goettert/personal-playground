const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

class MunicipalityService {
    constructor(database) {
        this.database = database;
        this.municipalities = null;
        this.municipalitiesPath = path.join(__dirname, '../../data/municipalities.json');
    }

    /**
     * Load municipalities from JSON file
     */
    loadMunicipalities() {
        try {
            if (!fs.existsSync(this.municipalitiesPath)) {
                logger.warn(`Municipalities file not found: ${this.municipalitiesPath}`);
                this.municipalities = {};
                return;
            }

            const fileContent = fs.readFileSync(this.municipalitiesPath, 'utf-8');
            this.municipalities = JSON.parse(fileContent);
            logger.info('Municipalities loaded from JSON');
        } catch (error) {
            logger.error('Failed to load municipalities:', error);
            this.municipalities = {};
        }
    }

    /**
     * Get all municipalities for a specific court
     * @param {string} courtId - Court ID (e.g., 'mannheim')
     * @returns {Array<string>} Array of municipality names
     */
    getMunicipalitiesByCourt(courtId) {
        if (!this.municipalities || !this.municipalities[courtId]) {
            return [];
        }
        return Object.keys(this.municipalities[courtId]).sort();
    }

    /**
     * Get postal codes for a specific municipality in a court
     * @param {string} courtId - Court ID
     * @param {string} municipality - Municipality name
     * @returns {Array<string>} Array of postal codes
     */
    getPostalCodesByMunicipality(courtId, municipality) {
        if (!this.municipalities || !this.municipalities[courtId]) {
            return [];
        }
        return this.municipalities[courtId][municipality] || [];
    }

    /**
     * Check if a municipality exists for a court
     * @param {string} courtId - Court ID
     * @param {string} municipality - Municipality name
     * @returns {boolean}
     */
    isValidMunicipality(courtId, municipality) {
        if (!this.municipalities || !this.municipalities[courtId]) {
            return false;
        }
        return municipality in this.municipalities[courtId];
    }

    /**
     * Get all municipalities across all courts
     * @returns {Object} Object with courtId as key and array of municipalities as value
     */
    getAllMunicipalities() {
        if (!this.municipalities) {
            return {};
        }
        const result = {};
        for (const [courtId, municipalities] of Object.entries(this.municipalities)) {
            result[courtId] = Object.keys(municipalities).sort();
        }
        return result;
    }

    /**
     * Get all postal codes for a court (grouped by municipality)
     * @param {string} courtId - Court ID
     * @returns {Array<Object>} Array of objects with postal_code and area_name
     */
    getPostalCodesByCourt(courtId) {
        if (!this.municipalities || !this.municipalities[courtId]) {
            return [];
        }

        const result = [];
        for (const [municipality, postalCodes] of Object.entries(this.municipalities[courtId])) {
            for (const postalCode of postalCodes) {
                result.push({
                    postal_code: postalCode,
                    area_name: municipality,
                    court_id: courtId
                });
            }
        }
        return result;
    }

    /**
     * Get postal codes by area name
     * @param {string} areaName - Municipality/area name
     * @param {string} courtId - Court ID
     * @returns {Array<string>} Array of postal codes
     */
    getPostalCodesByArea(areaName, courtId) {
        return this.getPostalCodesByMunicipality(courtId, areaName);
    }

    /**
     * Check if a postal code belongs to a municipality
     * @param {string} postalCode - Postal code
     * @param {string} municipality - Municipality name
     * @param {string} courtId - Court ID
     * @returns {boolean}
     */
    isPostalCodeInMunicipality(postalCode, municipality, courtId) {
        const postalCodes = this.getPostalCodesByMunicipality(courtId, municipality);
        return postalCodes.includes(postalCode);
    }

    /**
     * Synchronize user subscriptions - remove subscriptions for municipalities that no longer exist
     * @returns {Promise<Object>} Object with removed count and details
     */
    async syncUserSubscriptions() {
        if (!this.database) {
            logger.warn('Database not available for subscription sync');
            return { removed: 0, details: [] };
        }

        try {
            // Get all users and their subscriptions
            const allUsers = await this.database.getAllUsers();
            let removedCount = 0;
            const removedDetails = [];

            for (const user of allUsers) {
                const subscriptions = await this.database.getUserSubscriptions(user.email);
                
                for (const subscription of subscriptions) {
                    // Only check area_name subscriptions (municipality subscriptions)
                    if (subscription.area_name && !subscription.postal_code) {
                        const courtId = subscription.court_id || 'mannheim';
                        
                        // Check if municipality still exists
                        if (!this.isValidMunicipality(courtId, subscription.area_name)) {
                            // Remove invalid subscription
                            await this.database.removeAreaSubscription(
                                user.email,
                                subscription.area_name,
                                courtId
                            );
                            removedCount++;
                            removedDetails.push({
                                user: user.email,
                                municipality: subscription.area_name,
                                courtId: courtId
                            });
                            logger.info(
                                `Removed invalid subscription: ${user.email} - ${subscription.area_name} (${courtId})`
                            );
                        }
                    }
                }
            }

            if (removedCount > 0) {
                logger.info(`Synchronization completed: ${removedCount} invalid subscriptions removed`);
            } else {
                logger.info('Synchronization completed: No invalid subscriptions found');
            }

            return {
                removed: removedCount,
                details: removedDetails
            };
        } catch (error) {
            logger.error('Failed to synchronize user subscriptions:', error);
            return { removed: 0, details: [], error: error.message };
        }
    }
}

module.exports = MunicipalityService;

