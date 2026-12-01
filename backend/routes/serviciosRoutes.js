const express = require('express');
const router = express.Router();
const { obtenerServicios, crearServicio } = require('../controllers/serviciosController');

router.get('/', obtenerServicios);
router.post('/', crearServicio);

module.exports = router;