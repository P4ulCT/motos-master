const db = require('./config/db'); // Usamos tu conexión a MySQL
const bcrypt = require('bcryptjs');

const repararUsuario = async () => {
  try {
    // 1. Encriptamos la contraseña
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('admin123', salt);
    
    console.log('Hash generado:', hash);

    // 2. Lo actualizamos directamente en la base de datos
    const [result] = await db.query(
      'UPDATE usuarios SET password = ? WHERE usuario = "admin"',
      [hash]
    );

    if (result.affectedRows > 0) {
      console.log('✅ Contraseña del usuario admin actualizada en la base de datos correctamente.');
    } else {
      console.log('❌ No se encontró el usuario admin.');
    }
    
    process.exit(0); // Cerramos el script
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

repararUsuario();