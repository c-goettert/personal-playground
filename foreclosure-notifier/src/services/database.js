const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

class Database {
    constructor() {
        this.dbPath = process.env.DATABASE_PATH || './data/foreclosures.db';
        this.db = null;
    }

    async initialize() {
        try {
            // Ensure data directory exists
            const dataDir = path.dirname(this.dbPath);
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }

            // Initialize database connection
            this.db = new sqlite3.Database(this.dbPath);
            
            // Create tables
            await this.createTables();
            
            logger.info(`Database initialized at: ${this.dbPath}`);
        } catch (error) {
            logger.error('Database initialization failed:', error);
            throw error;
        }
    }

    createTables() {
        return new Promise((resolve, reject) => {
            const createAuctionsTable = `
                CREATE TABLE IF NOT EXISTS auctions (
                    id TEXT PRIMARY KEY,
                    title TEXT,
                    address TEXT,
                    price TEXT,
                    date TEXT,
                    link TEXT,
                    description TEXT,
                    source TEXT,
                    crawled_at TEXT,
                    aktenzeichen TEXT,
                    amtsgericht TEXT,
                    property_type TEXT,
                    details TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            const createCrawlHistoryTable = `
                CREATE TABLE IF NOT EXISTS crawl_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    website TEXT,
                    crawled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    auctions_found INTEGER,
                    new_auctions INTEGER
                )
            `;

            this.db.serialize(() => {
                this.db.run(createAuctionsTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    logger.info('Auctions table created/verified');
                });

                this.db.run(createCrawlHistoryTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    logger.info('Crawl history table created/verified');
                    resolve();
                });
            });
        });
    }

    async saveAuctions(auctions) {
        if (!Array.isArray(auctions) || auctions.length === 0) {
            return 0;
        }

        // Reset isNew flag before processing
        auctions.forEach(auction => {
            auction.isNew = false;
        });

        return new Promise((resolve, reject) => {
            const stmt = this.db.prepare(`
                INSERT OR IGNORE INTO auctions 
                (id, title, address, price, date, link, description, source, crawled_at, aktenzeichen, amtsgericht, property_type, details)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, (err) => {
                if (err) {
                    reject(err);
                }
            });

            let newCount = 0;
            let processed = 0;

            auctions.forEach(auction => {
                stmt.run([
                    auction.id,
                    auction.title,
                    auction.address,
                    auction.price,
                    auction.date,
                    auction.link,
                    auction.description,
                    auction.source,
                    auction.crawledAt,
                    auction.aktenzeichen,
                    auction.amtsgericht,
                    auction.details?.propertyType,
                    JSON.stringify(auction.details)
                ], function(err) {
                    if (err) {
                        logger.error('Error saving auction:', err);
                    } else if (this.changes > 0) {
                        newCount++;
                        auction.isNew = true;
                    }

                    processed++;
                    if (processed === auctions.length) {
                        stmt.finalize();
                        logger.info(`Saved ${newCount} new auctions out of ${auctions.length} total`);
                        resolve(newCount);
                    }
                });
            });
        });
    }

    async getExistingAuctions(website) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM auctions WHERE source = ?',
                [website],
                (err, rows) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(rows);
                    }
                }
            );
        });
    }

    async logCrawlHistory(website, auctionsFound, newAuctions) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO crawl_history (website, auctions_found, new_auctions) VALUES (?, ?, ?)',
                [website, auctionsFound, newAuctions],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.lastID);
                    }
                }
            );
        });
    }

    async getCrawlHistory(limit = 10) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM crawl_history ORDER BY crawled_at DESC LIMIT ?',
                [limit],
                (err, rows) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(rows);
                    }
                }
            );
        });
    }

    async close() {
        return new Promise((resolve) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        logger.error('Error closing database:', err);
                    } else {
                        logger.info('Database connection closed');
                    }
                    resolve();
                });
            } else {
                resolve();
            }
        });
    }
}

module.exports = Database;


