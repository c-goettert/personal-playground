#!/usr/bin/env node

/**
 * Test script for email configuration
 * Run this to verify your SMTP settings work correctly
 */

require('dotenv').config();
const EmailService = require('./src/services/emailService');

async function testEmail() {
    console.log('🧪 Testing email configuration...');
    console.log(`SMTP Host: ${process.env.SMTP_HOST}`);
    console.log(`SMTP Port: ${process.env.SMTP_PORT}`);
    console.log(`SMTP User: ${process.env.SMTP_USER}`);
    console.log(`Notification Email: ${process.env.NOTIFICATION_EMAIL}`);
    console.log('');

    try {
        const emailService = new EmailService();
        await emailService.initialize();
        
        console.log('✅ SMTP connection verified successfully!');
        console.log('');
        console.log('📧 Sending test email...');
        
        const success = await emailService.testEmail();
        
        if (success) {
            console.log('✅ Test email sent successfully!');
            console.log('Check your inbox for the test notification.');
        } else {
            console.log('❌ Test email failed. Check the logs for details.');
        }
        
    } catch (error) {
        console.error('❌ Email test failed:', error.message);
        console.log('');
        console.log('Troubleshooting tips:');
        console.log('1. Verify your .env file has the correct SMTP settings');
        console.log('2. Check if your firewall allows outbound connections on port 25');
        console.log('3. Ensure your email credentials are correct');
        console.log('4. Try using port 587 instead of 25 if available');
    }
}

// Run the test
testEmail().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});


