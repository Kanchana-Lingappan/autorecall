'use strict';
const express = require('express');
const router  = express.Router();
const AuthController = require('../controllers/authController');
const { isGuest } = require('../middleware/auth');

router.get( '/login',    isGuest, AuthController.showLogin);
router.post('/login',    isGuest, AuthController.login);
router.get( '/register', isGuest, AuthController.showRegister);
router.post('/register', isGuest, AuthController.register);
router.get( '/logout',            AuthController.logout);

router.get( '/forgot-password',  isGuest, AuthController.showForgotPassword);
router.post('/forgot-password',  isGuest, AuthController.handleForgotPassword);
router.get( '/reset-password',   isGuest, AuthController.showResetPassword);
router.post('/reset-password',   isGuest, AuthController.handleResetPassword);

module.exports = router;