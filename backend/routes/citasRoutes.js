const express = require('express');
const router = express.Router();
const { 
  obtenerCitas, 
  crearCita, 
  actualizarCita, 
  actualizarEstadoCita, 
  eliminarCita, 
  obtenerHorasOcupadas 
} = require('../controllers/citasController');

router.get('/', obtenerCitas);
router.get('/ocupadas', obtenerHorasOcupadas);
router.post('/', crearCita);
router.put('/:id', actualizarCita); // <-- AQUÍ ESTÁ LA RUTA PARA EDITAR
router.put('/:id/estado', actualizarEstadoCita);
router.delete('/:id', eliminarCita);

module.exports = router;