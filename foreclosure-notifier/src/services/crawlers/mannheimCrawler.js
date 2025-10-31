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
            
            // Wait for images to load (lazy loading)
            // Scroll through the page to trigger lazy loading
            await page.evaluate(async () => {
                const scrollHeight = document.body.scrollHeight;
                const viewportHeight = window.innerHeight;
                let currentPosition = 0;
                
                // Scroll in increments to trigger lazy loading
                while (currentPosition < scrollHeight) {
                    window.scrollTo(0, currentPosition);
                    await new Promise(resolve => setTimeout(resolve, 500));
                    currentPosition += viewportHeight;
                }
                
                // Scroll back to top
                window.scrollTo(0, 0);
                await new Promise(resolve => setTimeout(resolve, 1000));
            });
            
            // Additional wait to ensure all images are loaded
            await page.waitForTimeout(2000);
            
            // Wait for all images to load
            await page.evaluate(() => {
                return Promise.all(
                    Array.from(document.querySelectorAll('img')).map(img => {
                        if (img.complete) return Promise.resolve();
                        return new Promise((resolve, reject) => {
                            img.addEventListener('load', resolve);
                            img.addEventListener('error', resolve); // Don't fail on broken images
                            setTimeout(resolve, 3000); // Timeout after 3 seconds
                        });
                    })
                );
            });

            // Extract auction data from page
            const rawAuctions = await page.evaluate(() => {
                const results = [];
                
                // Multiple strategies to find auction cards
                let cards = [];
                
                // Strategy 1: Look for specific CSS selectors
                const cardSelectors = [
                    '.card',
                    'div[class*="card"]',
                    'div[class*="property"]',
                    'div[class*="auction"]',
                    'article'
                ];
                
                for (const selector of cardSelectors) {
                    const elements = document.querySelectorAll(selector);
                    if (elements.length > 0) {
                        cards = Array.from(elements);
                        console.log(`Strategy 1: Found ${cards.length} cards with selector: ${selector}`);
                        break;
                    }
                }
                
                // Strategy 2: If no cards found, look for divs containing "ZVG" and "Versteigerungstermin"
                if (cards.length === 0) {
                    const allDivs = document.querySelectorAll('div');
                    cards = Array.from(allDivs).filter(div => {
                        const text = div.textContent || '';
                        return text.includes('ZVG') && 
                               text.includes('Versteigerungstermin') &&
                               text.includes('Verkehrswert');
                    });
                    console.log(`Strategy 2: Found ${cards.length} divs containing ZVG data`);
                }
                
                // Strategy 3: Look for main content area and find children with ZVG
                if (cards.length === 0) {
                    const mainContent = document.querySelector('main') || document.querySelector('body');
                    if (mainContent) {
                        const children = Array.from(mainContent.children);
                        cards = children.filter(child => {
                            const text = child.textContent || '';
                            return text.includes('ZVG') && 
                                   text.includes('Versteigerungstermin') &&
                                   text.includes('Verkehrswert');
                        });
                        console.log(`Strategy 3: Found ${cards.length} main content children with ZVG data`);
                    }
                }
                
                // Filter cards that contain auction data (ZVG entries)
                const auctionCards = cards.filter(card => {
                    const text = card.textContent || '';
                    return text.includes('ZVG') && 
                           text.includes('Versteigerungstermin') &&
                           text.includes('Verkehrswert');
                });
                
                console.log(`Total auction cards found: ${auctionCards.length}`);
                
                // Process each auction card
                auctionCards.forEach((card, index) => {
                    const cardText = card.textContent || '';
                    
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
                    
                    // Get all links in the card BEFORE processing images
                    // This is needed for fallback link extraction
                    const allLinks = Array.from(card.querySelectorAll('a'));
                    
                    // Extract image and link from the card
                    // Structure on versteigerungspool.de: <div class="ZVG"><a><img></a></div>
                    // The image is always clickable and links to the offer page
                    let cardImage = null;
                    let imageLinkElement = null;
                    
                    // First, find all images in the card
                    // The structure is: <div class="ZVG"><a href="..."><img></a></div>
                    const allImages = card.querySelectorAll('img');
                    for (const img of allImages) {
                        // Check for src, data-src, or data-lazy-src
                        // Also check if image is actually loaded (naturalWidth > 0)
                        let imgSrc = img.src || img.getAttribute('data-src') || img.getAttribute('data-lazy-src');
                        
                        // If image has naturalWidth, it's loaded and we can use src
                        if (img.naturalWidth > 0 && img.src) {
                            imgSrc = img.src;
                        }
                        
                        if (imgSrc && imgSrc.length > 20 && !imgSrc.includes('.svg')) {
                            // Skip logo/icon images - check in src and also in parent structure
                            const imgAlt = (img.alt || '').toLowerCase();
                            if (imgSrc.includes('logo') || 
                                imgSrc.includes('icon') || 
                                imgAlt.includes('logo') ||
                                img.parentElement?.classList?.contains('logo')) {
                                continue;
                            }
                            
                            cardImage = img;
                            
                            // Find the parent <a> tag that contains this image
                            // This is the link that leads to the offer page
                            let parent = img.parentElement;
                            while (parent && parent.tagName !== 'A' && parent !== card) {
                                parent = parent.parentElement;
                            }
                            
                            if (parent && parent.tagName === 'A') {
                                imageLinkElement = parent;
                                // Extract link from the <a> tag containing the image
                                // This is the main link to the offer page
                                const href = parent.href || parent.getAttribute('href');
                                if (href && href !== '#' && !href.includes('javascript:')) {
                                    if (href.startsWith('http')) {
                                        auction.link = href;
                                    } else {
                                        auction.link = window.location.origin + href;
                                    }
                                }
                            }
                            
                            // Extract image URL (make sure it's a valid image URL)
                            if (!imgSrc.includes('.svg') && 
                                !imgSrc.includes('cancelled') && 
                                !imgSrc.includes('placeholder') &&
                                !imgSrc.includes('logo') &&
                                !imgSrc.includes('icon') &&
                                !imgSrc.startsWith('data:') &&
                                (imgSrc.startsWith('http') || imgSrc.startsWith('/'))) {
                                // Make sure image URL is absolute
                                if (imgSrc.startsWith('/')) {
                                    auction.image = window.location.origin + imgSrc;
                                } else {
                                    auction.image = imgSrc;
                                }
                            }
                            
                            break; // Found the main image, stop searching
                        }
                    }
                    
                    // Check if this is a cancelled auction (Terminaufhebung)
                    if (cardImage) {
                        const imgAlt = cardImage.alt || '';
                        if (imgAlt.toLowerCase().includes('termin aufgehoben') || 
                            imgAlt.toLowerCase().includes('terminaufhebung')) {
                            // Mark this auction as cancelled - skip it
                            auction.cancelled = true;
                        }
                    }
                    
                    // Extract title first (needed for link matching)
                    const h3Title = card.querySelector('h3');
                    if (h3Title && !auction.title) {
                        auction.title = h3Title.textContent.trim();
                    } else if (!auction.title) {
                        const titleMatch = cardText.match(/ZVG\s+(.+?)(?=\s+Zwangsversteigerung)/);
                        if (titleMatch) {
                            auction.title = titleMatch[1].trim();
                        }
                    }
                    
                    // Extract link from the card (if not already extracted from image link)
                    if (!auction.link) {
                        let titleLink = null;
                        
                        // Priority 1: Find the main title link (usually in h3)
                        const h3Link = card.querySelector('h3 a');
                        if (h3Link && h3Link.href && h3Link.href !== '#' && !h3Link.href.includes('javascript:')) {
                            titleLink = h3Link;
                            console.log(`Card ${index}: Found link via h3 (Priority 1)`);
                        }
                        
                        // Priority 2: If no h3 link, try to find any link that matches the title
                        if (!titleLink && auction.title) {
                            const titleText = auction.title.trim();
                            for (const link of allLinks) {
                                const linkText = link.textContent.trim();
                                const hasImage = link.querySelector('img');
                                // Skip image links, empty links, or "merken" links
                                if (!hasImage &&
                                    linkText.length > 5 &&
                                    (linkText === titleText || linkText.includes(titleText.substring(0, 10))) &&
                                    link.href && 
                                    link.href !== '#' &&
                                    !link.href.includes('javascript:')) {
                                    titleLink = link;
                                    console.log(`Card ${index}: Found link via title match (Priority 2)`);
                                    break;
                                }
                            }
                        }
                        
                        // Priority 3: Find any meaningful link that's not an image link or action link
                        if (!titleLink) {
                            for (const link of allLinks) {
                                const linkText = link.textContent.trim();
                                const hasImage = link.querySelector('img');
                                const href = link.href || link.getAttribute('href') || '';
                                
                                // Skip image links, empty links, very short links, or action links
                                if (!hasImage &&
                                    linkText.length > 10 && 
                                    !linkText.toLowerCase().includes('merken') && 
                                    !linkText.toLowerCase().includes('infos') &&
                                    !linkText.toLowerCase().includes('zurück') &&
                                    !linkText.toLowerCase().includes('weiter') &&
                                    !linkText.toLowerCase().includes('anmelden') &&
                                    href && 
                                    href !== '#' &&
                                    !href.includes('javascript:') &&
                                    !href.includes('#') &&
                                    (href.includes('/zwangsversteigerungen/') || href.includes('/immobilien/'))) {
                                    titleLink = link;
                                    console.log(`Card ${index}: Found link via meaningful link search (Priority 3): ${href}`);
                                    break;
                                }
                            }
                        }
                        
                        // Priority 4: Last resort - find ANY link that looks like a property link
                        if (!titleLink) {
                            for (const link of allLinks) {
                                const href = link.href || link.getAttribute('href') || '';
                                const hasImage = link.querySelector('img');
                                
                                // Look for links that seem to be property/auction links
                                if (!hasImage &&
                                    href &&
                                    href !== '#' &&
                                    !href.includes('javascript:') &&
                                    (href.includes('/zwangsversteigerungen/') || 
                                     href.includes('/immobilien/') ||
                                     href.match(/\/\d+$/))) { // Ends with number (ID)
                                    titleLink = link;
                                    console.log(`Card ${index}: Found link via property link pattern (Priority 4): ${href}`);
                                    break;
                                }
                            }
                        }
                        
                        if (titleLink) {
                            // Make sure the link is absolute
                            const href = titleLink.href || titleLink.getAttribute('href');
                            if (href && href.startsWith('http')) {
                                auction.link = href;
                            } else if (href) {
                                auction.link = window.location.origin + href;
                            }
                        } else {
                            console.warn(`Card ${index}: WARNING - No link found for auction: ${auction.title || 'Unknown'}`);
                        }
                    } else {
                        console.log(`Card ${index}: Link already extracted from image`);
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
                    
                    // Validate auction before adding
                    if (auction.cancelled) {
                        console.log(`Card ${index}: Skipping cancelled auction: ${auction.title || 'Unknown'}`);
                        return;
                    }
                    
                    if (!auction.title) {
                        console.warn(`Card ${index}: WARNING - Auction missing title, skipping`);
                        return;
                    }
                    
                    if (!auction.link) {
                        console.warn(`Card ${index}: WARNING - Auction missing link: ${auction.title}`);
                        // Still add it, but log the warning
                    }
                    
                    if (!auction.address && !auction.price && !auction.date) {
                        console.warn(`Card ${index}: WARNING - Auction missing all key data (address/price/date): ${auction.title}`);
                        return;
                    }
                    
                    results.push(auction);
                    console.log(`Card ${index}: Added auction: ${auction.title} | Link: ${auction.link ? 'YES' : 'NO'}`);
                });
                
                console.log(`Total valid auctions extracted: ${results.length}`);
                const auctionsWithoutLinks = results.filter(a => !a.link);
                if (auctionsWithoutLinks.length > 0) {
                    console.warn(`WARNING: ${auctionsWithoutLinks.length} auctions without links:`);
                    auctionsWithoutLinks.forEach(a => {
                        console.warn(`  - ${a.title}`);
                    });
                }
                
                return results;
            });

            logger.info(`Found ${rawAuctions.length} potential auctions on versteigerungspool.de`);
            
            // Log auctions without links before normalization
            const auctionsWithoutLinks = rawAuctions.filter(a => !a.link);
            if (auctionsWithoutLinks.length > 0) {
                logger.warn(`WARNING: ${auctionsWithoutLinks.length} auctions without links before normalization:`);
                auctionsWithoutLinks.forEach(a => {
                    logger.warn(`  - ${a.title || 'Unknown'} (Address: ${a.address || 'N/A'})`);
                });
            }
            
            // Normalize all auctions
            const normalizedAuctions = rawAuctions
                .map(rawAuction => this.normalizeAuction(rawAuction, url))
                .filter(auction => this.isValidAuction(auction));

            logger.info(`Valid auctions after normalization: ${normalizedAuctions.length}`);
            
            // Log final statistics
            const finalAuctionsWithoutLinks = normalizedAuctions.filter(a => !a.link);
            if (finalAuctionsWithoutLinks.length > 0) {
                logger.warn(`WARNING: ${finalAuctionsWithoutLinks.length} normalized auctions still without links:`);
                finalAuctionsWithoutLinks.forEach(a => {
                    logger.warn(`  - ${a.title || 'Unknown'} (ID: ${a.id})`);
                });
            }
            
            return normalizedAuctions;

        } finally {
            await browser.close();
        }
    }
}

module.exports = MannheimCrawler;

