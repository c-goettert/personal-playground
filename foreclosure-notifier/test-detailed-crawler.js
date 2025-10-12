#!/usr/bin/env node

/**
 * Detailed crawler test with debug output
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');

async function testDetailedCrawler() {
    console.log('🔍 Testing detailed crawler with debug output...');
    console.log('');

    try {
        const crawler = new Crawler();
        const website = process.env.TARGET_WEBSITES?.split(',')[0];
        
        console.log(`Target: ${website}`);
        console.log('');
        
        const auctions = await crawler.crawlWebsite(website);
        
        console.log(`✅ Found ${auctions.length} auctions`);
        console.log('');
        
        auctions.forEach((auction, index) => {
            console.log(`\n🏠 AUCTION ${index + 1}`);
            console.log('─'.repeat(60));
            console.log(`Title: ${auction.title || 'N/A'}`);
            console.log(`Address: ${auction.address || 'N/A'}`);
            console.log(`Price: ${auction.price || 'N/A'}`);
            console.log(`Date: ${auction.date || 'N/A'}`);
            console.log(`Image: ${auction.image || 'N/A'}`);
            console.log(`Link: ${auction.link || 'N/A'}`);
            console.log(`Aktenzeichen: ${auction.aktenzeichen || 'N/A'}`);
            console.log(`Amtsgericht: ${auction.amtsgericht || 'N/A'}`);
            console.log(`Description (first 200 chars): ${auction.description.substring(0, 200)}...`);
        });
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log(error.stack);
    }
}

testDetailedCrawler().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});
