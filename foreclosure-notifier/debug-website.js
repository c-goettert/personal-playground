#!/usr/bin/env node

/**
 * Debug script to analyze the website structure in detail
 */

const puppeteer = require('puppeteer');

async function debugWebsite() {
    console.log('🔍 Debugging website structure...');
    
    const browser = await puppeteer.launch({
        headless: false, // Show browser for debugging
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
        await page.setViewport({ width: 1920, height: 1080 });
        
        console.log('📡 Loading page...');
        await page.goto('https://versteigerungspool.de/amtsgerichte/mannheim.2739/zwangsversteigerungen', { 
            waitUntil: 'networkidle2', 
            timeout: 30000 
        });

        // Wait for content to load
        await page.waitForTimeout(5000);

        console.log('🔍 Analyzing page structure...');

        // Get all text content to analyze
        const pageContent = await page.evaluate(() => {
            const content = {
                title: document.title,
                url: window.location.href,
                totalTextLength: document.body.textContent.length,
                elements: []
            };

            // Look for various elements that might contain auction data
            const selectors = [
                'div',
                'span', 
                'p',
                'td',
                'tr',
                'article',
                'section',
                '[class*="auction"]',
                '[class*="property"]',
                '[class*="listing"]',
                '[class*="item"]',
                '[class*="card"]',
                '[class*="panel"]'
            ];

            selectors.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                elements.forEach((element, index) => {
                    const text = element.textContent.trim();
                    if (text.length > 50 && text.length < 2000) {
                        // Check if text contains auction-related keywords
                        const lowerText = text.toLowerCase();
                        if (lowerText.includes('versteigerung') || 
                            lowerText.includes('zwangsversteigerung') ||
                            lowerText.includes('aktenzeichen') ||
                            lowerText.includes('verkehrswert') ||
                            lowerText.includes('mannheim') ||
                            lowerText.includes('€') ||
                            lowerText.includes('wohnung') ||
                            lowerText.includes('haus')) {
                            
                            content.elements.push({
                                selector: selector,
                                index: index,
                                text: text,
                                className: element.className,
                                id: element.id,
                                tagName: element.tagName
                            });
                        }
                    }
                });
            });

            return content;
        });

        console.log('\n📊 Page Analysis:');
        console.log(`Title: ${pageContent.title}`);
        console.log(`URL: ${pageContent.url}`);
        console.log(`Total text length: ${pageContent.totalTextLength} characters`);
        console.log(`Relevant elements found: ${pageContent.elements.length}`);
        console.log('');

        // Show first 10 relevant elements
        console.log('🔍 First 10 relevant elements:');
        pageContent.elements.slice(0, 10).forEach((element, index) => {
            console.log(`\n${index + 1}. ${element.tagName}.${element.className || 'no-class'}#${element.id || 'no-id'}`);
            console.log(`   Selector: ${element.selector}`);
            console.log(`   Text: ${element.text.substring(0, 200)}...`);
        });

        // Look for specific patterns
        console.log('\n🎯 Looking for specific patterns...');
        
        const patterns = await page.evaluate(() => {
            const text = document.body.textContent;
            const patterns = {
                aktenzeichen: (text.match(/aktenzeichen[:\s]*([^\s]+)/gi) || []).slice(0, 5),
                verkehrswert: (text.match(/verkehrswert[:\s]*([€\d\.,\s]+)/gi) || []).slice(0, 5),
                adressen: (text.match(/\d{5}\s+[a-zäöüß\s]+/gi) || []).slice(0, 5),
                daten: (text.match(/\d{1,2}\.\d{1,2}\.\d{4}/g) || []).slice(0, 5),
                preise: (text.match(/\d{1,3}(?:\.\d{3})*(?:,\d{2})?\s*€/g) || []).slice(0, 10)
            };
            return patterns;
        });

        Object.entries(patterns).forEach(([key, values]) => {
            if (values.length > 0) {
                console.log(`\n${key.toUpperCase()}:`);
                values.forEach((value, index) => {
                    console.log(`  ${index + 1}. ${value}`);
                });
            }
        });

        // Keep browser open for manual inspection
        console.log('\n🔍 Browser will stay open for manual inspection...');
        console.log('Press Ctrl+C to close');
        
        // Wait indefinitely until user closes
        await new Promise(() => {});

    } catch (error) {
        console.error('❌ Debug failed:', error.message);
    } finally {
        await browser.close();
    }
}

// Run the debug
debugWebsite().catch(console.error);
