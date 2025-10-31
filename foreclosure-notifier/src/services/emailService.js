const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

class EmailService {
    constructor() {
        this.transporter = null;
        this.notificationEmail = process.env.NOTIFICATION_EMAIL;
    }

    async initialize() {
        try {
            this.transporter = nodemailer.createTransport({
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

    async sendPersonalizedNewsletter(userEmail, auctions) {
        if (!auctions || auctions.length === 0) {
            logger.warn(`No auctions to send to ${userEmail}`);
            return;
        }

        try {
            const subject = `Neue Zwangsversteigerungen für Sie (${auctions.length})`;
            const htmlContent = this.generateEmailHTML(auctions);
            const textContent = this.generateEmailText(auctions);

            const mailOptions = {
                from: process.env.SMTP_USER,
                to: userEmail,
                subject: subject,
                text: textContent,
                html: htmlContent
            };

            const info = await this.transporter.sendMail(mailOptions);
            logger.info(`Personalized newsletter sent to ${userEmail}: ${info.messageId}`);
            
        } catch (error) {
            logger.error(`Failed to send personalized newsletter to ${userEmail}:`, error);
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
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
                .header { background-color: #2c3e50; color: white; padding: 20px; text-align: center; }
                .header h1 { margin: 0; color: white; }
                .auction { border: 2px solid #e0e0e0; margin: 20px 0; padding: 20px; border-radius: 8px; background-color: #fafafa; }
                .auction h3 { margin-top: 0; color: #2c3e50; font-size: 1.3em; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
                .auction-image { text-align: center; margin-bottom: 15px; }
                .auction-details { background-color: white; padding: 15px; border-radius: 5px; margin: 10px 0; }
                .detail-item { margin: 8px 0; padding: 5px 0; }
                .detail-item strong { color: #2c3e50; }
                .price-highlight { background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 10px; font-size: 1.1em; font-weight: bold; color: #856404; }
                .auction .link { margin-top: 15px; text-align: center; }
                .auction .link .btn-primary { display: inline-block; color: white; text-decoration: none; background-color: #3498db; padding: 12px 24px; border-radius: 6px; font-weight: bold; font-size: 1.05em; }
                .auction .link .btn-primary:hover { background-color: #2980b9; }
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
                ${auction.image ? `<div class="auction-image"><img src="${auction.image}" alt="${auction.title}" style="max-width: 100%; height: auto; border-radius: 5px; margin-bottom: 15px;"></div>` : ''}
                <h3>${auction.title || 'Zwangsversteigerung'}</h3>
                <div class="auction-details">
                    ${auction.address ? `<div class="detail-item"><strong>📍 Ort:</strong> ${auction.address}</div>` : ''}
                    ${auction.date ? `<div class="detail-item"><strong>📅 Versteigerungstermin:</strong> ${auction.date}</div>` : ''}
                    ${auction.price ? `<div class="detail-item price-highlight"><strong>💰 Verkehrswert:</strong> ${auction.price}</div>` : ''}
                </div>
                ${auction.link ? `<div class="link"><a href="${auction.link}" target="_blank" class="btn-primary">🔗 Zum Angebot</a></div>` : ''}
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
            text += `\n${index + 1}. ${auction.title || 'Zwangsversteigerung'}\n`;
            text += `${'='.repeat(50)}\n`;
            if (auction.address) text += `📍 Ort: ${auction.address}\n`;
            if (auction.date) text += `📅 Versteigerungstermin: ${auction.date}\n`;
            if (auction.price) text += `💰 Verkehrswert: ${auction.price}\n`;
            if (auction.link) text += `🔗 Link: ${auction.link}\n`;
            text += `\n`;
        });

        text += `\nDiese E-Mail wurde automatisch generiert.`;

        return text;
    }

    async sendMagicLink(email, verifyUrl, isRegistration = false) {
        try {
            const subject = isRegistration 
                ? 'Registrierung - Zwangsversteigerungs Newsletter'
                : 'Anmeldelink - Zwangsversteigerungs Newsletter';
            
            const htmlContent = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                        .header { background-color: #2c3e50; color: white; padding: 20px; text-align: center; }
                        .content { padding: 20px; background-color: #f9f9f9; }
                        .button { display: inline-block; background-color: #3498db; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                        .footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>${isRegistration ? 'Willkommen!' : 'Anmeldelink'}</h1>
                        </div>
                        <div class="content">
                            <p>Hallo,</p>
                            <p>${isRegistration 
                                ? 'vielen Dank für Ihre Registrierung beim Zwangsversteigerungs Newsletter!'
                                : 'Sie haben einen Anmeldelink angefordert.'}</p>
                            <p>Klicken Sie auf den folgenden Button, um ${isRegistration ? 'Ihr Konto zu aktivieren' : 'sich anzumelden'}:</p>
                            <p style="text-align: center;">
                                <a href="${verifyUrl}" class="button" style="background-color: #3498db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">
                                    ${isRegistration ? 'Konto aktivieren' : 'Anmelden'}
                                </a>
                            </p>
                            <p>Oder kopieren Sie diesen Link in Ihren Browser:</p>
                            <p style="word-break: break-all; color: #666;">${verifyUrl}</p>
                            <p><strong>Wichtig:</strong> Dieser Link ist 24 Stunden gültig.</p>
                            <p>Falls Sie diesen Link nicht angefordert haben, können Sie diese E-Mail ignorieren.</p>
                        </div>
                        <div class="footer">
                            <p>Zwangsversteigerungs Newsletter</p>
                        </div>
                    </div>
                </body>
                </html>
            `;

            const textContent = `
${isRegistration ? 'Willkommen!' : 'Anmeldelink'}

Hallo,

${isRegistration 
    ? 'vielen Dank für Ihre Registrierung beim Zwangsversteigerungs Newsletter!'
    : 'Sie haben einen Anmeldelink angefordert.'}

Klicken Sie auf den folgenden Link, um ${isRegistration ? 'Ihr Konto zu aktivieren' : 'sich anzumelden'}:

${verifyUrl}

Wichtig: Dieser Link ist 24 Stunden gültig.

Falls Sie diesen Link nicht angefordert haben, können Sie diese E-Mail ignorieren.

Zwangsversteigerungs Newsletter
            `;

            const mailOptions = {
                from: process.env.SMTP_USER,
                to: email,
                subject: subject,
                text: textContent,
                html: htmlContent
            };

            const info = await this.transporter.sendMail(mailOptions);
            logger.info(`Magic link email sent to ${email}: ${info.messageId}`);
            return info;
        } catch (error) {
            logger.error('Failed to send magic link email:', error);
            throw error;
        }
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
