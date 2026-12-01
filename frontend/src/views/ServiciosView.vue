<template>
  <div style="padding: 20px;">
    <el-card>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>Historial de Servicios y Mantenimiento</h2>
        
        <div style="display: flex; gap: 10px;">
          <!-- BUSCADOR POR NOMBRE O CÉDULA -->
          <el-input 
            v-model="busqueda" 
            placeholder="Buscar por cliente o cédula..." 
            style="width: 250px;"
            @keyup.enter="buscarServicios"
            clearable
            @clear="buscarServicios"
          >
            <template #append>
              <el-button icon="Search" @click="buscarServicios" />
            </template>
          </el-input>

          <el-button type="primary" @click="abrirModalNuevo">Registrar Servicio</el-button>
        </div>
      </div>

      <el-table :data="servicios" style="width: 100%" v-loading="cargando">
        <el-table-column prop="id" label="ID" width="60"></el-table-column>
        <el-table-column label="Cliente">
          <template #default="scope">
            {{ scope.row.cliente_nombre }} <br>
            <small style="color: gray;">C.I: {{ scope.row.cedula }}</small>
          </template>
        </el-table-column>
        <el-table-column label="Moto">
          <template #default="scope">
            {{ scope.row.marca }} {{ scope.row.modelo }} ({{ scope.row.placa }})
          </template>
        </el-table-column>
        <el-table-column prop="descripcion" label="Servicio Realizado"></el-table-column>
        <el-table-column prop="observaciones" label="Observaciones"></el-table-column>
        <el-table-column label="Fecha">
          <template #default="scope">
            {{ formatearFecha(scope.row.fecha) }}
          </template>
        </el-table-column>
        <!-- NUEVA COLUMNA PDF -->
        <el-table-column label="PDF" width="80" align="center">
          <template #default="scope">
            <el-button type="danger" icon="Document" circle @click="imprimirPDF(scope.row)"></el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Modal para registrar servicio manual -->
    <el-dialog v-model="modalVisible" title="Registrar Nuevo Servicio" width="600px">
      <el-form :model="formulario" label-position="top">
        <el-form-item label="Moto (Seleccione)">
          <el-select v-model="formulario.moto_id" placeholder="Seleccione la moto" style="width: 100%">
            <el-option v-for="m in motos" :key="m.id" :label="`${m.marca} ${m.modelo} - ${m.placa} (Dueño: ${m.cliente_nombre})`" :value="m.id"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="Descripción del Servicio">
          <el-input v-model="formulario.descripcion" type="textarea" placeholder="Ej: Cambio de aceite y filtro..."></el-input>
        </el-form-item>
        <el-form-item label="Observaciones (Opcional)">
          <el-input v-model="formulario.observaciones" placeholder="Ej: Se encontró desgaste en la cadena"></el-input>
        </el-form-item>

        <h4 style="margin-top: 20px; margin-bottom: 10px;">Insumos Utilizados (Se descontarán del inventario)</h4>
        
        <div v-for="(item, index) in formulario.insumos" :key="index" style="display: flex; gap: 10px; margin-bottom: 10px;">
          <el-select v-model="item.insumo_id" placeholder="Seleccione Insumo" style="flex: 1">
            <el-option v-for="i in insumos" :key="i.id" :label="`${i.nombre} (Stock: ${i.cantidad})`" :value="i.id"></el-option>
          </el-select>
          <el-input-number v-model="item.cantidad_usada" :min="1" placeholder="Cant." />
          <el-button type="danger" icon="Delete" @click="formulario.insumos.splice(index, 1)"></el-button>
        </div>
        
        <el-button size="small" type="success" @click="agregarInsumo" style="width: 100%; border-style: dashed;">+ Agregar Insumo</el-button>
      </el-form>

      <template #footer>
        <el-button @click="modalVisible = false">Cancelar</el-button>
        <el-button type="primary" @click="guardarServicio" :loading="guardando">Guardar Servicio</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage } from 'element-plus'

// IMPORTAMOS EL LOGO PARA EL PDF
import logoMotos from '../assets/logo.jpeg' 

const servicios = ref([])
const motos = ref([])
const insumos = ref([])
const cargando = ref(false)
const modalVisible = ref(false)
const guardando = ref(false)
const busqueda = ref('')

const formulario = ref({
  moto_id: null,
  descripcion: '',
  observaciones: '',
  insumos: []
})

const buscarServicios = async () => {
  cargando.value = true
  try {
    const resServ = await axios.get(`http://localhost:3000/api/servicios?busqueda=${busqueda.value}`)
    servicios.value = resServ.data
  } catch (error) {
    ElMessage.error('Error al buscar servicios')
  } finally {
    cargando.value = false
  }
}

const cargarDatosFormulario = async () => {
  try {
    const resMotos = await axios.get('http://localhost:3000/api/motos')
    motos.value = resMotos.data
    
    const resInsumos = await axios.get('http://localhost:3000/api/insumos')
    insumos.value = resInsumos.data
  } catch (error) {
    console.error(error)
  }
}

const abrirModalNuevo = () => {
  formulario.value = { moto_id: null, descripcion: '', observaciones: '', insumos: [] }
  modalVisible.value = true
  cargarDatosFormulario()
}

