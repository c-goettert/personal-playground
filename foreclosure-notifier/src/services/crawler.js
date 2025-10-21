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
            
            // For versteigerungspool.de, use Puppeteer as it's a JavaScript-heavy site
            if (url.includes('versteigerungspool.de')) {
                return await this.crawlVersteigerungspool(url);
            }
            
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
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
                '--disable-software-rasterizer',
                '--disable-extensions'
            ]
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

    async crawlVersteigerungspool(url) {
        const browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
                '--disable-software-rasterizer',
                '--disable-extensions',
                '--disable-accelerated-2d-canvas',
                '--disable-web-security'
            ],
            protocolTimeout: 60000,
            dumpio: false
        });

        try {
            const page = await browser.newPage();
            await page.setUserAgent(this.userAgent);
            
            // Set viewport to ensure proper rendering
            await page.setViewport({ width: 1920, height: 1080 });
            
            logger.info(`Loading page: ${url}`);
            await page.goto(url, { waitUntil: 'networkidle2', timeout: this.timeout });

            // Wait for content to load
            await page.waitForTimeout(3000);

            // Try to find auction listings by extracting from DOM cards directly
            const auctions = await page.evaluate(() => {
                const results = [];
                
                // Look for card elements that contain auction data
                // Common patterns: .card, .property-card, .auction-card, etc.
                const cardSelectors = [
                    '.card',
                    'div[class*="card"]',
                    'div[class*="property"]',
                    'div[class*="auction"]',
                    'article'
                ];
                
                let cards = [];
                for (const selector of cardSelectors) {
                    const elements = document.querySelectorAll(selector);
                    if (elements.length > 0) {
                        cards = Array.from(elements);
                        console.log(`Found ${cards.length} cards with selector: ${selector}`);
                        break;
                    }
                }
                
                // Filter cards that contain auction data (ZVG entries)
                const auctionCards = cards.filter(card => {
                    const text = card.textContent;
                    return text.includes('ZVG') && 
                           text.includes('Versteigerungstermin') &&
                           text.includes('Verkehrswert');
                });
                
                console.log(`Found ${auctionCards.length} auction cards`);
                
                // Process each auction card
                auctionCards.forEach((card, index) => {
                    const cardText = card.textContent;
                    
                    const auction = {
                        title: null,
                        address: null,
                        price: null,
                        date: null,
                        aktenzeichen: null,
                        amtsgericht: null,
                        image: null,
                        link: null,
                        description: cardText.substring(0, 500),
                        source: window.location.href,
                        crawledAt: new Date().toISOString(),
                        id: null,
                        details: {}
                    };
                    
                    // Extract title and link from the card
                    // Look for any link that contains the title or property description
                    const allLinks = card.querySelectorAll('a');
                    let titleLink = null;
                    
                    // Find the main title link (usually the first meaningful link)
                    for (const link of allLinks) {
                        const linkText = link.textContent.trim();
                        // Skip empty links or very short links
                        if (linkText.length > 10 && !linkText.includes('merken') && !linkText.includes('Infos')) {
                            titleLink = link;
                            break;
                        }
                    }
                    
                    if (titleLink) {
                        auction.title = titleLink.textContent.trim();
                        // Make sure the link is absolute
                        if (titleLink.href.startsWith('http')) {
                            auction.link = titleLink.href;
                        } else {
                            auction.link = window.location.origin + titleLink.href;
                        }
                    } else {
                        // Fallback: extract from text
                        const titleMatch = cardText.match(/ZVG\s+(.+?)(?=\s+Zwangsversteigerung)/);
                        if (titleMatch) {
                            auction.title = titleMatch[1].trim();
                        }
                    }
                    
                    // Extract image from the same card
                    const cardImage = card.querySelector('img.card-img-top, img[class*="card-img"]');
                    if (cardImage && cardImage.src) {
                        // Check if this is a cancelled auction (Terminaufhebung)
                        const imgAlt = cardImage.alt || '';
                        if (imgAlt.toLowerCase().includes('termin aufgehoben') || 
                            imgAlt.toLowerCase().includes('terminaufhebung')) {
                            // Mark this auction as cancelled - skip it
                            auction.cancelled = true;
                        } else {
                            // Filter out SVG placeholders and icons
                            const imgSrc = cardImage.src;
                            if (!imgSrc.includes('.svg') && 
                                !imgSrc.includes('cancelled') && 
                                !imgSrc.includes('placeholder') &&
                                !imgSrc.includes('logo') &&
                                !imgSrc.includes('icon')) {
                                auction.image = imgSrc;
                            }
                        }
                    }
                    
                    // Extract Aktenzeichen
                    const aktenzeichenMatch = cardText.match(/Amtsgericht[^:]*:\s*([^\s]+)/i);
                    if (aktenzeichenMatch) {
                        auction.aktenzeichen = aktenzeichenMatch[1];
                    }
                    
                    // Extract address
                    const addressMatch = cardText.match(/in\s+(\d{5})\s+([A-Za-zäöüÄÖÜß\-\s]+?)(?=\s+Amtsgericht)/i);
                    if (addressMatch) {
                        auction.address = `${addressMatch[1]} ${addressMatch[2].trim()}`;
                    } else {
                        const altAddressMatch = cardText.match(/(\d{5})\s+([A-Za-zäöüÄÖÜß\-]+)/);
                        if (altAddressMatch) {
                            auction.address = `${altAddressMatch[1]} ${altAddressMatch[2].trim()}`;
                        }
                    }
                    
                    // Extract date
                    const dateMatch = cardText.match(/Versteigerungstermin:\s*(\d{1,2}\.\d{1,2}\.\d{4})/i);
                    if (dateMatch) {
                        auction.date = dateMatch[1];
                    }
                    
                    // Extract price
                    const priceMatch = cardText.match(/Verkehrswert:\s*([€\d\.,\s]+?)(?=\s|€)/i);
                    if (priceMatch) {
                        auction.price = priceMatch[1].trim() + ' €';
                    }
                    
                    // Extract Amtsgericht
                    const courtMatch = cardText.match(/Amtsgericht\s+([^:]+)/i);
                    if (courtMatch) {
                        auction.amtsgericht = courtMatch[1].trim();
                    }
                    
                    // Generate unique ID
                    const idData = `${auction.title}-${auction.address}-${auction.price}-${auction.date}`;
                    try {
                        auction.id = btoa(unescape(encodeURIComponent(idData))).substring(0, 32);
                    } catch (error) {
                        auction.id = Math.abs(idData.split('').reduce((a, b) => {
                            a = ((a << 5) - a) + b.charCodeAt(0);
                            return a & a;
                        }, 0)).toString(16).substring(0, 16);
                    }
                    
                    // Only add if we have meaningful data and auction is not cancelled
                    if (!auction.cancelled && auction.title && (auction.address || auction.price || auction.date)) {
                        results.push(auction);
                    }
                });
                
                return results;
            });

            logger.info(`Found ${auctions.length} potential auctions on versteigerungspool.de`);
            
            // Filter out duplicates and invalid entries
            const validAuctions = auctions.filter(auction => {
                return auction.id && 
                       (auction.title || auction.address) && 
                       auction.description.length > 50;
            });

            logger.info(`Valid auctions after filtering: ${validAuctions.length}`);
            
            return validAuctions;

        } finally {
            await browser.close();
        }
    }

    generateAuctionId(auction, sourceUrl) {
        // Create a unique ID based on auction data
        const data = `${sourceUrl}-${auction.title}-${auction.address}-${auction.price}`;
        return Buffer.from(data).toString('base64').substring(0, 32);
    }
}

module.exports = Crawler;


