'use strict';

const bcrypt = require('bcryptjs');
const db     = require('../config/db');

const AuthController = {

  showLogin(req, res) {
    res.render('auth/login', {
      title:   'Login',
      errors:  req.flash('error'),
      success: req.flash('success')
    });
  },

  async login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
      req.flash('error', 'Email and password are required.');
      return res.redirect('/auth/login');
    }

    try {
      const result = await db.query('SELECT * FROM users WHERE email=$1', [email.toLowerCase().trim()]);
      const user   = result.rows[0];

      if (!user) {
        req.flash('error', 'Invalid email or password.');
        return res.redirect('/auth/login');
      }

      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        req.flash('error', 'Invalid email or password.');
        return res.redirect('/auth/login');
      }

      req.session.userId   = user.id;
      req.session.userName = user.name;
      req.session.userRole = user.role;
      req.flash('success', `Welcome back, ${user.name}!`);
      return res.redirect(user.role === 'admin' ? '/admin' : '/dashboard');

    } catch (err) {
      console.error('Login error:', err);
      req.flash('error', 'Something went wrong. Please try again.');
      return res.redirect('/auth/login');
    }
  },

  showRegister(req, res) {
    res.render('auth/register', {
      title:  'Register',
      errors: req.flash('error')
    });
  },

  async register(req, res) {
    const { name, email, password, confirm_password } = req.body;

    if (!name || !email || !password) {
      req.flash('error', 'All fields are required.');
      return res.redirect('/auth/register');
    }
    if (password !== confirm_password) {
      req.flash('error', 'Passwords do not match.');
      return res.redirect('/auth/register');
    }
    if (password.length < 6) {
      req.flash('error', 'Password must be at least 6 characters.');
      return res.redirect('/auth/register');
    }

    try {
      const existing = await db.query('SELECT id FROM users WHERE email=$1', [email.toLowerCase().trim()]);
      if (existing.rows.length > 0) {
        req.flash('error', 'Email already registered.');
        return res.redirect('/auth/register');
      }

      const hash = await bcrypt.hash(password, 10);
      await db.query(
        'INSERT INTO users (name, email, password) VALUES ($1,$2,$3)',
        [name.trim(), email.toLowerCase().trim(), hash]
      );

      req.flash('success', 'Account created! Please log in.');
      return res.redirect('/auth/login');
    } catch (err) {
      console.error('Register error:', err);
      req.flash('error', 'Something went wrong. Please try again.');
      return res.redirect('/auth/register');
    }
  },

  showForgotPassword(req, res) {
    res.render('auth/forgot-password', {
      title:   'Forgot Password',
      errors:  req.flash('error'),
      success: req.flash('success')
    });
  },

  async handleForgotPassword(req, res) {
    const { email } = req.body;
    try {
      const result = await db.query(
        `SELECT id FROM users WHERE email = $1`, [email.trim().toLowerCase()]
      );
      if (!result.rows.length) {
        req.flash('error', 'No account found with that email.');
        return res.redirect('/auth/forgot-password');
      }
      req.session.resetEmail = email.trim().toLowerCase();
      return res.redirect('/auth/reset-password');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Something went wrong.');
      return res.redirect('/auth/forgot-password');
    }
  },

  showResetPassword(req, res) {
    if (!req.session.resetEmail) return res.redirect('/auth/forgot-password');
    res.render('auth/reset-password', {
      title:  'Reset Password',
      email:  req.session.resetEmail,
      errors: req.flash('error')
    });
  },

  async handleResetPassword(req, res) {
    const { email, password, confirm } = req.body;
    if (!req.session.resetEmail || req.session.resetEmail !== email) {
      return res.redirect('/auth/forgot-password');
    }
    if (password !== confirm) {
      req.flash('error', 'Passwords do not match.');
      return res.redirect('/auth/reset-password');
    }
    if (password.length < 6) {
      req.flash('error', 'Password must be at least 6 characters.');
      return res.redirect('/auth/reset-password');
    }
    try {
      const hash = await bcrypt.hash(password, 10);
      await db.query(`UPDATE users SET password = $1 WHERE email = $2`, [hash, email]);
      delete req.session.resetEmail;
      req.flash('success', 'Password reset successfully. Please log in.');
      return res.redirect('/auth/login');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to reset password.');
      return res.redirect('/auth/reset-password');
    }
  },

  logout(req, res) {
    req.session.destroy(() => {
      res.redirect('/auth/login');
    });
  }
};

module.exports = AuthController;