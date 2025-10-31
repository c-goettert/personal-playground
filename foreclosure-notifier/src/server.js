require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const logger = require('./utils/logger');
const Database = require('./services/database');
const AuthService = require('./services/authService');
const EmailService = require('./services/emailService');
const MunicipalityService = require('./services/municipalityService');
const { router: authRouter, initialize: initAuth } = require('./routes/auth');
const { router: subscriptionsRouter, initialize: initSubscriptions } = require('./routes/subscriptions');
const { router: auctionsRouter, initialize: initAuctions } = require('./routes/auctions');
const { router: dashboardRouter, initialize: initDashboard } = require('./routes/dashboard');
const { attachUser } = require('./middleware/auth');

const app = express();
const PORT = process.env.SERVER_PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Initialize services
const database = new Database();
const authService = new AuthService(database);
const emailService = new EmailService();
const municipalityService = new MunicipalityService(database);

// Initialize routes
initAuth({ authService, emailService, database });
initSubscriptions({ database, municipalityService });
initAuctions({ database, municipalityService });
initDashboard({ database });

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-this-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production', // HTTPS only in production
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    }
}));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(attachUser);

// API Routes
app.use('/api/subscriptions', subscriptionsRouter);
app.use('/api/auctions', auctionsRouter);

// Auth API Routes (for React)
app.get('/api/auth/check', (req, res) => {
    if (req.session && req.session.user) {
        res.json({ user: req.session.user });
    } else {
        res.status(401).json({ error: 'Not authenticated' });
    }
});

// Legacy auth routes (for magic link redirects)
app.use('/auth', authRouter);

// Serve static files from Vite build in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../dist')));
}

// API routes must come before the catch-all for React Router
// Root redirect - serve React app
app.get('*', (req, res) => {
    // In production, serve the built React app
    if (process.env.NODE_ENV === 'production') {
        res.sendFile(path.join(__dirname, '../dist/index.html'));
    } else {
        // In development, redirect to Vite dev server
        res.redirect(`http://localhost:5173${req.path}`);
    }
});

// Initialize database and start server
async function startServer() {
    try {
        await database.initialize();
        logger.info('Database initialized');

        await emailService.initialize();
        logger.info('Email service initialized');

        // Load municipalities from JSON
        municipalityService.loadMunicipalities();
        logger.info('Municipality service initialized');

        // Synchronize user subscriptions - remove invalid ones
        const syncResult = await municipalityService.syncUserSubscriptions();
        if (syncResult.removed > 0) {
            logger.info(`Removed ${syncResult.removed} invalid subscriptions during startup`);
        }

        app.listen(PORT, () => {
            logger.info(`Server running on ${BASE_URL}`);
            logger.info(`Access the application at: ${BASE_URL}`);
        });
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    logger.info('Received SIGINT, shutting down gracefully...');
    await database.close();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    logger.info('Received SIGTERM, shutting down gracefully...');
    await database.close();
    process.exit(0);
});

// Start the server
if (require.main === module) {
    startServer();
}

module.exports = app;

