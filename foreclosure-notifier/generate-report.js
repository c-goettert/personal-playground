#!/usr/bin/env node

/**
 * Generate detailed auction report
 */

require('dotenv').config();
const Crawler = require('./src/services/crawler');
const Database = require('./src/services/database');
const EmailService = require('./src/services/emailService');

async function generateReport() {
    console.log('📊 Generating detailed auction report...');
    console.log('');

    try {
        // Initialize services
        const crawler = new Crawler();
        const database = new Database();
        const emailService = new EmailService();
        
        await database.initialize();
        await emailService.initialize();
        console.log('✅ Services initialized');
        console.log('');

        // Crawl for fresh data
        console.log('🕷️ Crawling for fresh data...');
        const website = process.env.TARGET_WEBSITES?.split(',')[0];
        const auctions = await crawler.crawlWebsite(website);
        console.log(`✅ Found ${auctions.length} auctions`);
        console.log('');

        if (auctions.length > 0) {
            // Save to database
            const newCount = await database.saveAuctions(auctions);
            console.log(`💾 Saved ${newCount} new auctions to database`);
            console.log('');

            // Generate detailed report
            console.log('📋 DETAILED AUCTION REPORT');
            console.log('═'.repeat(80));
            
            auctions.forEach((auction, index) => {
                console.log(`\n🏠 AUCTION ${index + 1}`);
                console.log('─'.repeat(40));
                console.log(`📌 Title: ${auction.title || 'N/A'}`);
                console.log(`🔢 Aktenzeichen: ${auction.aktenzeichen || 'N/A'}`);
                console.log(`📍 Address: ${auction.address || 'N/A'}`);
                console.log(`💰 Verkehrswert: ${auction.price || 'N/A'}`);
                console.log(`📅 Versteigerungstermin: ${auction.date || 'N/A'}`);
                console.log(`⚖️ Amtsgericht: ${auction.amtsgericht || 'N/A'}`);
                console.log(`🏠 Immobilientyp: ${auction.details?.propertyType || 'N/A'}`);
                console.log(`🔗 Link: ${auction.link || 'N/A'}`);
                console.log(`🆔 ID: ${auction.id}`);
                console.log(`📝 Description: ${auction.description.substring(0, 200)}...`);
                console.log('');
            });

            console.log('═'.repeat(80));
            console.log(`📊 SUMMARY:`);
            console.log(`   Total Auctions: ${auctions.length}`);
            console.log(`   New Auctions: ${newCount}`);
            console.log(`   Source: ${website}`);
            console.log(`   Crawled At: ${new Date().toLocaleString('de-DE')}`);
            console.log('');

            // Send detailed email report
            console.log('📧 Sending detailed email report...');
            await emailService.sendNotification(auctions);
            console.log('✅ Detailed email report sent successfully!');
            console.log('');

            // Show database statistics
            const history = await database.getCrawlHistory(5);
            console.log('📈 Recent crawl history:');
            history.forEach((entry, index) => {
                console.log(`   ${index + 1}. ${entry.website} - ${entry.auctions_found} found, ${entry.new_auctions} new (${entry.crawled_at})`);
            });

        } else {
            console.log('❌ No auctions found');
        }

        await database.close();
        console.log('\n✅ Report generation completed!');
        
    } catch (error) {
        console.error('❌ Report generation failed:', error.message);
        console.log('');
        console.log('💡 Error details:');
        console.log(error);
    }
}

// Run the report generation
generateReport().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});