const agregarInsumo = () => {
  formulario.value.insumos.push({ insumo_id: null, cantidad_usada: 1 })
}

const guardarServicio = async () => {
  if (!formulario.value.moto_id || !formulario.value.descripcion) {
    return ElMessage.warning('Seleccione una moto y describa el servicio')
  }
  
  formulario.value.insumos = formulario.value.insumos.filter(i => i.insumo_id !== null)

  guardando.value = true
  try {
    await axios.post('http://localhost:3000/api/servicios', formulario.value)
    ElMessage.success('Servicio registrado y stock descontado')
    modalVisible.value = false
    buscarServicios()
    cargarDatosFormulario()
  } catch (error) {
    ElMessage.error('Error al registrar el servicio')
  } finally {
    guardando.value = false
  }
}

const formatearFecha = (fechaString) => {
  if (!fechaString) return ''
  const fechaLimpia = String(fechaString).replace('T', ' ').replace('.000Z', '').substring(0, 16);
  const partes = fechaLimpia.split(' ');
  if (partes.length < 2) return fechaLimpia;
  const fecha = partes[0]; 
  const hora = partes[1];  
  const [year, month, day] = fecha.split('-');
  return `${day}/${month}/${year} ${hora}`;
}

// FUNCIÓN PARA GENERAR EL PDF CON LOGO Y CONTACTO
const imprimirPDF = (servicio) => {
  const ventana = window.open('', '_blank');
  
  ventana.document.write(`
    <html>
      <head>
        <title>Comprobante de Servicio - Motos Master</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #333; }
          .header { display: flex; align-items: center; justify-content: center; gap: 20px; border-bottom: 3px solid #c00; padding-bottom: 20px; margin-bottom: 30px; }
          .header img { height: 80px; }
          .header-text h1 { margin: 0; color: #c00; font-size: 28px; letter-spacing: 2px; }
          .header-text p { margin: 5px 0 0 0; color: #666; font-size: 14px; }
          .info-box { border: 1px solid #ddd; padding: 20px; border-radius: 8px; margin-bottom: 20px; background-color: #fafafa; }
          .info-box h3 { margin-top: 0; color: #333; border-bottom: 1px solid #eee; padding-bottom: 10px; }
          .info-row { display: flex; margin-bottom: 10px; }
          .info-label { font-weight: bold; width: 180px; color: #555; }
          .servicio-box { background-color: #fff; border-left: 5px solid #c00; padding: 20px; border-radius: 4px; margin-bottom: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
          .footer { text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px dashed #ccc; font-size: 13px; color: #555; }
          .contact-info { margin-top: 10px; font-size: 14px; color: #c00; font-weight: bold; }
        </style>
      </head>
      <body>
        
        <div class="header">
          <img src="${logoMotos}" alt="Logo Motos Master">
          <div class="header-text">
            <h1>MOTOS MASTER</h1>
            <p>Taller Mecánico de Motocicletas</p>
          </div>
        </div>

        <div class="info-box">
          <h3>Información del Cliente y Vehículo</h3>
          <div class="info-row"><div class="info-label">Propietario:</div><div>${servicio.cliente_nombre}</div></div>
          <div class="info-row"><div class="info-label">Cédula:</div><div>${servicio.cedula || 'No registrada'}</div></div>
          <div class="info-row"><div class="info-label">Vehículo:</div><div>${servicio.marca} ${servicio.modelo}</div></div>
          <div class="info-row"><div class="info-label">Placa:</div><div>${servicio.placa}</div></div>
          <div class="info-row"><div class="info-label">Fecha de Ingreso:</div><div>${formatearFecha(servicio.fecha)}</div></div>
          
          <!-- NUEVOS DATOS AQUÍ -->
          <div class="info-row"><div class="info-label">Kilometraje de Ingreso:</div><div>${servicio.kilometraje_ingreso || 'No registrado'} km</div></div>
          <div class="info-row"><div class="info-label">Nivel de Combustible:</div><div>${servicio.nivel_gasolina || 'No registrado'}</div></div>
        </div>

        <div class="servicio-box">
          <h3>Detalles del Mantenimiento</h3>
          <div class="info-row"><div class="info-label">Servicio Realizado:</div><div>${servicio.descripcion}</div></div>
          <div class="info-row"><div class="info-label">Observaciones:</div><div>${servicio.observaciones || 'Ninguna'}</div></div>
        </div>

        <div class="footer">
          <p><strong>¡Gracias por confiar en Motos Master!</strong></p>
          <p>Para cualquier información o consulta sobre su vehículo, no dude en contactarnos:</p>
          <div class="contact-info">
            📞 Teléfono: 099 3393 490 <br>
            📍 Dirección: Panamericana Norte Oe7-31 (a pocos metros de la UPC de Calderón)
          </div>
          <p style="margin-top: 15px; font-size: 11px; color: #999;">Documento generado el ${new Date().toLocaleString()}</p>
        </div>
      </body>
    </html>
  `);
  
  ventana.document.close();
  ventana.focus();
  setTimeout(() => {
    ventana.print();
  }, 500);
}
onMounted(() => {
  buscarServicios()
})
</script>