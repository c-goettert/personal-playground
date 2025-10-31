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
            // First, check if auctions table needs migration (add court_id column)
            const addCourtIdColumn = `
                ALTER TABLE auctions ADD COLUMN court_id TEXT
            `;

            const createAuctionsTable = `
                CREATE TABLE IF NOT EXISTS auctions (
                    id TEXT PRIMARY KEY,
                    title TEXT,
                    address TEXT,
                    postal_code TEXT,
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
                    court_id TEXT,
                    normalized_date TEXT,
                    normalized_price REAL,
                    active INTEGER DEFAULT 1,
                    deactivated_at DATETIME,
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

            const createUsersTable = `
                CREATE TABLE IF NOT EXISTS users (
                    email TEXT PRIMARY KEY,
                    verification_token TEXT,
                    token_expires_at DATETIME,
                    verified INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    last_login DATETIME
                )
            `;

            const createCourtsTable = `
                CREATE TABLE IF NOT EXISTS courts (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    url TEXT NOT NULL,
                    crawler_module TEXT NOT NULL,
                    active INTEGER DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            const createPostalCodesTable = `
                CREATE TABLE IF NOT EXISTS postal_codes (
                    postal_code TEXT NOT NULL,
                    area_name TEXT,
                    court_id TEXT,
                    region TEXT,
                    PRIMARY KEY (postal_code, court_id),
                    FOREIGN KEY (court_id) REFERENCES courts(id)
                )
            `;

            const createUserSubscriptionsTable = `
                CREATE TABLE IF NOT EXISTS user_subscriptions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_email TEXT NOT NULL,
                    postal_code TEXT,
                    area_name TEXT,
                    court_id TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_email) REFERENCES users(email),
                    FOREIGN KEY (court_id) REFERENCES courts(id),
                    UNIQUE(user_email, postal_code, court_id)
                )
            `;

            this.db.serialize(() => {
                // Create auctions table (with new columns)
                this.db.run(createAuctionsTable, (err) => {
                    if (err) {
                        logger.error('Error creating auctions table:', err);
                        reject(err);
                        return;
                    }
                    logger.info('Auctions table created/verified');
                    
                    // Try to add court_id column if it doesn't exist (for existing databases)
                    this.db.run(addCourtIdColumn, (err) => {
                        // Ignore error if column already exists
                        if (err && !err.message.includes('duplicate column')) {
                            logger.warn('Could not add court_id column (may already exist):', err.message);
                        }
                    });

                    // Try to add postal_code column if it doesn't exist
                    this.db.run('ALTER TABLE auctions ADD COLUMN postal_code TEXT', (err) => {
                        if (err && !err.message.includes('duplicate column')) {
                            logger.warn('Could not add postal_code column (may already exist):', err.message);
                        }
                    });

                    // Try to add normalized_date column if it doesn't exist
                    this.db.run('ALTER TABLE auctions ADD COLUMN normalized_date TEXT', (err) => {
                        if (err && !err.message.includes('duplicate column')) {
                            logger.warn('Could not add normalized_date column (may already exist):', err.message);
                        }
                    });

                    // Try to add normalized_price column if it doesn't exist
                    this.db.run('ALTER TABLE auctions ADD COLUMN normalized_price REAL', (err) => {
                        if (err && !err.message.includes('duplicate column')) {
                            logger.warn('Could not add normalized_price column (may already exist):', err.message);
                        }
                    });

                    // Try to add active column if it doesn't exist
                    this.db.run('ALTER TABLE auctions ADD COLUMN active INTEGER DEFAULT 1', (err) => {
                        if (err && !err.message.includes('duplicate column')) {
                            logger.warn('Could not add active column (may already exist):', err.message);
                        } else {
                            // Set all existing auctions to active=1 if column was just added
                            this.db.run('UPDATE auctions SET active = 1 WHERE active IS NULL', (updateErr) => {
                                if (updateErr) {
                                    logger.warn('Could not set default active values:', updateErr.message);
                                }
                            });
                        }
                    });

                    // Try to add deactivated_at column if it doesn't exist
                    this.db.run('ALTER TABLE auctions ADD COLUMN deactivated_at DATETIME', (err) => {
                        if (err && !err.message.includes('duplicate column')) {
                            logger.warn('Could not add deactivated_at column (may already exist):', err.message);
                        }
                    });
                });

                this.db.run(createCrawlHistoryTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    logger.info('Crawl history table created/verified');
                });

                this.db.run(createUsersTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    logger.info('Users table created/verified');
                });

                this.db.run(createCourtsTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    logger.info('Courts table created/verified');
                });

                this.db.run(createPostalCodesTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    logger.info('Postal codes table created/verified');
                });

                this.db.run(createUserSubscriptionsTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    logger.info('User subscriptions table created/verified');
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
                (id, title, address, postal_code, price, date, link, description, source, crawled_at, aktenzeichen, amtsgericht, property_type, details, court_id, normalized_date, normalized_price, active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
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
                    auction.postalCode || null,
                    auction.price,
                    auction.date,
                    auction.link,
                    auction.description,
                    auction.source,
                    auction.crawledAt,
                    auction.aktenzeichen,
                    auction.amtsgericht,
                    auction.details?.propertyType,
                    JSON.stringify(auction.details),
                    auction.courtId || null,
                    auction.normalizedDate || null,
                    auction.normalizedPrice || null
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

    async getAllAuctions(activeOnly = false) {
        return new Promise((resolve, reject) => {
            const query = activeOnly 
                ? 'SELECT * FROM auctions WHERE active = 1 ORDER BY created_at DESC'
                : 'SELECT * FROM auctions ORDER BY created_at DESC';
            
            this.db.all(query, [], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    // Convert database rows to auction objects
                    const auctions = rows.map(row => {
                        const details = row.details ? JSON.parse(row.details) : {};
                        return {
                            id: row.id,
                            title: row.title,
                            address: row.address,
                            postalCode: row.postal_code,
                            price: row.price,
                            date: row.date,
                            link: row.link,
                            image: details.image || null, // Extract image from details
                            description: row.description,
                            courtId: row.court_id,
                            aktenzeichen: row.aktenzeichen,
                            amtsgericht: row.amtsgericht,
                            normalizedDate: row.normalized_date,
                            normalizedPrice: row.normalized_price,
                            crawledAt: row.crawled_at,
                            source: row.source,
                            active: row.active !== undefined ? row.active : 1,
                            deactivatedAt: row.deactivated_at || null,
                            details: details
                        };
                    });
                    resolve(auctions);
                }
            });
        });
    }

    async getActiveAuctions() {
        return this.getAllAuctions(true);
    }

    // User management methods
    async getUserByEmail(email) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM users WHERE email = ?',
                [email],
                (err, row) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(row);
                    }
                }
            );
        });
    }

    async getAllUsers() {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT email FROM users',
                [],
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

    async createUser(email, verificationToken, tokenExpiresAt) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR REPLACE INTO users (email, verification_token, token_expires_at, verified) VALUES (?, ?, ?, 0)',
                [email, verificationToken, tokenExpiresAt],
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

    async verifyUser(email) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE users SET verified = 1, verification_token = NULL, token_expires_at = NULL, last_login = CURRENT_TIMESTAMP WHERE email = ?',
                [email],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.changes > 0);
                    }
                }
            );
        });
    }

    async updateUserToken(email, verificationToken, tokenExpiresAt) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE users SET verification_token = ?, token_expires_at = ? WHERE email = ?',
                [verificationToken, tokenExpiresAt, email],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.changes > 0);
                    }
                }
            );
        });
    }

    async getUserByToken(token) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM users WHERE verification_token = ? AND token_expires_at > datetime("now")',
                [token],
                (err, row) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(row);
                    }
                }
            );
        });
    }

    // Court management methods
    async getAllCourts() {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM courts WHERE active = 1 ORDER BY name',
                [],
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

    async getCourtById(courtId) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM courts WHERE id = ?',
                [courtId],
                (err, row) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(row);
                    }
                }
            );
        });
    }

    async createCourt(courtId, name, url, crawlerModule) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR REPLACE INTO courts (id, name, url, crawler_module, active) VALUES (?, ?, ?, ?, 1)',
                [courtId, name, url, crawlerModule],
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

    // Postal code management methods
    async getPostalCodesByCourt(courtId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM postal_codes WHERE court_id = ? ORDER BY postal_code',
                [courtId],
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

    async getPostalCode(postalCode, courtId) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM postal_codes WHERE postal_code = ? AND court_id = ?',
                [postalCode, courtId],
                (err, row) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(row);
                    }
                }
            );
        });
    }

    async createPostalCode(postalCode, areaName, courtId, region) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR REPLACE INTO postal_codes (postal_code, area_name, court_id, region) VALUES (?, ?, ?, ?)',
                [postalCode, areaName, courtId, region],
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

    async getAreaByPostalCode(postalCode) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT DISTINCT area_name, court_id FROM postal_codes WHERE postal_code = ?',
                [postalCode],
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

    async getPostalCodesByArea(areaName, courtId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT postal_code FROM postal_codes WHERE area_name = ? AND court_id = ?',
                [areaName, courtId],
                (err, rows) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(rows.map(row => row.postal_code));
                    }
                }
            );
        });
    }

    // Subscription management methods
    async getUserSubscriptions(userEmail) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM user_subscriptions WHERE user_email = ? ORDER BY created_at DESC',
                [userEmail],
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

    async addSubscription(userEmail, postalCode, areaName, courtId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR IGNORE INTO user_subscriptions (user_email, postal_code, area_name, court_id) VALUES (?, ?, ?, ?)',
                [userEmail, postalCode, areaName, courtId],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.changes > 0);
                    }
                }
            );
        });
    }

    async removeSubscription(userEmail, postalCode, courtId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM user_subscriptions WHERE user_email = ? AND postal_code = ? AND court_id = ?',
                [userEmail, postalCode, courtId],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.changes > 0);
                    }
                }
            );
        });
    }

    async removeAreaSubscription(userEmail, areaName, courtId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM user_subscriptions WHERE user_email = ? AND area_name = ? AND court_id = ?',
                [userEmail, areaName, courtId],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.changes > 0);
                    }
                }
            );
        });
    }

    async getSubscribersForPostalCode(postalCode, courtId, municipalityService) {
        return new Promise((resolve, reject) => {
            // Get users who subscribed to this specific postal code
            this.db.all(
                `SELECT DISTINCT user_email FROM user_subscriptions 
                 WHERE postal_code = ? AND court_id = ?`,
                [postalCode, courtId],
                (err, rows) => {
                    if (err) {
                        reject(err);
                    } else {
                        const directSubscribers = rows.map(row => row.user_email);
                        
                        // Also get users who subscribed to an area that includes this postal code
                        // Use MunicipalityService to check which municipalities contain this postal code
                        this.db.all(
                            `SELECT DISTINCT user_email, area_name 
                             FROM user_subscriptions 
                             WHERE court_id = ? AND postal_code IS NULL AND area_name IS NOT NULL`,
                            [courtId],
                            (err, areaRows) => {
                                if (err) {
                                    reject(err);
                                } else {
                                    // Filter areas that contain this postal code using MunicipalityService
                                    const areaSubscribers = areaRows
                                        .filter(row => {
                                            if (!municipalityService) return false;
                                            return municipalityService.isPostalCodeInMunicipality(
                                                postalCode,
                                                row.area_name,
                                                courtId
                                            );
                                        })
                                        .map(row => row.user_email);
                                    
                                    const allSubscribers = [...new Set([...directSubscribers, ...areaSubscribers])];
                                    resolve(allSubscribers);
                                }
                            }
                        );
                    }
                }
            );
        });
    }

    async updateAuction(auctionId, updates) {
        return new Promise((resolve, reject) => {
            const updateFields = [];
            const updateValues = [];

            if (updates.courtId !== undefined) {
                updateFields.push('court_id = ?');
                updateValues.push(updates.courtId);
            }
            if (updates.postalCode !== undefined) {
                updateFields.push('postal_code = ?');
                updateValues.push(updates.postalCode);
            }
            if (updates.details !== undefined) {
                updateFields.push('details = ?');
                updateValues.push(JSON.stringify(updates.details));
            }

            if (updateFields.length === 0) {
                resolve(false);
                return;
            }

            updateValues.push(auctionId);

            const sql = `UPDATE auctions SET ${updateFields.join(', ')} WHERE id = ?`;
            
            this.db.run(sql, updateValues, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.changes > 0);
                }
            });
        });
    }

    async updateOrInsertAuction(auction) {
        return new Promise((resolve, reject) => {
            // First try to find existing auction by ID
            this.db.get(
                'SELECT id, details, active FROM auctions WHERE id = ?',
                [auction.id],
                (err, existingById) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    // If found by ID, update it
                    if (existingById) {
                        // Update existing auction (don't change active status here - use reactivateAuction separately)
                        const existingDetails = existingById.details ? JSON.parse(existingById.details) : {};
                        const newDetails = { ...existingDetails, ...auction.details };
                        if (auction.image) {
                            newDetails.image = auction.image;
                        }

                        // Check if auction was deactivated (read active from existing record)
                        const wasDeactivated = existingById.active === 0 || existingById.active === null;

                        this.db.run(
                            `UPDATE auctions SET 
                                title = ?, address = ?, postal_code = ?, price = ?, date = ?, 
                                link = ?, description = ?, details = ?, normalized_date = ?, normalized_price = ?
                            WHERE id = ?`,
                            [
                                auction.title,
                                auction.address,
                                auction.postalCode || null,
                                auction.price,
                                auction.date,
                                auction.link,
                                auction.description,
                                JSON.stringify(newDetails),
                                auction.normalizedDate || null,
                                auction.normalizedPrice || null,
                                auction.id
                            ],
                            function(updateErr) {
                                if (updateErr) {
                                    reject(updateErr);
                                } else {
                                    resolve({ updated: true, new: false, wasDeactivated });
                                }
                            }
                        );
                    } else if (auction.link) {
                        // Not found by ID, but we have a link - check for duplicate by link
                        this.db.get(
                            'SELECT id, details, active FROM auctions WHERE link = ?',
                            [auction.link],
                            (err2, existingByLink) => {
                                if (err2) {
                                    reject(err2);
                                    return;
                                }

                                if (existingByLink) {
                                    // Found duplicate by link - update existing auction and update its ID if needed
                                    const existingDetails = existingByLink.details ? JSON.parse(existingByLink.details) : {};
                                    const newDetails = { ...existingDetails, ...auction.details };
                                    if (auction.image) {
                                        newDetails.image = auction.image;
                                    }

                                    const wasDeactivated = existingByLink.active === 0 || existingByLink.active === null;

                                    // Update the existing auction (including potentially updating the ID if it changed)
                                    this.db.run(
                                        `UPDATE auctions SET 
                                            id = ?, title = ?, address = ?, postal_code = ?, price = ?, date = ?, 
                                            link = ?, description = ?, details = ?, normalized_date = ?, normalized_price = ?
                                        WHERE link = ?`,
                                        [
                                            auction.id, // Update ID to new one (in case title/address changed)
                                            auction.title,
                                            auction.address,
                                            auction.postalCode || null,
                                            auction.price,
                                            auction.date,
                                            auction.link,
                                            auction.description,
                                            JSON.stringify(newDetails),
                                            auction.normalizedDate || null,
                                            auction.normalizedPrice || null,
                                            auction.link
                                        ],
                                        function(updateErr) {
                                            if (updateErr) {
                                                reject(updateErr);
                                            } else {
                                                logger.info(`Updated duplicate auction by link: ${auction.link} (old ID: ${existingByLink.id}, new ID: ${auction.id})`);
                                                resolve({ updated: true, new: false, wasDeactivated });
                                            }
                                        }
                                    );
                                } else {
                                    // No duplicate found - insert new auction
                                    const details = auction.details || {};
                                    if (auction.image) {
                                        details.image = auction.image;
                                    }

                                    this.db.run(
                                        `INSERT INTO auctions 
                                            (id, title, address, postal_code, price, date, link, description, source, crawled_at, 
                                             aktenzeichen, amtsgericht, property_type, details, court_id, normalized_date, normalized_price, active)
                                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
                                        [
                                            auction.id,
                                            auction.title,
                                            auction.address,
                                            auction.postalCode || null,
                                            auction.price,
                                            auction.date,
                                            auction.link,
                                            auction.description,
                                            auction.source,
                                            auction.crawledAt,
                                            auction.aktenzeichen,
                                            auction.amtsgericht,
                                            auction.details?.propertyType,
                                            JSON.stringify(details),
                                            auction.courtId || null,
                                            auction.normalizedDate || null,
                                            auction.normalizedPrice || null
                                        ],
                                        function(insertErr) {
                                            if (insertErr) {
                                                reject(insertErr);
                                            } else {
                                                resolve({ updated: true, new: true });
                                            }
                                        }
                                    );
                                }
                            }
                        );
                    } else {
                        // No link available - insert new auction without duplicate check
                        const details = auction.details || {};
                        if (auction.image) {
                            details.image = auction.image;
                        }

                        this.db.run(
                            `INSERT INTO auctions 
                                (id, title, address, postal_code, price, date, link, description, source, crawled_at, 
                                 aktenzeichen, amtsgericht, property_type, details, court_id, normalized_date, normalized_price, active)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
                            [
                                auction.id,
                                auction.title,
                                auction.address,
                                auction.postalCode || null,
                                auction.price,
                                auction.date,
                                auction.link,
                                auction.description,
                                auction.source,
                                auction.crawledAt,
                                auction.aktenzeichen,
                                auction.amtsgericht,
                                auction.details?.propertyType,
                                JSON.stringify(details),
                                auction.courtId || null,
                                auction.normalizedDate || null,
                                auction.normalizedPrice || null
                            ],
                            function(insertErr) {
                                if (insertErr) {
                                    reject(insertErr);
                                } else {
                                    resolve({ updated: true, new: true });
                                }
                            }
                        );
                    }
                }
            );
        });
    }

    async deactivateExpiredAuctions() {
        return new Promise((resolve, reject) => {
            // First, deactivate auctions with normalized_date in the past
            const now = new Date().toISOString();
            this.db.run(
                `UPDATE auctions 
                 SET active = 0, deactivated_at = CURRENT_TIMESTAMP 
                 WHERE active = 1 
                 AND normalized_date IS NOT NULL 
                 AND normalized_date < ?`,
                [now],
                (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    // Also deactivate auctions without normalized_date but with date in the past
                    // Parse German date format (DD.MM.YYYY) and check if it's in the past
                    this.db.all(
                        `SELECT id, date FROM auctions 
                         WHERE active = 1 
                         AND normalized_date IS NULL 
                         AND date IS NOT NULL`,
                        [],
                        (err2, rows) => {
                            if (err2) {
                                reject(err2);
                                return;
                            }
                            
                            let deactivatedCount = 0;
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            
                            rows.forEach(row => {
                                if (!row.date) return;
                                
                                // Try to parse German date format (DD.MM.YYYY)
                                const dateMatch = row.date.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
                                if (dateMatch) {
                                    const [, day, month, year] = dateMatch;
                                    const auctionDate = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
                                    auctionDate.setHours(0, 0, 0, 0);
                                    
                                    // If auction date is in the past, deactivate
                                    if (auctionDate < today) {
                                        this.db.run(
                                            `UPDATE auctions 
                                             SET active = 0, deactivated_at = CURRENT_TIMESTAMP 
                                             WHERE id = ?`,
                                            [row.id],
                                            function(err3) {
                                                if (!err3 && this.changes > 0) {
                                                    deactivatedCount++;
                                                }
                                            }
                                        );
                                    }
                                }
                            });
                            
                            // Wait for all async updates to complete
                            const updatePromises = rows.map(row => {
                                return new Promise((resolveUpdate) => {
                                    if (!row.date) {
                                        resolveUpdate(false);
                                        return;
                                    }
                                    
                                    const dateMatch = row.date.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
                                    if (dateMatch) {
                                        const [, day, month, year] = dateMatch;
                                        const auctionDate = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
                                        auctionDate.setHours(0, 0, 0, 0);
                                        
                                        if (auctionDate < today) {
                                            this.db.run(
                                                `UPDATE auctions 
                                                 SET active = 0, deactivated_at = CURRENT_TIMESTAMP 
                                                 WHERE id = ?`,
                                                [row.id],
                                                function(err3) {
                                                    resolveUpdate(!err3 && this.changes > 0);
                                                }
                                            );
                                        } else {
                                            resolveUpdate(false);
                                        }
                                    } else {
                                        resolveUpdate(false);
                                    }
                                });
                            });
                            
                            Promise.all(updatePromises).then(results => {
                                const deactivated = results.filter(r => r).length;
                                logger.info(`Deactivated ${deactivated} expired auctions (with normalized_date and parsed dates)`);
                                resolve(deactivated);
                            });
                        }
                    );
                }
            );
        });
    }

    async deactivateAuctionsWithInvalidLinks(invalidLinkIds) {
        if (!invalidLinkIds || invalidLinkIds.length === 0) {
            return Promise.resolve(0);
        }

        return new Promise((resolve, reject) => {
            // Create placeholders for IN clause
            const placeholders = invalidLinkIds.map(() => '?').join(',');
            const query = `
                UPDATE auctions 
                SET active = 0, deactivated_at = CURRENT_TIMESTAMP 
                WHERE active = 1 
                AND id IN (${placeholders})
            `;

            this.db.run(query, invalidLinkIds, function(err) {
                if (err) {
                    reject(err);
                } else {
                    logger.info(`Deactivated ${this.changes} auctions with invalid links`);
                    resolve(this.changes);
                }
            });
        });
    }

    async deleteOldDeactivatedAuctions(days = 14) {
        return new Promise((resolve, reject) => {
            // SQLite datetime calculation: subtract days from now
            const dateThreshold = new Date();
            dateThreshold.setDate(dateThreshold.getDate() - days);
            const thresholdISO = dateThreshold.toISOString();

            this.db.run(
                `DELETE FROM auctions 
                 WHERE active = 0 
                 AND deactivated_at IS NOT NULL 
                 AND deactivated_at < ?`,
                [thresholdISO],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        logger.info(`Deleted ${this.changes} old deactivated auctions (older than ${days} days)`);
                        resolve(this.changes);
                    }
                }
            );
        });
    }

    /**
     * Delete all auctions for a specific court (for debugging/testing purposes)
     * @param {string} courtId - The court ID (e.g., 'mannheim')
     * @param {boolean} activeOnly - If true, only delete active auctions. If false, delete all auctions.
     * @returns {Promise<number>} Number of deleted auctions
     */
    async deleteAllAuctionsForCourt(courtId, activeOnly = false) {
        return new Promise((resolve, reject) => {
            let sql = 'DELETE FROM auctions WHERE court_id = ?';
            const params = [courtId];

            if (activeOnly) {
                sql += ' AND active = 1';
            }

            this.db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    logger.info(`Deleted ${this.changes} auctions for court ${courtId}${activeOnly ? ' (active only)' : ''}`);
                    resolve(this.changes);
                }
            });
        });
    }

    /**
     * Delete all auctions (for debugging/testing purposes)
     * @param {boolean} activeOnly - If true, only delete active auctions. If false, delete all auctions.
     * @returns {Promise<number>} Number of deleted auctions
     */
    async deleteAllAuctions(activeOnly = false) {
        return new Promise((resolve, reject) => {
            let sql = 'DELETE FROM auctions';
            const params = [];

            if (activeOnly) {
                sql += ' WHERE active = 1';
            }

            this.db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    logger.info(`Deleted ${this.changes} auctions${activeOnly ? ' (active only)' : ''}`);
                    resolve(this.changes);
                }
            });
        });
    }

    async reactivateAuction(auctionId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE auctions SET active = 1, deactivated_at = NULL WHERE id = ?',
                [auctionId],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.changes > 0);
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


