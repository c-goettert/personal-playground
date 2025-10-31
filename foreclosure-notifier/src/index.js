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
                
                const allAuctions = await this.crawler.crawlWebsite(website);
                
                if (allAuctions.length > 0) {
                    logger.info(`Found ${allAuctions.length} auctions`);
                    
                    // Save auctions to database (only new ones will be inserted)
                    const newCount = await this.database.saveAuctions(allAuctions);

                    if (newCount > 0) {
                        logger.info(`${newCount} new auctions detected`);

                        // Filter to get only the new auctions for email
                        const newAuctions = allAuctions.filter(auction => auction.isNew);

                        if (newAuctions.length !== newCount) {
                            logger.warn(`Expected ${newCount} new auctions, but identified ${newAuctions.length}. Proceeding with identified new auctions.`);
                        }

                        // Send email notification only for new auctions
                        await this.emailService.sendNotification(newAuctions);

                        logger.info(`Email notification sent for ${newAuctions.length} new auctions`);
                    } else {
                        logger.info('No new auctions found - no email sent');
                    }
                } else {
                    logger.info('No auctions found on website');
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


