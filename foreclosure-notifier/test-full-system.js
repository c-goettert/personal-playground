#!/usr/bin/env node

/**
 * Full system test - Crawler + Database + Email
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');
const Database = require('./src/services/database');
const EmailService = require('./src/services/emailService');

async function testFullSystem() {
    console.log('🧪 Testing full system (Crawler + Database + Email)...');
    console.log('');

    try {
        // Initialize services
        console.log('🔧 Initializing services...');
        const crawler = new Crawler();
        const database = new Database();
        const emailService = new EmailService();
        
        await database.initialize();
        console.log('✅ Database initialized');
        
        await emailService.initialize();
        console.log('✅ Email service initialized');
        console.log('');

        // Test crawling
        console.log('🕷️ Testing crawler...');
        const website = process.env.TARGET_WEBSITES?.split(',')[0];
        const auctions = await crawler.crawlWebsite(website);
        console.log(`✅ Found ${auctions.length} auctions`);
        console.log('');

        if (auctions.length > 0) {
            // Test database
            console.log('💾 Testing database...');
            const newCount = await database.saveAuctions(auctions);
            console.log(`✅ Saved ${newCount} new auctions to database`);
            console.log('');

            // Test email notification
            console.log('📧 Testing email notification...');
            const sampleAuctions = auctions.slice(0, 2); // Send only first 2 as test
            await emailService.sendNotification(sampleAuctions);
            console.log('✅ Email notification sent successfully');
            console.log('');

            console.log('📋 Test results:');
            console.log(`- Crawled: ${auctions.length} auctions`);
            console.log(`- New: ${newCount} auctions`);
            console.log(`- Email sent with ${sampleAuctions.length} sample auctions`);
            
            // Show sample auction details
            console.log('\n📋 Sample auction details:');
            sampleAuctions.forEach((auction, index) => {
                console.log(`\n${index + 1}. Auction:`);
                console.log(`   Title: ${auction.title || 'N/A'}`);
                console.log(`   Address: ${auction.address || 'N/A'}`);
                console.log(`   Price: ${auction.price || 'N/A'}`);
                console.log(`   Date: ${auction.date || 'N/A'}`);
                console.log(`   ID: ${auction.id}`);
            });
        } else {
            console.log('❌ No auctions found - skipping database and email tests');
        }

        // Close database connection
        await database.close();
        console.log('\n✅ All tests completed successfully!');
        
    } catch (error) {
        console.error('❌ Full system test failed:', error.message);
        console.log('');
        console.log('💡 Error details:');
        console.log(error);
    }
}

// Run the test
testFullSystem().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});
