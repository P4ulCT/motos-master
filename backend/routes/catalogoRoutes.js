const express = require('express');
const router = express.Router();
const { obtenerCatalogo, crearServicioCatalogo, actualizarServicioCatalogo, eliminarServicioCatalogo } = require('../controllers/catalogoController');

router.get('/', obtenerCatalogo);
router.post('/', crearServicioCatalogo);
router.put('/:id', actualizarServicioCatalogo);
router.delete('/:id', eliminarServicioCatalogo);

module.exports = router;