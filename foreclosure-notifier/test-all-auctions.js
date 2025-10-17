#!/usr/bin/env node

/**
 * Test script to send email with ALL current auctions (not just new ones)
 * For development/testing purposes only
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');
const EmailService = require('./src/services/emailService');

async function testAllAuctions() {
    console.log('📧 Testing email with ALL current auctions...');
    console.log('⚠️  This is for development/testing only!');
    console.log('');

    try {
        // Initialize services
        const crawler = new Crawler();
        const emailService = new EmailService();
        
        await emailService.initialize();
        console.log('✅ Email service initialized');
        console.log('');

        // Crawl for all auctions
        console.log('🕷️ Crawling for auctions...');
        const website = process.env.TARGET_WEBSITES?.split(',')[0];
        console.log(`Target: ${website}`);
        console.log('');
        
        const allAuctions = await crawler.crawlWebsite(website);
        console.log(`✅ Found ${allAuctions.length} auctions`);
        console.log('');

        if (allAuctions.length > 0) {
            // Show summary
            console.log('📋 Auctions to be sent via email:');
            console.log('─'.repeat(60));
            
            allAuctions.forEach((auction, index) => {
                console.log(`${index + 1}. ${auction.title}`);
                console.log(`   📍 ${auction.address || 'N/A'}`);
                console.log(`   💰 ${auction.price || 'N/A'}`);
                console.log(`   📅 ${auction.date || 'N/A'}`);
                console.log(`   🖼️ Image: ${auction.image ? '✅' : '❌'}`);
                console.log(`   🔗 Link: ${auction.link ? '✅' : '❌'}`);
                console.log('');
            });
            
            console.log('─'.repeat(60));
            console.log(`📊 Total: ${allAuctions.length} auctions`);
            console.log('');
            
            // Send email with all auctions
            console.log('📧 Sending email with all auctions...');
            await emailService.sendNotification(allAuctions);
            console.log('✅ Email sent successfully!');
            console.log('');
            console.log('🎉 Check your inbox for the email with all current auctions!');
            
        } else {
            console.log('❌ No auctions found');
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('');
        console.log('💡 Error details:');
        console.log(error.stack);
    }
}

// Run the test
testAllAuctions().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});



