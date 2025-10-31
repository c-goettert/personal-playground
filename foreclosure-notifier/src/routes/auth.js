const express = require('express');
const router = express.Router();
const AuthService = require('../services/authService');
const EmailService = require('../services/emailService');
const Database = require('../services/database');
const logger = require('../utils/logger');
const { escapeHtml } = require('../utils/escape');

/**
 * Initialize services (will be injected by server.js)
 */
let authService;
let emailService;
let database;

function initialize(services) {
    authService = services.authService;
    emailService = services.emailService;
    database = services.database;
}

/**
 * GET /auth/login - Show unified login/registration page
 * GET /auth/register - Redirects to /auth/login (for backward compatibility)
 */
router.get('/login', (req, res) => {
    const error = req.query.error;
    const info = req.query.info;
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Anmelden - Zwangsversteigerungs Newsletter</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 400px; margin: 50px auto; padding: 20px; }
                h1 { color: #2c3e50; }
                .form-group { margin-bottom: 15px; }
                label { display: block; margin-bottom: 5px; font-weight: bold; }
                input[type="email"] { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }
                button { background-color: #3498db; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; width: 100%; }
                button:hover { background-color: #2980b9; }
                .error { color: red; margin-top: 10px; padding: 10px; background-color: #fee; border-radius: 4px; }
                .info { color: #666; font-size: 0.9em; margin-top: 10px; padding: 10px; background-color: #e8f4f8; border-radius: 4px; }
            </style>
        </head>
        <body>
            <h1>Anmelden oder Registrieren</h1>
            ${error ? `<div class="error">${escapeHtml(error)}</div>` : ''}
            ${info ? `<div class="info">${escapeHtml(info)}</div>` : ''}
            <form method="POST" action="/auth/login">
                <div class="form-group">
                    <label for="email">E-Mail-Adresse:</label>
                    <input type="email" id="email" name="email" required>
                </div>
                <button type="submit">Magic-Link anfordern</button>
            </form>
            <div class="info" style="margin-top: 20px;">
                <p><strong>So funktioniert's:</strong></p>
                <p>Geben Sie einfach Ihre E-Mail-Adresse ein. Sie erhalten einen Magic-Link per E-Mail.</p>
                <p>Falls Sie bereits registriert sind, melden Sie sich damit an. Falls nicht, wird automatisch ein neues Konto erstellt.</p>
            </div>
        </body>
        </html>
    `);
});

// Redirect /register to /login for backward compatibility
router.get('/register', (req, res) => {
    res.redirect('/auth/login');
});

/**
 * POST /auth/login - Request magic link (works for both login and registration)
 */
router.post('/login', async (req, res) => {
    try {
        // Support both JSON and form-urlencoded
        const email = req.body.email || (typeof req.body === 'string' ? new URLSearchParams(req.body).get('email') : null);
        
        if (!email) {
            // Support both HTML and JSON responses
            if (req.headers.accept && req.headers.accept.includes('application/json')) {
                return res.status(400).json({ error: 'E-Mail-Adresse ist erforderlich' });
            }
            return res.redirect('/auth/login?error=' + encodeURIComponent('E-Mail-Adresse ist erforderlich'));
        }

        // Check if user already exists to determine if this is registration or login
        const existingUser = await authService.getUserByEmail(email);
        const isNewUser = !existingUser;

        // Generate token and send magic link
        const { token, expiresAt } = await authService.requestLogin(email);
        const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.SERVER_PORT || 3000}`;
        const verifyUrl = `${baseUrl}/auth/verify?token=${token}`;

        // Send magic link email (isRegistration flag is true for new users)
        await emailService.sendMagicLink(email, verifyUrl, isNewUser);

        // Support both HTML and JSON responses
        if (req.headers.accept && req.headers.accept.includes('application/json')) {
            return res.json({ 
                success: true, 
                isNewUser,
                message: isNewUser 
                    ? 'Registrierung erfolgreich! Wir haben Ihnen einen Verifizierungs-Link gesendet.'
                    : 'Magic-Link versendet! Bitte prüfen Sie Ihr E-Mail-Postfach.'
            });
        }

        // Show appropriate success message (HTML fallback)
        const title = isNewUser ? 'Registrierung erfolgreich!' : 'Magic-Link versendet!';
        const message = isNewUser 
            ? 'Wir haben Ihnen einen Verifizierungs-Link gesendet. Bitte prüfen Sie Ihr E-Mail-Postfach und klicken Sie auf den Link, um Ihr Konto zu aktivieren.'
            : 'Wir haben Ihnen einen Magic-Link gesendet. Bitte prüfen Sie Ihr E-Mail-Postfach und klicken Sie auf den Link, um sich anzumelden.';

        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>${title}</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 500px; margin: 50px auto; padding: 20px; }
                    .success { background-color: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 4px; }
                </style>
            </head>
            <body>
                <div class="success">
                    <h2>${title}</h2>
                    <p>Wir haben Ihnen einen Magic-Link an <strong>${escapeHtml(email)}</strong> gesendet.</p>
                    <p>${message}</p>
                    <p><strong>Der Link ist 24 Stunden gültig.</strong></p>
                </div>
            </body>
            </html>
        `);
    } catch (error) {
        logger.error('Magic link request failed:', error);
        if (req.headers.accept && req.headers.accept.includes('application/json')) {
            return res.status(500).json({ error: 'Fehler beim Versenden des Magic-Links' });
        }
        res.redirect('/auth/login?error=' + encodeURIComponent('Fehler beim Versenden des Magic-Links'));
    }
});

/**
 * GET /auth/verify - Verify token and log in user
 */
router.get('/verify', async (req, res) => {
    try {
        const { token } = req.query;
        
        if (!token) {
            const loginUrl = process.env.NODE_ENV === 'production' 
                ? '/auth/login?error=' + encodeURIComponent('Ungültiger Token')
                : `http://localhost:5173/auth/login?error=${encodeURIComponent('Ungültiger Token')}`;
            return res.redirect(loginUrl);
        }

        const user = await authService.verifyToken(token);
        
        if (!user) {
            const loginUrl = process.env.NODE_ENV === 'production' 
                ? '/auth/login?error=' + encodeURIComponent('Ungültiger oder abgelaufener Token. Bitte fordern Sie einen neuen Magic-Link an.')
                : `http://localhost:5173/auth/login?error=${encodeURIComponent('Ungültiger oder abgelaufener Token. Bitte fordern Sie einen neuen Magic-Link an.')}`;
            return res.redirect(loginUrl);
        }

        // Create session
        req.session.user = {
            email: user.email,
            verified: user.verified
        };

        logger.info(`User logged in: ${user.email}`);

        // Redirect to dashboard (React app)
        // In development, redirect to Vite dev server, in production to the built app
        const frontendUrl = process.env.NODE_ENV === 'production' 
            ? '/dashboard' 
            : `http://localhost:5173/dashboard`;
        res.redirect(frontendUrl);
    } catch (error) {
        logger.error('Token verification failed:', error);
        const loginUrl = process.env.NODE_ENV === 'production' 
            ? '/auth/login?error=' + encodeURIComponent('Fehler bei der Verifizierung. Bitte fordern Sie einen neuen Magic-Link an.')
            : `http://localhost:5173/auth/login?error=${encodeURIComponent('Fehler bei der Verifizierung. Bitte fordern Sie einen neuen Magic-Link an.')}`;
        res.redirect(loginUrl);
    }
});

/**
 * POST /auth/logout - Log out user
 */
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            logger.error('Logout failed:', err);
            return res.status(500).json({ error: 'Logout failed' });
        }
        // Support both HTML redirect and JSON response
        if (req.headers.accept && req.headers.accept.includes('application/json')) {
            res.json({ success: true });
        } else {
            res.redirect('/auth/login');
        }
    });
});

module.exports = { router, initialize };

