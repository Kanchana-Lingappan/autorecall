'use strict';
const express = require('express');
const router  = express.Router();
const SettingsController = require('../controllers/settingsController');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

router.get('/',          SettingsController.show);
router.post('/workshop', SettingsController.saveWorkshop);
router.post('/reminders',SettingsController.saveReminders);
router.post('/password', SettingsController.changePassword);

module.exports = router;
