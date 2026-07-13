'use strict';
const express = require('express');
const router  = express.Router();
const C = require('../controllers/customerController');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

router.get('/',           C.index);
router.get('/add',        C.showAdd);
router.post('/add',       C.add);
router.get('/:id',        C.view);
router.get('/:id/edit',   C.showEdit);
router.post('/:id/edit', C.edit);
router.delete('/:id',     C.delete);

module.exports = router;
