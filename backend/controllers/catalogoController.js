const db = require('../config/db');

// Obtener todos los servicios del catálogo
const obtenerCatalogo = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM catalogo_servicios ORDER BY categoria, nombre');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener el catálogo' });
  }
};

// Crear un nuevo servicio
const crearServicioCatalogo = async (req, res) => {
  const { categoria, nombre, tiempo_estimado } = req.body;
  if (!categoria || !nombre || !tiempo_estimado) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios' });
  }
  try {
    await db.query(
      'INSERT INTO catalogo_servicios (categoria, nombre, tiempo_estimado) VALUES (?, ?, ?)',
      [categoria, nombre, tiempo_estimado]
    );
    res.status(201).json({ mensaje: 'Servicio creado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al crear el servicio' });
  }
};

// Actualizar un servicio
const actualizarServicioCatalogo = async (req, res) => {
  const { id } = req.params;
  const { categoria, nombre, tiempo_estimado } = req.body;
  try {
    await db.query(
      'UPDATE catalogo_servicios SET categoria=?, nombre=?, tiempo_estimado=? WHERE id=?',
      [categoria, nombre, tiempo_estimado, id]
    );
    res.json({ mensaje: 'Servicio actualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar el servicio' });
  }
};

// Eliminar un servicio
const eliminarServicioCatalogo = async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM catalogo_servicios WHERE id=?', [id]);
    res.json({ mensaje: 'Servicio eliminado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar el servicio' });
  }
};

module.exports = { obtenerCatalogo, crearServicioCatalogo, actualizarServicioCatalogo, eliminarServicioCatalogo };