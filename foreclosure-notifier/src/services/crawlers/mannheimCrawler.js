const puppeteer = require('puppeteer');
const BaseCrawler = require('./baseCrawler');
const logger = require('../../utils/logger');

/**
 * Crawler for Mannheim court (Amtsgericht Mannheim)
 * Handles versteigerungspool.de website structure
 */
class MannheimCrawler extends BaseCrawler {
    constructor() {
        super('mannheim', 'Amtsgericht Mannheim');
    }

    async crawl(url) {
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

            // Extract auction data from page
            const rawAuctions = await page.evaluate(() => {
                const results = [];
                
                // Look for card elements that contain auction data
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
                auctionCards.forEach((card) => {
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
                        details: {}
                    };
                    
                    // Extract title and link from the card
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
                    
                    // Only add if we have meaningful data and auction is not cancelled
                    if (!auction.cancelled && auction.title && (auction.address || auction.price || auction.date)) {
                        results.push(auction);
                    }
                });
                
                return results;
            });

            logger.info(`Found ${rawAuctions.length} potential auctions on versteigerungspool.de`);
            
            // Normalize all auctions
            const normalizedAuctions = rawAuctions
                .map(rawAuction => this.normalizeAuction(rawAuction, url))
                .filter(auction => this.isValidAuction(auction));

            logger.info(`Valid auctions after normalization: ${normalizedAuctions.length}`);
            
            return normalizedAuctions;

        } finally {
            await browser.close();
        }
    }
}

module.exports = MannheimCrawler;

