'use strict';

const express         = require('express');
const router          = express.Router();
const AdminController = require('../controllers/adminController');
const isAdmin         = require('../middleware/isAdmin');
const adminData       = require('../middleware/adminData');

// Public routes (no auth)
router.get('/login',  AdminController.showLogin);
router.post('/login', AdminController.handleLogin);
router.get('/logout', AdminController.logout);

// Apply isAdmin + adminData to all protected routes below
router.use(isAdmin, adminData);

// Dashboard
router.get('/', AdminController.dashboard);

// Shops
router.get('/shops',                   AdminController.shops);
router.get('/create-shop',             AdminController.showCreateShop);
router.post('/create-shop',            AdminController.createShop);
router.get('/shops/:id/edit',          AdminController.showEditShop);
router.post('/shops/:id/edit',         AdminController.editShop);
router.post('/shops/:id/delete',       AdminController.deleteShop);
router.post('/shops/:id/toggle',       AdminController.toggleShopStatus);

// Users
router.get('/users',                   AdminController.users);
router.post('/users/:id/remove',       AdminController.removeUser);

// Billing
router.get('/billing',                 AdminController.billing);
router.post('/shops/:id/plan',         AdminController.changePlan);

// Activity Log
router.get('/activity',                AdminController.activity);
router.post('/activity/clear',         AdminController.clearActivity);

// Announcements
router.get('/announcements',             AdminController.announcements);
router.post('/announcements',            AdminController.createAnnouncement);
router.post('/announcements/:id/delete', AdminController.deleteAnnouncement);

// System Settings
router.get('/settings',                AdminController.settings);
router.post('/settings',               AdminController.saveSettings);

module.exports = router;