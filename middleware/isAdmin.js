'use strict';

module.exports = function isAdmin(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.redirect('/auth/login');
  }
  if (req.session.userRole !== 'admin') {
    return res.status(403).send(`
      <div style="font-family:sans-serif;text-align:center;padding:4rem;">
        <h1 style="color:#ef4444;">403 — Access Denied</h1>
        <p>You don't have permission to view this page.</p>
        <a href="/dashboard" style="color:#7c3aed;">Go to Dashboard</a>
      </div>
    `);
  }
  next();
};
