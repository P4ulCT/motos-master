const db = require('../config/db');
const bcrypt = require('bcryptjs'); // <-- Importamos bcrypt

const login = async (req, res) => {
  const { usuario, password } = req.body;

  if (!usuario || !password) {
    return res.status(400).json({ error: 'Por favor, ingrese usuario y contraseña' });
  }

  try {
    const [rows] = await db.query('SELECT * FROM usuarios WHERE usuario = ?', [usuario]);

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }

    const user = rows[0];

    // EL TRUCO: Comparamos la contraseña ingresada con el hash de la base de datos
    const passwordCorrecta = await bcrypt.compare(password, user.password);

    if (!passwordCorrecta) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }

    // Si todo está bien, devolvemos los datos (sin la contraseña)
    res.json({
      mensaje: 'Login exitoso',
      usuario: {
        id: user.id,
        nombre: user.nombre,
        rol: user.rol
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
};

// Función para cambiar la contraseña
const cambiarPassword = async (req, res) => {
  const { id, passwordActual, passwordNueva } = req.body;

  if (!id || !passwordActual || !passwordNueva) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios' });
  }

  try {
    // Buscamos al usuario por su ID
    const [rows] = await db.query('SELECT * FROM usuarios WHERE id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const user = rows[0];

    // Verificamos que la contraseña actual sea correcta
    const passwordCorrecta = await bcrypt.compare(passwordActual, user.password);
    if (!passwordCorrecta) {
      return res.status(401).json({ error: 'La contraseña actual es incorrecta' });
    }

    // Encriptamos la nueva contraseña
    const salt = await bcrypt.genSalt(10);
    const hashNueva = await bcrypt.hash(passwordNueva, salt);

    // Actualizamos en la base de datos
    await db.query('UPDATE usuarios SET password = ? WHERE id = ?', [hashNueva, id]);

    res.json({ mensaje: 'Contraseña actualizada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al cambiar la contraseña' });
  }
};

module.exports = { login, cambiarPassword };