const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

class EmailService {
    constructor() {
        this.transporter = null;
        this.notificationEmail = process.env.NOTIFICATION_EMAIL;
    }

    async initialize() {
        try {
            this.transporter = nodemailer.createTransporter({
                host: process.env.SMTP_HOST,
                port: parseInt(process.env.SMTP_PORT) || 25,
                secure: false, // false for STARTTLS
                requireTLS: true, // Force STARTTLS
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS
                }
            });

            // Verify connection configuration
            await this.transporter.verify();
            logger.info('Email service initialized successfully');
        } catch (error) {
            logger.error('Email service initialization failed:', error);
            throw error;
        }
    }

    async sendNotification(auctions) {
        if (!auctions || auctions.length === 0) {
            logger.warn('No auctions to send notification for');
            return;
        }

        try {
            const subject = `Neue Zwangsversteigerungen gefunden (${auctions.length})`;
            const htmlContent = this.generateEmailHTML(auctions);
            const textContent = this.generateEmailText(auctions);

            const mailOptions = {
                from: process.env.SMTP_USER,
                to: this.notificationEmail,
                subject: subject,
                text: textContent,
                html: htmlContent
            };

            const info = await this.transporter.sendMail(mailOptions);
            logger.info(`Email notification sent successfully: ${info.messageId}`);
            
        } catch (error) {
            logger.error('Failed to send email notification:', error);
            throw error;
        }
    }

    generateEmailHTML(auctions) {
        const currentDate = new Date().toLocaleDateString('de-DE');
        
        let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .header { background-color: #f4f4f4; padding: 20px; text-align: center; }
                .auction { border: 1px solid #ddd; margin: 15px 0; padding: 15px; border-radius: 5px; }
                .auction h3 { margin-top: 0; color: #2c3e50; }
                .auction .price { font-weight: bold; color: #e74c3c; font-size: 1.1em; }
                .auction .date { color: #7f8c8d; font-style: italic; }
                .auction .link { margin-top: 10px; }
                .auction .link a { color: #3498db; text-decoration: none; }
                .footer { margin-top: 30px; padding: 20px; background-color: #f8f9fa; text-align: center; font-size: 0.9em; color: #6c757d; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>🏠 Neue Zwangsversteigerungen</h1>
                <p>Gefunden am: ${currentDate}</p>
            </div>
        `;

        auctions.forEach((auction, index) => {
            html += `
            <div class="auction">
                <h3>${auction.title || 'Zwangsversteigerung'}</h3>
                ${auction.address ? `<p><strong>Adresse:</strong> ${auction.address}</p>` : ''}
                ${auction.price ? `<p class="price">Preis: ${auction.price}</p>` : ''}
                ${auction.date ? `<p class="date">Termin: ${auction.date}</p>` : ''}
                ${auction.description ? `<p><strong>Beschreibung:</strong> ${auction.description}</p>` : ''}
                ${auction.link ? `<div class="link"><a href="${auction.link}" target="_blank">Details anzeigen</a></div>` : ''}
            </div>
            `;
        });

        html += `
            <div class="footer">
                <p>Diese E-Mail wurde automatisch von deinem Zwangsversteigerungs-Crawler generiert.</p>
                <p>Gefunden: ${auctions.length} neue Angebote</p>
            </div>
        </body>
        </html>
        `;

        return html;
    }

    generateEmailText(auctions) {
        const currentDate = new Date().toLocaleDateString('de-DE');
        
        let text = `NEUE ZWANGSVERSTEIGERUNGEN\n`;
        text += `Gefunden am: ${currentDate}\n\n`;
        text += `Es wurden ${auctions.length} neue Angebote gefunden:\n\n`;

        auctions.forEach((auction, index) => {
            text += `${index + 1}. ${auction.title || 'Zwangsversteigerung'}\n`;
            if (auction.address) text += `   Adresse: ${auction.address}\n`;
            if (auction.price) text += `   Preis: ${auction.price}\n`;
            if (auction.date) text += `   Termin: ${auction.date}\n`;
            if (auction.description) text += `   Beschreibung: ${auction.description}\n`;
            if (auction.link) text += `   Link: ${auction.link}\n`;
            text += `\n`;
        });

        text += `\nDiese E-Mail wurde automatisch generiert.`;

        return text;
    }

    async testEmail() {
        try {
            const testAuctions = [{
                title: 'Test-Zwangsversteigerung',
                address: 'Musterstraße 123, 12345 Musterstadt',
                price: '150.000 €',
                date: '15.12.2024',
                description: 'Test-Beschreibung für E-Mail-Test',
                link: 'https://example.com'
            }];

            await this.sendNotification(testAuctions);
            logger.info('Test email sent successfully');
            return true;
        } catch (error) {
            logger.error('Test email failed:', error);
            return false;
        }
    }
}

module.exports = EmailService;
