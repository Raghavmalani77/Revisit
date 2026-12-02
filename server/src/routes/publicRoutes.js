const express = require('express');
const { getPublicProfile } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/profile/:username', getPublicProfile);

module.exports = router;
