const db = require('../config/db');

// Obtener todas las citas
const obtenerCitas = async (req, res) => {
  try {
    const query = `
      SELECT ci.*, c.nombre AS cliente_nombre, m.marca, m.modelo, m.placa 
      FROM citas ci
      JOIN clientes c ON ci.cliente_id = c.id
      JOIN motos m ON ci.moto_id = m.id
      ORDER BY ci.fecha ASC
    `;
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener las citas' });
  }
};

// Crear cita
const crearCita = async (req, res) => {
  const { cliente_id, moto_id, fecha, motivo, kilometraje_ingreso, nivel_gasolina, duracion_minutos } = req.body;
  
  if (!cliente_id || !moto_id || !fecha) {
    return res.status(400).json({ error: 'Cliente, moto y fecha son obligatorios' });
  }

  try {
    const fechaLimpia = String(fecha).replace('T', ' ').substring(0, 19);
    await db.query(
      'INSERT INTO citas (cliente_id, moto_id, fecha, motivo, kilometraje_ingreso, nivel_gasolina, duracion_minutos) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [cliente_id, moto_id, fechaLimpia, motivo, kilometraje_ingreso || 0, nivel_gasolina || 'No especificado', duracion_minutos || 30]
    );
    res.status(201).json({ mensaje: 'Cita agendada exitosamente' });
  } catch (error) {
    console.error(error); 
    res.status(500).json({ error: 'Error al agendar la cita' });
  }
};

// ACTUALIZAR CITA (Nueva función)
const actualizarCita = async (req, res) => {
  const { id } = req.params;
  const { fecha, motivo, kilometraje_ingreso, nivel_gasolina, duracion_minutos } = req.body;

  try {
    const fechaLimpia = String(fecha).replace('T', ' ').substring(0, 19);
    await db.query(
      'UPDATE citas SET fecha=?, motivo=?, kilometraje_ingreso=?, nivel_gasolina=?, duracion_minutos=? WHERE id=?',
      [fechaLimpia, motivo, kilometraje_ingreso, nivel_gasolina, duracion_minutos, id]
    );
    res.json({ mensaje: 'Cita actualizada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la cita' });
  }
};

// Obtener horas ocupadas
const obtenerHorasOcupadas = async (req, res) => {
  const { fecha } = req.query; 
  if (!fecha) return res.json([]);

  try {
    const [rows] = await db.query(
      `SELECT DATE_FORMAT(fecha, '%H:%i:%s') AS hora_inicio, duracion_minutos 
       FROM citas 
       WHERE DATE(fecha) = ? AND estado = "pendiente"`,
      [fecha]
    );
    
    let horasBloqueadas = [];

    rows.forEach(cita => {
      const [h, m, s] = cita.hora_inicio.split(':');
      const minutosInicio = parseInt(h) * 60 + parseInt(m);
      const duracion = cita.duracion_minutos || 30;

      for (let i = 0; i < duracion; i += 15) {
        const minutosBloqueados = minutosInicio + i;
        const hBloqueo = Math.floor(minutosBloqueados / 60);
        const mBloqueo = minutosBloqueados % 60;
        const horaString = `${String(hBloqueo).padStart(2, '0')}:${String(mBloqueo).padStart(2, '0')}:00`;
        horasBloqueadas.push(horaString);
      }
    });

    res.json([...new Set(horasBloqueadas)]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener horas ocupadas' });
  }
};

// Actualizar estado de la cita
const actualizarEstadoCita = async (req, res) => {
  const { id } = req.params;
  const { estado, observaciones } = req.body; 

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query('UPDATE citas SET estado = ?, observaciones = ? WHERE id = ?', [estado, observaciones, id]);
    
       if (estado === 'completada') {
      const [cita] = await connection.query('SELECT moto_id, motivo FROM citas WHERE id = ?', [id]);
      
      if (cita.length > 0) {
        const { moto_id, motivo } = cita[0];
        // AQUÍ AGREGAMOS EL 'id' (que es el cita_id) EN EL INSERT
        await connection.query(
          'INSERT INTO servicios (moto_id, cita_id, descripcion, observaciones, fecha) VALUES (?, ?, ?, ?, NOW())',
          [moto_id, id, motivo, observaciones]
        );
      }
    }

    await connection.commit();
    res.json({ mensaje: 'Estado actualizado' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la cita' });
  } finally {
    connection.release();
  }
};

// Eliminar cita
const eliminarCita = async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM citas WHERE id = ?', [id]);
    res.json({ mensaje: 'Cita eliminada' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar la cita' });
  }
};

// EXPORTAMOS TODO, INCLUYENDO actualizarCita
module.exports = { 
  obtenerCitas, 
  crearCita, 
  actualizarCita, 
  actualizarEstadoCita, 
  eliminarCita, 
  obtenerHorasOcupadas 
};