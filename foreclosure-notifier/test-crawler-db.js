#!/usr/bin/env node

/**
 * Test crawler + database only (without email)
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');
const Database = require('./src/services/database');

async function testCrawlerDatabase() {
    console.log('🧪 Testing Crawler + Database...');
    console.log('');

    try {
        // Initialize services
        console.log('🔧 Initializing services...');
        const crawler = new Crawler();
        const database = new Database();
        
        await database.initialize();
        console.log('✅ Database initialized');
        console.log('');

        // Test crawling
        console.log('🕷️ Testing crawler...');
        const website = process.env.TARGET_WEBSITES?.split(',')[0];
        console.log(`Target: ${website}`);
        
        const auctions = await crawler.crawlWebsite(website);
        console.log(`✅ Found ${auctions.length} auctions`);
        console.log('');

        if (auctions.length > 0) {
            // Test database
            console.log('💾 Testing database...');
            const newCount = await database.saveAuctions(auctions);
            console.log(`✅ Saved ${newCount} new auctions to database`);
            console.log('');

            // Show crawl history
            const history = await database.getCrawlHistory(5);
            console.log('📊 Recent crawl history:');
            history.forEach((entry, index) => {
                console.log(`${index + 1}. ${entry.website} - ${entry.auctions_found} found, ${entry.new_auctions} new (${entry.crawled_at})`);
            });
            console.log('');

            console.log('📋 Test results:');
            console.log(`- Crawled: ${auctions.length} auctions`);
            console.log(`- New: ${newCount} auctions`);
            console.log(`- Total saved to database`);
            
            // Show sample auction details
            console.log('\n📋 Sample auction details:');
            auctions.slice(0, 3).forEach((auction, index) => {
                console.log(`\n${index + 1}. Auction:`);
                console.log(`   Title: ${auction.title || 'N/A'}`);
                console.log(`   Address: ${auction.address || 'N/A'}`);
                console.log(`   Price: ${auction.price || 'N/A'}`);
                console.log(`   Date: ${auction.date || 'N/A'}`);
                console.log(`   ID: ${auction.id}`);
                console.log(`   Description: ${auction.description.substring(0, 100)}...`);
            });
        } else {
            console.log('❌ No auctions found');
        }

        // Close database connection
        await database.close();
        console.log('\n✅ Crawler + Database test completed successfully!');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('');
        console.log('💡 Error details:');
        console.log(error);
    }
}

// Run the test
testCrawlerDatabase().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});
