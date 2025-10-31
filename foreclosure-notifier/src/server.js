require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const logger = require('./utils/logger');
const Database = require('./services/database');
const AuthService = require('./services/authService');
const EmailService = require('./services/emailService');
const { router: authRouter, initialize: initAuth } = require('./routes/auth');
const { router: subscriptionsRouter, initialize: initSubscriptions } = require('./routes/subscriptions');
const { router: dashboardRouter, initialize: initDashboard } = require('./routes/dashboard');
const { attachUser } = require('./middleware/auth');

const app = express();
const PORT = process.env.SERVER_PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Initialize services
const database = new Database();
const authService = new AuthService(database);
const emailService = new EmailService();

// Initialize routes
initAuth({ authService, emailService, database });
initSubscriptions({ database });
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

// Routes
app.use('/auth', authRouter);
app.use('/api/subscriptions', subscriptionsRouter);
app.use('/subscriptions', dashboardRouter);
app.use('/dashboard', dashboardRouter);

// Root redirect
app.get('/', (req, res) => {
    if (req.session && req.session.user) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/auth/login');
    }
});

// Initialize database and start server
async function startServer() {
    try {
        await database.initialize();
        logger.info('Database initialized');

        await emailService.initialize();
        logger.info('Email service initialized');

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

