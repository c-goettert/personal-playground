#!/usr/bin/env node

/**
 * Test script for the crawler
 * This will test the crawler with the real website
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');

async function testCrawler() {
    console.log('🕷️ Testing crawler...');
    console.log(`Target website: ${process.env.TARGET_WEBSITES}`);
    console.log('');

    try {
        const crawler = new Crawler();
        
        const websites = process.env.TARGET_WEBSITES?.split(',') || [];
        
        for (const website of websites) {
            console.log(`🔍 Crawling: ${website}`);
            console.log('─'.repeat(60));
            
            const startTime = Date.now();
            const auctions = await crawler.crawlWebsite(website);
            const endTime = Date.now();
            
            console.log(`⏱️  Crawling completed in ${endTime - startTime}ms`);
            console.log(`📊 Found ${auctions.length} auctions`);
            console.log('');
            
            if (auctions.length > 0) {
                console.log('📋 Sample auctions:');
                auctions.slice(0, 3).forEach((auction, index) => {
                    console.log(`\n${index + 1}. ${auction.title || 'No title'}`);
                    if (auction.address) console.log(`   📍 Adresse: ${auction.address}`);
                    if (auction.price) console.log(`   💰 Preis: ${auction.price}`);
                    if (auction.date) console.log(`   📅 Datum: ${auction.date}`);
                    if (auction.link) console.log(`   🔗 Link: ${auction.link}`);
                    console.log(`   📝 Beschreibung: ${auction.description.substring(0, 100)}...`);
                    console.log(`   🆔 ID: ${auction.id}`);
                });
                
                if (auctions.length > 3) {
                    console.log(`\n... und ${auctions.length - 3} weitere Angebote`);
                }
            } else {
                console.log('❌ No auctions found');
            }
            
            console.log('');
        }
        
        console.log('✅ Crawler test completed successfully!');
        
    } catch (error) {
        console.error('❌ Crawler test failed:', error.message);
        console.log('');
        console.log('🔧 Troubleshooting tips:');
        console.log('1. Check if the website is accessible');
        console.log('2. Verify your internet connection');
        console.log('3. Check if Puppeteer is properly installed');
        console.log('4. Try running with --no-sandbox flag if on Linux');
        console.log('');
        console.log('💡 Full error details:');
        console.log(error);
    }
}

// Run the test
testCrawler().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});

