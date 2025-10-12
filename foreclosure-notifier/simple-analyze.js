#!/usr/bin/env node

/**
 * Simple website analyzer for Node.js v16 compatibility
 */

const https = require('https');
const http = require('http');

function fetchWebsite(url) {
    return new Promise((resolve, reject) => {
        const client = url.startsWith('https:') ? https : http;
        
        client.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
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

function analyzeHTML(html) {
    console.log('🔍 Analyzing HTML structure...');
    console.log(`HTML length: ${html.length} characters`);
    console.log('');

    // Look for common patterns
    const patterns = [
        { name: 'Tables', regex: /<table[^>]*>/gi },
        { name: 'Table rows', regex: /<tr[^>]*>/gi },
        { name: 'Divs with class', regex: /<div[^>]*class[^>]*>/gi },
        { name: 'Versteigerung', regex: /versteigerung/gi },
        { name: 'Zwangsversteigerung', regex: /zwangsversteigerung/gi },
        { name: 'Aktenzeichen', regex: /aktenzeichen/gi },
        { name: 'Verkehrswert', regex: /verkehrswert/gi },
        { name: 'Amtsgericht', regex: /amtsgericht/gi }
    ];

    patterns.forEach(pattern => {
        const matches = html.match(pattern.regex);
        if (matches) {
            console.log(`✅ ${pattern.name}: ${matches.length} found`);
        } else {
            console.log(`❌ ${pattern.name}: not found`);
        }
    });

    console.log('');
    console.log('📋 Sample content (first 1000 characters):');
    console.log('─'.repeat(50));
    console.log(html.substring(0, 1000));
    console.log('─'.repeat(50));
    console.log('');

    // Look for specific structures
    if (html.includes('<table')) {
        console.log('📊 Found tables - likely structured data');
        
        // Extract table content
        const tableMatch = html.match(/<table[^>]*>[\s\S]*?<\/table>/gi);
        if (tableMatch) {
            console.log(`Found ${tableMatch.length} table(s)`);
            
            tableMatch.slice(0, 2).forEach((table, index) => {
                console.log(`\nTable ${index + 1} preview:`);
                console.log(table.substring(0, 500) + '...');
            });
        }
    }

    if (html.includes('versteigerung') || html.includes('zwangsversteigerung')) {
        console.log('🏠 Found auction-related content');
    }
}

async function analyzeWebsite() {
    const url = 'https://versteigerungspool.de/amtsgerichte/mannheim.2739/zwangsversteigerungen';
    
    console.log('🔍 Analyzing website structure...');
    console.log(`URL: ${url}`);
    console.log('');

    try {
        const html = await fetchWebsite(url);
        analyzeHTML(html);
        
    } catch (error) {
        console.error('❌ Error analyzing website:', error.message);
        
        if (error.code === 'ENOTFOUND') {
            console.log('💡 Tip: Check if the URL is correct and accessible');
        } else if (error.code === 'ECONNABORTED') {
            console.log('💡 Tip: Website might be slow or blocking requests');
        }
    }
}

// Run the analysis
analyzeWebsite().then(() => {
    console.log('📝 Analysis complete!');
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});

