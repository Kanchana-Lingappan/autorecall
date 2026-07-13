'use strict';
const express = require('express');
const router  = express.Router();
const V = require('../controllers/vehicleController');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

router.get('/',         V.index);
router.get('/add',      V.showAdd);
router.post('/add',     V.add);
router.get('/:id/edit', V.showEdit);
router.put('/:id',      V.edit);
router.delete('/:id',   V.delete);

module.exports = router;
