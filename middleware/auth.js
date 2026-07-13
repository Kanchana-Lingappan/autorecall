'use strict';

/**
 * Middleware — redirect to login if no session
 */
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  req.flash('error', 'Please log in to continue.');
  return res.redirect('/auth/login');
}

/**
 * Middleware — redirect to dashboard if already logged in
 */
function isGuest(req, res, next) {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  return next();
}

module.exports = { isAuthenticated, isGuest };
