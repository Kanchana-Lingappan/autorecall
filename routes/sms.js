'use strict';

const express    = require('express');
const router     = express.Router();
const SmsController = require('../controllers/smsController');

// Middleware: must be logged in as shop owner
function isAuth(req, res, next) {
  if (req.session && req.session.userId) return next();
  res.redirect('/auth/login');
}

router.get('/', isAuth, (req, res) => res.redirect('/sms/promotions'));
router.get('/promotions',  isAuth, SmsController.showPromotions);
router.post('/promotions', isAuth, SmsController.sendPromotion);

module.exports = router;