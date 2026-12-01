require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');

// Importar rutas
const authRoutes = require('./routes/authRoutes');
const clientesRoutes = require('./routes/clientesRoutes');
const motosRoutes = require('./routes/motosRoutes');
const citasRoutes = require('./routes/citasRoutes');
const insumosRoutes = require('./routes/insumosRoutes');
const serviciosRoutes = require('./routes/serviciosRoutes');
const catalogoRoutes = require('./routes/catalogoRoutes'); // <-- Importación correcta

// INICIALIZAMOS LA APP (Debe ir antes de usar app.use)
const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Usar las rutas
app.use('/api', authRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/motos', motosRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/insumos', insumosRoutes);
app.use('/api/servicios', serviciosRoutes);
app.use('/api/catalogo', catalogoRoutes); // <-- Ruta del catálogo

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({ mensaje: 'Servidor Motos Master funcionando 🏍️' });
});

// --- RUTA PARA CONTAR LAS CITAS DE HOY ---
app.get('/api/citas/hoy', async (req, res) => {
  try {
    // Obtenemos la fecha de hoy en formato YYYY-MM-DD
    const hoy = new Date().toISOString().slice(0, 10);
    
    // Contamos las citas pendientes de hoy
    const [rows] = await db.query(
      'SELECT COUNT(*) AS total FROM citas WHERE DATE(fecha) = ? AND estado = "pendiente"', 
      [hoy]
    );
    
    res.json({ total: rows[0].total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al contar citas' });
  }
});

// Levantar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:3000`);
});