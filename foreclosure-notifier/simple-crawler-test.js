#!/usr/bin/env node

/**
 * Simple crawler test without problematic dependencies
 */

const https = require('https');
const http = require('http');

// Load environment variables manually
require('dotenv').config();

function fetchWebsite(url) {
    return new Promise((resolve, reject) => {
        const client = url.startsWith('https:') ? https : http;
        
        client.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        }, (response) => {
            let data = '';
            
            response.on('data', (chunk) => {
                data += chunk;
            });
            
            response.on('end', () => {
                resolve(data);
            });
            
        }).on('error', (error) => {
            reject(error);
        });
    });
}

function extractAuctionsFromHTML(html, url) {
    const auctions = [];
    
    // Look for patterns in the HTML
    const patterns = [
        { name: 'Versteigerung', regex: /versteigerung/gi },
        { name: 'Zwangsversteigerung', regex: /zwangsversteigerung/gi },
        { name: 'Aktenzeichen', regex: /aktenzeichen/gi },
        { name: 'Verkehrswert', regex: /verkehrswert/gi },
        { name: 'Amtsgericht', regex: /amtsgericht/gi },
        { name: 'Mannheim', regex: /mannheim/gi }
    ];

    console.log('🔍 Analyzing HTML content...');
    patterns.forEach(pattern => {
        const matches = html.match(pattern.regex);
        if (matches) {
            console.log(`✅ ${pattern.name}: ${matches.length} found`);
        } else {
            console.log(`❌ ${pattern.name}: not found`);
        }
    });

    // Look for potential auction data
    const lines = html.split('\n');
    let currentAuction = null;
    
    lines.forEach((line, index) => {
        const trimmedLine = line.trim();
        
        // Skip empty lines and HTML tags
        if (!trimmedLine || trimmedLine.startsWith('<')) {
            return;
        }
        
        // Look for lines that might contain auction information
        if (trimmedLine.toLowerCase().includes('versteigerung') || 
            trimmedLine.toLowerCase().includes('zwangsversteigerung') ||
            trimmedLine.toLowerCase().includes('aktenzeichen') ||
            trimmedLine.toLowerCase().includes('verkehrswert')) {
            
            // Extract potential auction data
            const auction = {
                title: trimmedLine.substring(0, 100),
                description: trimmedLine,
                source: url,
                crawledAt: new Date().toISOString(),
                id: Buffer.from(`${url}-${index}-${trimmedLine}`).toString('base64').substring(0, 32)
            };
            
            // Look for address patterns
            const addressMatch = trimmedLine.match(/(\d{5})\s+([A-Za-zäöüÄÖÜß\s]+)/);
            if (addressMatch) {
                auction.address = addressMatch[0];
            }
            
            // Look for price patterns
            const priceMatch = trimmedLine.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*€/);
            if (priceMatch) {
                auction.price = priceMatch[0];
            }
            
            // Look for date patterns
            const dateMatch = trimmedLine.match(/(\d{1,2}\.\d{1,2}\.\d{4})/);
            if (dateMatch) {
                auction.date = dateMatch[0];
            }
            
            auctions.push(auction);
        }
    });

    return auctions;
}

async function testCrawler() {
    const url = 'https://versteigerungspool.de/amtsgerichte/mannheim.2739/zwangsversteigerungen';
    
    console.log('🕷️ Testing simple crawler...');
    console.log(`Target website: ${url}`);
    console.log('');

    try {
        console.log('📡 Fetching website...');
        const html = await fetchWebsite(url);
        
        console.log(`✅ Website fetched successfully (${html.length} characters)`);
        console.log('');
        
        const auctions = extractAuctionsFromHTML(html, url);
        
        console.log(`📊 Found ${auctions.length} potential auctions`);
        console.log('');
        
        if (auctions.length > 0) {
            console.log('📋 Sample auctions:');
            auctions.slice(0, 5).forEach((auction, index) => {
                console.log(`\n${index + 1}. ${auction.title}`);
                if (auction.address) console.log(`   📍 Adresse: ${auction.address}`);
                if (auction.price) console.log(`   💰 Preis: ${auction.price}`);
                if (auction.date) console.log(`   📅 Datum: ${auction.date}`);
                console.log(`   📝 Beschreibung: ${auction.description.substring(0, 150)}...`);
                console.log(`   🆔 ID: ${auction.id}`);
            });
            
            if (auctions.length > 5) {
                console.log(`\n... und ${auctions.length - 5} weitere Angebote`);
            }
        } else {
            console.log('❌ No auctions found in HTML content');
            console.log('💡 This might be a JavaScript-heavy site that requires Puppeteer');
        }
        
        console.log('');
        console.log('✅ Simple crawler test completed!');
        
    } catch (error) {
        console.error('❌ Crawler test failed:', error.message);
        console.log('');
        console.log('🔧 Troubleshooting tips:');
        console.log('1. Check if the website is accessible');
        console.log('2. Verify your internet connection');
        console.log('3. The site might require JavaScript (Puppeteer needed)');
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


