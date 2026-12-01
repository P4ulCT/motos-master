const express = require('express');
const router = express.Router();
const { login, cambiarPassword } = require('../controllers/authController');

router.post('/login', login);
router.put('/cambiar-password', cambiarPassword);

module.exports = router;