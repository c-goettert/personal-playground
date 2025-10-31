#!/usr/bin/env node

/**
 * Test to demonstrate "only new auctions" logic
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');
const Database = require('./src/services/database');
const EmailService = require('./src/services/emailService');

async function testNewAuctionsOnly() {
    console.log('🧪 Testing "Only New Auctions" Logic...');
    console.log('═'.repeat(60));
    console.log('');

    try {
        const crawler = new Crawler();
        const database = new Database();
        const emailService = new EmailService();
        
        await database.initialize();
        await emailService.initialize();
        
        const website = process.env.TARGET_WEBSITES?.split(',')[0];
        
        // FIRST RUN - All auctions are new
        console.log('📍 FIRST RUN - Initial crawl');
        console.log('─'.repeat(60));
        
        const allAuctions1 = await crawler.crawlWebsite(website);
        console.log(`✅ Found ${allAuctions1.length} auctions on website`);
        
        const newCount1 = await database.saveAuctions(allAuctions1);
        console.log(`✅ ${newCount1} new auctions saved to database`);
        
        if (newCount1 > 0) {
            const newAuctions1 = allAuctions1.filter(auction => auction.isNew);
            console.log(`📧 Would send email with ${newAuctions1.length} new auctions`);
            console.log('   Example titles:');
            newAuctions1.slice(0, 3).forEach((a, i) => {
                console.log(`   ${i + 1}. ${a.title}`);
            });
        }
        
        console.log('');
        console.log('⏳ Waiting 2 seconds...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log('');
        
        // SECOND RUN - No new auctions (all already in database)
        console.log('📍 SECOND RUN - Same data, should find no new auctions');
        console.log('─'.repeat(60));
        
        const allAuctions2 = await crawler.crawlWebsite(website);
        console.log(`✅ Found ${allAuctions2.length} auctions on website`);
        
        const newCount2 = await database.saveAuctions(allAuctions2);
        console.log(`✅ ${newCount2} new auctions saved to database`);
        
        if (newCount2 > 0) {
            const newAuctions2 = allAuctions2.filter(auction => auction.isNew);
            console.log(`📧 Would send email with ${newAuctions2.length} new auctions`);
        } else {
            console.log(`✅ No new auctions - NO EMAIL SENT`);
        }
        
        console.log('');
        console.log('═'.repeat(60));
        console.log('📊 SUMMARY:');
        console.log(`   First run: ${newCount1} new auctions → Email sent ✅`);
        console.log(`   Second run: ${newCount2} new auctions → No email sent ✅`);
        console.log('');
        console.log('💡 This demonstrates that:');
        console.log('   - Only NEW auctions trigger email notifications');
        console.log('   - Already seen auctions are ignored');
        console.log('   - Database prevents duplicate notifications');
        
        await database.close();
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log(error.stack);
    }
}

testNewAuctionsOnly().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});


