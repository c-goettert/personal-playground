const crypto = require('crypto');
const logger = require('../utils/logger');
const Database = require('./database');

/**
 * Authentication service for Magic-Link authentication
 */
class AuthService {
    constructor(database) {
        this.database = database;
        this.tokenExpiryHours = 24; // Magic link tokens expire after 24 hours
    }

    /**
     * Generates a secure random token
     * @returns {string} Random token string
     */
    generateToken() {
        return crypto.randomBytes(32).toString('hex');
    }

    /**
     * Creates or updates a user and generates a verification token
     * @param {string} email - User email address
     * @returns {Promise<Object>} Object with token and expiry date
     */
    async requestLogin(email) {
        try {
            const token = this.generateToken();
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + this.tokenExpiryHours);

            // Check if user exists
            const existingUser = await this.database.getUserByEmail(email);
            
            if (existingUser) {
                // Update existing user's token
                await this.database.updateUserToken(email, token, expiresAt.toISOString());
            } else {
                // Create new user
                await this.database.createUser(email, token, expiresAt.toISOString());
            }

            logger.info(`Generated login token for: ${email}`);

            return {
                token,
                expiresAt: expiresAt.toISOString()
            };
        } catch (error) {
            logger.error('Failed to request login:', error);
            throw error;
        }
    }

    /**
     * Verifies a token and logs in the user
     * @param {string} token - Verification token
     * @returns {Promise<Object|null>} User object if token is valid, null otherwise
     */
    async verifyToken(token) {
        try {
            // Find user by token
            const user = await this.database.getUserByToken(token);

            if (!user) {
                logger.warn('Invalid or expired token');
                return null;
            }

            // Verify user and clear token
            await this.database.verifyUser(user.email);

            logger.info(`User verified and logged in: ${user.email}`);

            return {
                email: user.email,
                verified: true
            };
        } catch (error) {
            logger.error('Failed to verify token:', error);
            return null;
        }
    }

    /**
     * Gets user by email
     * @param {string} email - User email
     * @returns {Promise<Object|null>} User object or null
     */
    async getUserByEmail(email) {
        try {
            return await this.database.getUserByEmail(email);
        } catch (error) {
            logger.error('Failed to get user:', error);
            return null;
        }
    }
}

module.exports = AuthService;

