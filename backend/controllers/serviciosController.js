const db = require('../config/db');

// Obtener historial de servicios con datos de la moto
const obtenerServicios = async (req, res) => {
  const { busqueda } = req.query;
  
  try {
    // Unimos servicios con citas para traer kilometraje y gasolina
    let query = `
      SELECT s.*, m.marca, m.modelo, m.placa, c.nombre AS cliente_nombre, c.cedula,
             ci.kilometraje_ingreso, ci.nivel_gasolina
      FROM servicios s
      JOIN motos m ON s.moto_id = m.id
      JOIN clientes c ON m.cliente_id = c.id
      LEFT JOIN citas ci ON s.cita_id = ci.id
    `;
    
    let params = [];
    if (busqueda) {
      query += ` WHERE c.nombre LIKE ? OR c.cedula LIKE ?`;
      params = [`%${busqueda}%`, `%${busqueda}%`];
    }
    
    query += ` ORDER BY s.fecha DESC`;
    
    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener servicios' });
  }
};

// Registrar un servicio y descontar insumos (Lógica transaccional)
const crearServicio = async (req, res) => {
  const { moto_id, descripcion, observaciones, insumos } = req.body; 
  // 'insumos' será un arreglo: [{insumo_id: 1, cantidad_usada: 2}, ...]

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction(); // Iniciamos transacción para asegurar que todo se guarde o nada se guarde

    // 1. Guardar el servicio principal
    const [resultServicio] = await connection.query(
      'INSERT INTO servicios (moto_id, descripcion, observaciones) VALUES (?, ?, ?)',
      [moto_id, descripcion, observaciones]
    );
    const servicioId = resultServicio.insertId;

    // 2. Si se usaron insumos, guardarlos en el detalle y descontar del stock
    if (insumos && insumos.length > 0) {
      for (let item of insumos) {
        await connection.query(
          'INSERT INTO servicios (moto_id, cita_id, descripcion, observaciones, fecha) VALUES (?, ?, ?, ?, NOW())',
          [moto_id, id, motivo, observaciones] 
        );
        // Descontar del inventario
        await connection.query(
          'UPDATE insumos SET cantidad = cantidad - ? WHERE id = ?',
          [item.cantidad_usada, item.insumo_id]
        );
      }
    }

    await connection.commit(); // Confirmamos todos los cambios
    res.status(201).json({ mensaje: 'Servicio registrado y stock actualizado' });
  } catch (error) {
    await connection.rollback(); // Si algo falla, se deshace todo
    console.error(error);
    res.status(500).json({ error: 'Error al registrar el servicio' });
  } finally {
    connection.release();
  }
};

module.exports = { obtenerServicios, crearServicio };