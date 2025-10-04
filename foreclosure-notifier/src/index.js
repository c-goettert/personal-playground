const cron = require('node-cron');
const logger = require('./utils/logger');
const Crawler = require('./services/crawler');
const EmailService = require('./services/emailService');
const Database = require('./services/database');
require('dotenv').config();

class ForeclosureNotifier {
    constructor() {
        this.crawler = new Crawler();
        this.emailService = new EmailService();
        this.database = new Database();
        this.isRunning = false;
    }

    async initialize() {
        try {
            logger.info('Initializing Foreclosure Notifier...');
            
            // Initialize database
            await this.database.initialize();
            logger.info('Database initialized');
            
            // Initialize email service
            await this.emailService.initialize();
            logger.info('Email service initialized');
            
            // Start scheduled crawling
            this.startScheduler();
            logger.info('Scheduler started');
            
        } catch (error) {
            logger.error('Failed to initialize:', error);
            process.exit(1);
        }
    }

    startScheduler() {
        const cronExpression = process.env.CRAWL_INTERVAL || '0 8 * * *'; // Daily at 8 AM
        
        cron.schedule(cronExpression, async () => {
            if (this.isRunning) {
                logger.warn('Crawling already in progress, skipping...');
                return;
            }
            
            await this.runCrawling();
        }, {
            scheduled: true,
            timezone: "Europe/Berlin"
        });

        logger.info(`Scheduler configured with cron: ${cronExpression}`);
    }

    async runCrawling() {
        this.isRunning = true;
        logger.info('Starting crawling process...');

        try {
            const targetWebsites = process.env.TARGET_WEBSITES?.split(',') || [];
            
            for (const website of targetWebsites) {
                logger.info(`Crawling website: ${website}`);
                
                const newAuctions = await this.crawler.crawlWebsite(website);
                
                if (newAuctions.length > 0) {
                    logger.info(`Found ${newAuctions.length} new auctions`);
                    
                    // Save new auctions to database
                    await this.database.saveAuctions(newAuctions);
                    
                    // Send email notification
                    await this.emailService.sendNotification(newAuctions);
                    
                    logger.info('Email notification sent');
                } else {
                    logger.info('No new auctions found');
                }
            }
            
        } catch (error) {
            logger.error('Error during crawling:', error);
        } finally {
            this.isRunning = false;
            logger.info('Crawling process completed');
        }
    }

    // Manual trigger for testing
    async runOnce() {
        logger.info('Running manual crawl...');
        await this.runCrawling();
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    logger.info('Received SIGINT, shutting down gracefully...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    logger.info('Received SIGTERM, shutting down gracefully...');
    process.exit(0);
});

// Start the application
if (require.main === module) {
    const app = new ForeclosureNotifier();
    app.initialize().catch(error => {
        logger.error('Failed to start application:', error);
        process.exit(1);
    });
}

module.exports = ForeclosureNotifier;


