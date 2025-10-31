const logger = require('../utils/logger');

/**
 * Middleware to check if user is authenticated
 * Redirects to login if not authenticated
 */
function requireAuth(req, res, next) {
    if (req.session && req.session.user && req.session.user.email) {
        // User is authenticated
        next();
    } else {
        // User is not authenticated, redirect to login
        res.redirect('/auth/login');
    }
}

/**
 * Middleware to check if user is authenticated (for API routes)
 * Returns 401 if not authenticated
 */
function requireAuthApi(req, res, next) {
    if (req.session && req.session.user && req.session.user.email) {
        // User is authenticated
        next();
    } else {
        // User is not authenticated
        res.status(401).json({ error: 'Unauthorized' });
    }
}

/**
 * Middleware to attach user info to request if logged in
 * Does not require authentication
 */
function attachUser(req, res, next) {
    if (req.session && req.session.user) {
        req.user = req.session.user;
    }
    next();
}

module.exports = {
    requireAuth,
    requireAuthApi,
    attachUser
};

