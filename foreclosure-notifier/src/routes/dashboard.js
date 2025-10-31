const express = require('express');
const router = express.Router();
const { requireAuth, attachUser } = require('../middleware/auth');
const logger = require('../utils/logger');
const { escapeHtml, escapeJs } = require('../utils/escape');

let database;

function initialize(services) {
    database = services.database;
}

/**
 * GET /dashboard - User dashboard
 */
router.get('/', requireAuth, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        const subscriptions = await database.getUserSubscriptions(userEmail);
        const courts = await database.getAllCourts();

        // Group subscriptions by court
        const subscriptionsByCourt = {};
        subscriptions.forEach(sub => {
            if (!subscriptionsByCourt[sub.court_id]) {
                subscriptionsByCourt[sub.court_id] = [];
            }
            subscriptionsByCourt[sub.court_id].push(sub);
        });

        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Dashboard - Zwangsversteigerungs Newsletter</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 1000px; margin: 0 auto; padding: 20px; }
                    .header { background-color: #2c3e50; color: white; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
                    .header h1 { margin: 0; }
                    .user-info { float: right; }
                    .section { background-color: #f9f9f9; padding: 20px; margin-bottom: 20px; border-radius: 5px; }
                    .section h2 { margin-top: 0; color: #2c3e50; }
                    .subscription-item { background-color: white; padding: 15px; margin: 10px 0; border-radius: 4px; border-left: 4px solid #3498db; }
                    .subscription-item .court { font-weight: bold; color: #2c3e50; }
                    .subscription-item .area { color: #666; }
                    button { background-color: #e74c3c; color: white; padding: 5px 10px; border: none; border-radius: 3px; cursor: pointer; }
                    button:hover { background-color: #c0392b; }
                    .btn-primary { background-color: #3498db; }
                    .btn-primary:hover { background-color: #2980b9; }
                    .no-subscriptions { color: #666; font-style: italic; }
                    a { color: #3498db; text-decoration: none; }
                    a:hover { text-decoration: underline; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Dashboard</h1>
                    <div class="user-info">
                        <span>${escapeHtml(userEmail)}</span> | 
                        <a href="/subscriptions/manage" style="color: white;">Abonnements verwalten</a> | 
                        <form method="POST" action="/auth/logout" style="display: inline;">
                            <button type="submit" style="background-color: transparent; border: 1px solid white; color: white; padding: 5px 10px;">Abmelden</button>
                        </form>
                    </div>
                </div>

                <div class="section">
                    <h2>Ihre Abonnements</h2>
                    ${subscriptions.length === 0 
                        ? '<p class="no-subscriptions">Sie haben noch keine Abonnements. <a href="/subscriptions/manage">Jetzt Abonnements hinzufügen</a></p>'
                        : subscriptions.map(sub => {
                            const court = courts.find(c => c.id === sub.court_id);
                            const courtName = court ? court.name : sub.court_id;
                            return `
                                <div class="subscription-item">
                                    <span class="court">${escapeHtml(courtName)}</span>
                                    ${sub.area_name ? `<br><span class="area">Gebiet: ${escapeHtml(sub.area_name)}</span>` : ''}
                                    ${sub.postal_code ? `<br><span class="area">PLZ: ${escapeHtml(sub.postal_code)}</span>` : ''}
                                </div>
                            `;
                        }).join('')
                    }
                </div>

                <div class="section">
                    <h2>Aktionen</h2>
                    <p><a href="/subscriptions/manage" class="btn-primary" style="display: inline-block; padding: 10px 20px; background-color: #3498db; color: white; border-radius: 4px;">Abonnements verwalten</a></p>
                </div>
            </body>
            </html>
        `);
    } catch (error) {
        logger.error('Dashboard error:', error);
        res.status(500).send('Fehler beim Laden des Dashboards');
    }
});

/**
 * GET /subscriptions/manage - Manage subscriptions page
 */
router.get('/manage', requireAuth, async (req, res) => {
    try {
        const userEmail = req.session.user.email;
        const subscriptions = await database.getUserSubscriptions(userEmail);
        const courts = await database.getAllCourts();

        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Abonnements verwalten</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 1000px; margin: 0 auto; padding: 20px; }
                    .header { background-color: #2c3e50; color: white; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
                    .section { background-color: #f9f9f9; padding: 20px; margin-bottom: 20px; border-radius: 5px; }
                    .form-group { margin-bottom: 15px; }
                    label { display: block; margin-bottom: 5px; font-weight: bold; }
                    select, input { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }
                    button { background-color: #3498db; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; }
                    button:hover { background-color: #2980b9; }
                    .btn-danger { background-color: #e74c3c; }
                    .btn-danger:hover { background-color: #c0392b; }
                    .subscription-list { margin-top: 20px; }
                    .subscription-item { background-color: white; padding: 15px; margin: 10px 0; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; }
                    a { color: #3498db; text-decoration: none; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Abonnements verwalten</h1>
                    <a href="/dashboard" style="color: white;">← Zurück zum Dashboard</a>
                </div>

                <div class="section">
                    <h2>Neues Abonnement hinzufügen</h2>
                    <form id="addSubscriptionForm">
                        <div class="form-group">
                            <label for="courtId">Amtsgericht:</label>
                            <select id="courtId" required>
                                <option value="">Bitte wählen...</option>
                                ${courts.map(court => `<option value="${escapeHtml(court.id)}">${escapeHtml(court.name)}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="postalCode">Postleitzahl (optional, wenn Gebiet gewählt):</label>
                            <input type="text" id="postalCode" pattern="[0-9]{5}" placeholder="z.B. 68159">
                        </div>
                        <div class="form-group">
                            <label for="areaName">Gebiet/Gemeinde (optional, wenn PLZ gewählt):</label>
                            <input type="text" id="areaName" placeholder="z.B. Mannheim">
                        </div>
                        <button type="submit">Abonnement hinzufügen</button>
                    </form>
                </div>

                <div class="section">
                    <h2>Ihre Abonnements</h2>
                    <div class="subscription-list" id="subscriptionList">
                        ${subscriptions.length === 0 
                            ? '<p>Keine Abonnements vorhanden.</p>'
                            : subscriptions.map(sub => {
                                const court = courts.find(c => c.id === sub.court_id);
                                const courtName = court ? court.name : sub.court_id;
                                const postalCodeEscaped = escapeJs(sub.postal_code || '');
                                const areaNameEscaped = escapeJs(sub.area_name || '');
                                const courtIdEscaped = escapeJs(sub.court_id);
                                return `
                                    <div class="subscription-item" data-id="${escapeHtml(String(sub.id))}">
                                        <div>
                                            <strong>${escapeHtml(courtName)}</strong><br>
                                            ${sub.area_name ? `Gebiet: ${escapeHtml(sub.area_name)}` : ''}
                                            ${sub.postal_code ? `PLZ: ${escapeHtml(sub.postal_code)}` : ''}
                                        </div>
                                        <button class="btn-danger" onclick="removeSubscription('${postalCodeEscaped}', '${areaNameEscaped}', '${courtIdEscaped}')">Entfernen</button>
                                    </div>
                                `;
                            }).join('')
                        }
                    </div>
                </div>

                <script>
                    document.getElementById('addSubscriptionForm').addEventListener('submit', async (e) => {
                        e.preventDefault();
                        const courtId = document.getElementById('courtId').value;
                        const postalCode = document.getElementById('postalCode').value;
                        const areaName = document.getElementById('areaName').value;

                        if (!courtId) {
                            alert('Bitte wählen Sie ein Amtsgericht');
                            return;
                        }

                        if (!postalCode && !areaName) {
                            alert('Bitte geben Sie entweder eine Postleitzahl oder ein Gebiet an');
                            return;
                        }

                        try {
                            const response = await fetch('/api/subscriptions', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ courtId, postalCode: postalCode || null, areaName: areaName || null })
                            });

                            const data = await response.json();
                            if (response.ok) {
                                alert('Abonnement hinzugefügt!');
                                location.reload();
                            } else {
                                alert('Fehler: ' + data.error);
                            }
                        } catch (error) {
                            alert('Fehler beim Hinzufügen des Abonnements');
                        }
                    });

                    async function removeSubscription(postalCode, areaName, courtId) {
                        if (!confirm('Möchten Sie dieses Abonnement wirklich entfernen?')) {
                            return;
                        }

                        try {
                            const response = await fetch('/api/subscriptions', {
                                method: 'DELETE',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ courtId, postalCode: postalCode || null, areaName: areaName || null })
                            });

                            const data = await response.json();
                            if (response.ok) {
                                alert('Abonnement entfernt!');
                                location.reload();
                            } else {
                                alert('Fehler: ' + data.error);
                            }
                        } catch (error) {
                            alert('Fehler beim Entfernen des Abonnements');
                        }
                    }
                </script>
            </body>
            </html>
        `);
    } catch (error) {
        logger.error('Manage subscriptions error:', error);
        res.status(500).send('Fehler beim Laden der Seite');
    }
});

module.exports = { router, initialize };

