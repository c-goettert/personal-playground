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
 * GET /auth/login - Show login page
 */
router.get('/login', (req, res) => {
    const error = req.query.error;
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Login - Zwangsversteigerungs Newsletter</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 400px; margin: 50px auto; padding: 20px; }
                h1 { color: #2c3e50; }
                .form-group { margin-bottom: 15px; }
                label { display: block; margin-bottom: 5px; font-weight: bold; }
                input[type="email"] { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }
                button { background-color: #3498db; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; width: 100%; }
                button:hover { background-color: #2980b9; }
                .error { color: red; margin-top: 10px; }
                .success { color: green; margin-top: 10px; }
                .info { color: #666; font-size: 0.9em; margin-top: 10px; }
            </style>
        </head>
        <body>
            <h1>Login</h1>
            ${error ? `<div class="error">${escapeHtml(error)}</div>` : ''}
            <form method="POST" action="/auth/login">
                <div class="form-group">
                    <label for="email">E-Mail-Adresse:</label>
                    <input type="email" id="email" name="email" required>
                </div>
                <button type="submit">Magic-Link anfordern</button>
            </form>
            <div class="info">
                <p>Sie erhalten einen Magic-Link per E-Mail, mit dem Sie sich anmelden können.</p>
            </div>
            <p style="margin-top: 20px;"><a href="/auth/register">Noch kein Account? Registrieren</a></p>
        </body>
        </html>
    `);
});

/**
 * POST /auth/login - Request magic link
 */
router.post('/login', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.redirect('/auth/login?error=' + encodeURIComponent('E-Mail-Adresse ist erforderlich'));
        }

        const { token, expiresAt } = await authService.requestLogin(email);
        const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.SERVER_PORT || 3000}`;
        const verifyUrl = `${baseUrl}/auth/verify?token=${token}`;

        // Send magic link email
        await emailService.sendMagicLink(email, verifyUrl);

        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Magic-Link versendet</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 500px; margin: 50px auto; padding: 20px; }
                    .success { background-color: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 4px; }
                </style>
            </head>
            <body>
                <div class="success">
                    <h2>Magic-Link versendet!</h2>
                    <p>Wir haben Ihnen einen Magic-Link an <strong>${escapeHtml(email)}</strong> gesendet.</p>
                    <p>Bitte prüfen Sie Ihr E-Mail-Postfach und klicken Sie auf den Link, um sich anzumelden.</p>
                    <p>Der Link ist 24 Stunden gültig.</p>
                </div>
            </body>
            </html>
        `);
    } catch (error) {
        logger.error('Login request failed:', error);
        res.redirect('/auth/login?error=' + encodeURIComponent('Fehler beim Versenden des Magic-Links'));
    }
});

/**
 * GET /auth/register - Show registration page
 */
router.get('/register', (req, res) => {
    const error = req.query.error;
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Registrierung - Zwangsversteigerungs Newsletter</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 400px; margin: 50px auto; padding: 20px; }
                h1 { color: #2c3e50; }
                .form-group { margin-bottom: 15px; }
                label { display: block; margin-bottom: 5px; font-weight: bold; }
                input[type="email"] { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }
                button { background-color: #27ae60; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; width: 100%; }
                button:hover { background-color: #229954; }
                .error { color: red; margin-top: 10px; }
                .info { color: #666; font-size: 0.9em; margin-top: 10px; }
            </style>
        </head>
        <body>
            <h1>Registrierung</h1>
            ${error ? `<div class="error">${escapeHtml(error)}</div>` : ''}
            <form method="POST" action="/auth/register">
                <div class="form-group">
                    <label for="email">E-Mail-Adresse:</label>
                    <input type="email" id="email" name="email" required>
                </div>
                <button type="submit">Registrieren</button>
            </form>
            <div class="info">
                <p>Sie erhalten einen Magic-Link per E-Mail, mit dem Sie Ihr Konto aktivieren können.</p>
            </div>
            <p style="margin-top: 20px;"><a href="/auth/login">Bereits registriert? Anmelden</a></p>
        </body>
        </html>
    `);
});

/**
 * POST /auth/register - Register new user
 */
router.post('/register', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.redirect('/auth/register?error=' + encodeURIComponent('E-Mail-Adresse ist erforderlich'));
        }

        // Check if user already exists
        const existingUser = await authService.getUserByEmail(email);
        if (existingUser) {
            // User exists, redirect to login
            return res.redirect('/auth/login?info=' + encodeURIComponent('Diese E-Mail-Adresse ist bereits registriert. Bitte melden Sie sich an.'));
        }

        const { token, expiresAt } = await authService.requestLogin(email);
        const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.SERVER_PORT || 3000}`;
        const verifyUrl = `${baseUrl}/auth/verify?token=${token}`;

        // Send magic link email
        await emailService.sendMagicLink(email, verifyUrl, true);

        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Registrierung erfolgreich</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 500px; margin: 50px auto; padding: 20px; }
                    .success { background-color: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 4px; }
                </style>
            </head>
            <body>
                <div class="success">
                    <h2>Registrierung erfolgreich!</h2>
                    <p>Wir haben Ihnen einen Verifizierungs-Link an <strong>${escapeHtml(email)}</strong> gesendet.</p>
                    <p>Bitte prüfen Sie Ihr E-Mail-Postfach und klicken Sie auf den Link, um Ihr Konto zu aktivieren.</p>
                    <p>Der Link ist 24 Stunden gültig.</p>
                </div>
            </body>
            </html>
        `);
    } catch (error) {
        logger.error('Registration failed:', error);
        res.redirect('/auth/register?error=' + encodeURIComponent('Fehler bei der Registrierung'));
    }
});

/**
 * GET /auth/verify - Verify token and log in user
 */
router.get('/verify', async (req, res) => {
    try {
        const { token } = req.query;
        
        if (!token) {
            return res.redirect('/auth/login?error=' + encodeURIComponent('Ungültiger Token'));
        }

        const user = await authService.verifyToken(token);
        
        if (!user) {
            return res.redirect('/auth/login?error=' + encodeURIComponent('Ungültiger oder abgelaufener Token'));
        }

        // Create session
        req.session.user = {
            email: user.email,
            verified: user.verified
        };

        logger.info(`User logged in: ${user.email}`);

        // Redirect to dashboard
        res.redirect('/dashboard');
    } catch (error) {
        logger.error('Token verification failed:', error);
        res.redirect('/auth/login?error=' + encodeURIComponent('Fehler bei der Verifizierung'));
    }
});

/**
 * POST /auth/logout - Log out user
 */
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            logger.error('Logout failed:', err);
        }
        res.redirect('/auth/login');
    });
});

module.exports = { router, initialize };

