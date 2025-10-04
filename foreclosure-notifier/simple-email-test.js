#!/usr/bin/env node

/**
 * Simplified email test for Node.js v16 compatibility
 */

const nodemailer = require('nodemailer');

// Load environment variables manually
require('dotenv').config();

async function testEmail() {
    console.log('🧪 Testing email configuration...');
    console.log(`SMTP Host: ${process.env.SMTP_HOST}`);
    console.log(`SMTP Port: ${process.env.SMTP_PORT}`);
    console.log(`SMTP User: ${process.env.SMTP_USER}`);
    console.log(`Notification Email: ${process.env.NOTIFICATION_EMAIL}`);
    console.log('');

    try {
        // Create transporter
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT) || 25,
            secure: false, // false for STARTTLS
            requireTLS: true, // Force STARTTLS
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        console.log('🔗 Testing SMTP connection...');
        
        // Verify connection
        await transporter.verify();
        console.log('✅ SMTP connection verified successfully!');
        console.log('');
        
        console.log('📧 Sending test email...');
        
        // Send test email
        const mailOptions = {
            from: process.env.SMTP_USER,
            to: process.env.NOTIFICATION_EMAIL,
            subject: 'Test: Zwangsversteigerungs-Crawler',
            text: `Hallo!

Dies ist eine Test-E-Mail von deinem Zwangsversteigerungs-Crawler.

Die E-Mail-Konfiguration funktioniert korrekt!

Zeitstempel: ${new Date().toLocaleString('de-DE')}

Viele Grüße,
Dein Crawler-Bot`,
            html: `
            <h2>Test: Zwangsversteigerungs-Crawler</h2>
            <p>Hallo!</p>
            <p>Dies ist eine Test-E-Mail von deinem Zwangsversteigerungs-Crawler.</p>
            <p><strong>Die E-Mail-Konfiguration funktioniert korrekt!</strong></p>
            <p>Zeitstempel: ${new Date().toLocaleString('de-DE')}</p>
            <p>Viele Grüße,<br>Dein Crawler-Bot</p>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Test email sent successfully!');
        console.log(`📧 Message ID: ${info.messageId}`);
        console.log('');
        console.log('🎉 E-Mail-Konfiguration ist korrekt!');
        console.log('Prüfe dein E-Mail-Postfach für die Test-Nachricht.');
        
    } catch (error) {
        console.error('❌ Email test failed:', error.message);
        console.log('');
        console.log('🔧 Troubleshooting tips:');
        console.log('1. Überprüfe deine .env-Datei mit den SMTP-Einstellungen');
        console.log('2. Prüfe ob deine Firewall ausgehende Verbindungen auf Port 25 erlaubt');
        console.log('3. Stelle sicher, dass deine E-Mail-Zugangsdaten korrekt sind');
        console.log('4. Versuche Port 587 statt 25, falls verfügbar');
        console.log('');
        console.log('💡 Fehlerdetails:');
        console.log(error);
    }
}

// Run the test
testEmail().then(() => {
    process.exit(0);
}).catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
});
