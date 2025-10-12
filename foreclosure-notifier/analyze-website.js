#!/usr/bin/env node

/**
 * Website analyzer for versteigerungspool.de
 * This script will fetch and analyze the HTML structure
 */

const axios = require('axios');
const cheerio = require('cheerio');

async function analyzeWebsite() {
    const url = 'https://versteigerungspool.de/amtsgerichte/mannheim.2739/zwangsversteigerungen';
    
    console.log('🔍 Analyzing website structure...');
    console.log(`URL: ${url}`);
    console.log('');

    try {
        // Fetch the website
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            timeout: 30000
        });

        console.log(`✅ Website fetched successfully (${response.data.length} characters)`);
        console.log('');

        // Parse HTML
        const $ = cheerio.load(response.data);
        
        // Look for common auction/listing patterns
        console.log('🔍 Looking for auction listings...');
        
        // Check for various possible selectors
        const possibleSelectors = [
            '.auction-item',
            '.listing-item', 
            '.property-item',
            '.versteigerung',
            '.zwangsversteigerung',
            '.immobilie',
            '.objekt',
            '.item',
            '.row',
            'tr',
            '.card',
            '.panel',
            '.box'
        ];

        let foundListings = false;
        
        for (const selector of possibleSelectors) {
            const elements = $(selector);
            if (elements.length > 0) {
                console.log(`📋 Found ${elements.length} elements with selector: ${selector}`);
                
                // Show first few elements as examples
                elements.slice(0, 3).each((index, element) => {
                    const $el = $(element);
                    const text = $el.text().trim().substring(0, 200);
                    console.log(`  Example ${index + 1}: ${text}...`);
                });
                console.log('');
                foundListings = true;
            }
        }

        if (!foundListings) {
            console.log('⚠️  No obvious listing elements found. Let me check the page structure...');
            
            // Look for tables
            const tables = $('table');
            if (tables.length > 0) {
                console.log(`📊 Found ${tables.length} table(s)`);
                tables.each((index, table) => {
                    const $table = $(table);
                    const rows = $table.find('tr');
                    console.log(`  Table ${index + 1}: ${rows.length} rows`);
                    
                    // Show first few rows
                    rows.slice(0, 3).each((rowIndex, row) => {
                        const $row = $(row);
                        const cells = $row.find('td, th');
                        if (cells.length > 0) {
                            const rowText = cells.map((i, cell) => $(cell).text().trim()).get().join(' | ');
                            console.log(`    Row ${rowIndex + 1}: ${rowText.substring(0, 150)}...`);
                        }
                    });
                });
                console.log('');
            }

            // Look for divs with specific classes
            const divs = $('div[class*="auction"], div[class*="listing"], div[class*="property"], div[class*="item"]');
            if (divs.length > 0) {
                console.log(`📦 Found ${divs.length} divs with relevant class names`);
                divs.slice(0, 3).each((index, div) => {
                    const $div = $(div);
                    const className = $div.attr('class');
                    const text = $div.text().trim().substring(0, 200);
                    console.log(`  Div ${index + 1} (class: ${className}): ${text}...`);
                });
                console.log('');
            }
        }

        // Look for specific text patterns
        console.log('🔍 Looking for specific text patterns...');
        const textContent = $.text();
        
        const patterns = [
            'Versteigerungstermin',
            'Aktenzeichen', 
            'Verkehrswert',
            'Amtsgericht',
            'Zwangsversteigerung',
            'Immobilie',
            'Wohnung',
            'Haus'
        ];

        patterns.forEach(pattern => {
            if (textContent.includes(pattern)) {
                console.log(`✅ Found pattern: "${pattern}"`);
            }
        });

        console.log('');
        console.log('📝 Analysis complete!');
        console.log('Use this information to create appropriate CSS selectors for the crawler.');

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
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});

