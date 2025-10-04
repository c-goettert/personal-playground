const puppeteer = require('puppeteer');
const cheerio = require('cheerio');
const axios = require('axios');
const logger = require('../utils/logger');

class Crawler {
    constructor() {
        this.userAgent = process.env.USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
        this.timeout = 30000; // 30 seconds
    }

    async crawlWebsite(url) {
        try {
            logger.info(`Starting crawl for: ${url}`);
            
            // Try different crawling methods based on website complexity
            let auctions = [];
            
            // Method 1: Simple HTTP request with Cheerio
            try {
                auctions = await this.crawlWithCheerio(url);
                if (auctions.length > 0) {
                    logger.info(`Found ${auctions.length} auctions with Cheerio`);
                    return auctions;
                }
            } catch (error) {
                logger.warn(`Cheerio crawling failed for ${url}:`, error.message);
            }
            
            // Method 2: Puppeteer for JavaScript-heavy sites
            try {
                auctions = await this.crawlWithPuppeteer(url);
                if (auctions.length > 0) {
                    logger.info(`Found ${auctions.length} auctions with Puppeteer`);
                    return auctions;
                }
            } catch (error) {
                logger.warn(`Puppeteer crawling failed for ${url}:`, error.message);
            }
            
            logger.warn(`No auctions found for ${url}`);
            return [];
            
        } catch (error) {
            logger.error(`Error crawling ${url}:`, error);
            return [];
        }
    }

    async crawlWithCheerio(url) {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': this.userAgent
            },
            timeout: this.timeout
        });

        const $ = cheerio.load(response.data);
        const auctions = [];

        // Generic selectors - these need to be customized for each website
        $('.auction-item, .foreclosure-item, .property-item').each((index, element) => {
            const auction = this.extractAuctionData($, element, url);
            if (auction) {
                auctions.push(auction);
            }
        });

        return auctions;
    }

    async crawlWithPuppeteer(url) {
        const browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        try {
            const page = await browser.newPage();
            await page.setUserAgent(this.userAgent);
            await page.goto(url, { waitUntil: 'networkidle2', timeout: this.timeout });

            // Wait for content to load
            await page.waitForTimeout(2000);

            const auctions = await page.evaluate(() => {
                const auctionElements = document.querySelectorAll('.auction-item, .foreclosure-item, .property-item');
                const results = [];

                auctionElements.forEach(element => {
                    const auction = {
                        title: element.querySelector('.title, h3, h4')?.textContent?.trim(),
                        address: element.querySelector('.address, .location')?.textContent?.trim(),
                        price: element.querySelector('.price, .value')?.textContent?.trim(),
                        date: element.querySelector('.date, .auction-date')?.textContent?.trim(),
                        link: element.querySelector('a')?.href,
                        description: element.querySelector('.description, .details')?.textContent?.trim()
                    };

                    if (auction.title || auction.address) {
                        results.push(auction);
                    }
                });

                return results;
            });

            return auctions.map(auction => ({
                ...auction,
                source: url,
                crawledAt: new Date().toISOString(),
                id: this.generateAuctionId(auction, url)
            }));

        } finally {
            await browser.close();
        }
    }

    extractAuctionData($, element, sourceUrl) {
        const $element = $(element);
        
        const auction = {
            title: $element.find('.title, h3, h4').first().text().trim(),
            address: $element.find('.address, .location').first().text().trim(),
            price: $element.find('.price, .value').first().text().trim(),
            date: $element.find('.date, .auction-date').first().text().trim(),
            link: $element.find('a').first().attr('href'),
            description: $element.find('.description, .details').first().text().trim(),
            source: sourceUrl,
            crawledAt: new Date().toISOString(),
            id: null
        };

        // Generate unique ID
        auction.id = this.generateAuctionId(auction, sourceUrl);

        // Validate that we have at least some data
        if (!auction.title && !auction.address) {
            return null;
        }

        return auction;
    }

    generateAuctionId(auction, sourceUrl) {
        // Create a unique ID based on auction data
        const data = `${sourceUrl}-${auction.title}-${auction.address}-${auction.price}`;
        return Buffer.from(data).toString('base64').substring(0, 32);
    }
}

module.exports = Crawler;


