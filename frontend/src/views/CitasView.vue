<template>
  <div style="padding: 20px;">
    <el-card>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>Agendamiento de Citas</h2>
        <div>
          <el-button type="primary" @click="abrirModalNuevo">Agendar Cita</el-button>
        </div>
      </div>

      <!-- Envolvemos la tabla en un div con scroll horizontal -->
      <div style="overflow-x: auto;">
        <el-table 
          :data="citas" 
          style="width: 100%; min-width: 1000px;" 
          v-loading="cargando" 
          :row-class-name="tableRowClassName"
        >
          <el-table-column prop="id" label="ID" width="60"></el-table-column>
          <el-table-column prop="cliente_nombre" label="Cliente" width="150"></el-table-column>
          
          <!-- Columna Moto compacta -->
          <el-table-column label="Moto" width="180">
            <template #default="scope">
              {{ scope.row.marca }} {{ scope.row.modelo }}
              <br>
              <small style="color: gray;">{{ scope.row.placa }}</small>
            </template>
          </el-table-column>

          <!-- Columna Detalles compacta -->
          <el-table-column label="Detalles" width="220">
            <template #default="scope">
              <div style="font-size: 12px;">
                <div><strong>Fecha:</strong> {{ formatearFecha(scope.row.fecha) }}</div>
                <div><strong>Duración:</strong> {{ scope.row.duracion_minutos }} min</div>
                <div><strong>Km:</strong> {{ scope.row.kilometraje_ingreso || 'N/A' }} | <strong>Gas:</strong> {{ scope.row.nivel_gasolina || 'N/A' }}</div>
                <el-tag v-if="esHoy(scope.row.fecha) && scope.row.estado === 'pendiente'" type="danger" effect="dark" size="small" style="margin-top: 5px;">
                  ¡CITA PARA HOY!
                </el-tag>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="motivo" label="Motivo" width="200">
            <template #default="scope">
              <span style="font-size: 12px;">{{ scope.row.motivo }}</span>
            </template>
          </el-table-column>

          <el-table-column label="Estado" width="120">
            <template #default="scope">
              <el-tag v-if="scope.row.estado === 'pendiente'" type="warning">Pendiente</el-tag>
              <el-tag v-else-if="scope.row.estado === 'completada'" type="success">Completada</el-tag>
              <el-tag v-else type="danger">Cancelada</el-tag>
            </template>
          </el-table-column>

          <el-table-column label="Acciones" width="250">
            <template #default="scope">
              <el-button size="small" type="primary" @click="cambiarEstado(scope.row.id, 'completada')" v-if="scope.row.estado === 'pendiente'">Completar</el-button>
              <el-button size="small" type="warning" @click="abrirModalEditar(scope.row)" v-if="scope.row.estado === 'pendiente'">Editar</el-button>
              <el-button size="small" type="danger" @click="eliminarCita(scope.row.id)">Eliminar</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- Modal para Agendar/Editar Cita -->
    <el-dialog v-model="modalVisible" :title="esEdicion ? 'Editar Cita' : 'Agendar Nueva Cita'" width="650px">
      <el-form ref="formRef" :model="formulario" :rules="reglas" label-position="top">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="Cliente" prop="cliente_id">
              <el-select v-model="formulario.cliente_id" placeholder="Seleccione" style="width: 100%" @change="cargarMotosCliente" :disabled="esEdicion">
                <el-option v-for="c in clientes" :key="c.id" :label="c.nombre" :value="c.id"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Moto del Cliente" prop="moto_id">
              <el-select v-model="formulario.moto_id" placeholder="Seleccione" style="width: 100%" :disabled="esEdicion">
                <el-option v-for="m in motosCliente" :key="m.id" :label="`${m.marca} ${m.modelo} (${m.placa})`" :value="m.id"></el-option>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- SELECCIÓN DE SERVICIOS CON BOTÓN AGREGAR -->
        <el-form-item label="Servicios a Realizar">
          <div style="display: flex; gap: 10px; margin-bottom: 10px;">
            <el-select v-model="servicioParaAgregar" placeholder="Seleccione un servicio para agregar" style="flex: 1">
              <el-option 
                v-for="servicio in catalogo" 
                :key="servicio.id" 
                :label="`[${servicio.categoria}] ${servicio.nombre} - ${servicio.tiempo_estimado} min`" 
                :value="servicio">
              </el-option>
            </el-select>
            <el-button type="primary" @click="agregarServicioALista" icon="Plus">Agregar</el-button>
          </div>

          <!-- Tabla de servicios agregados -->
          <el-table :data="serviciosSeleccionados" size="small" border style="width: 100%">
            <el-table-column prop="nombre" label="Servicio"></el-table-column>
            <el-table-column prop="tiempo_estimado" label="Tiempo (min)" width="100"></el-table-column>
            <el-table-column label="Acción" width="80" align="center">
              <template #default="scope">
                <el-button size="small" type="danger" icon="Delete" circle @click="quitarServicio(scope.$index)"></el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="Duración Total">
              <el-input v-model="tiempoTotalTexto" disabled style="width: 100%; font-weight: bold; color: #409EFF;">
                <template #append>minutos</template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Fecha y Hora (Inicio)" prop="fecha">
              <el-date-picker 
                v-model="formulario.fecha" 
                type="datetime" 
                format="YYYY-MM-DD HH:mm"
                value-format="YYYY-MM-DD HH:mm:00" 
                placeholder="Seleccione fecha y hora" 
                style="width: 100%" 
                :disabled-date="deshabilitarFechasPasadas"
                @change="alCambiarFecha"
              />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="Kilometraje al ingresar">
          <el-input v-model="formulario.kilometraje_ingreso" type="number" placeholder="Ej: 15000"></el-input>
        </el-form-item>
        <el-form-item label="Nivel de Gasolina al ingresar">
          <el-select v-model="formulario.nivel_gasolina" placeholder="Seleccione" style="width: 100%">
            <el-option label="Vacío" value="Vacío"></el-option>
            <el-option label="1/4" value="1/4"></el-option>
            <el-option label="Mitad" value="Mitad"></el-option>
            <el-option label="3/4" value="3/4"></el-option>
            <el-option label="Lleno" value="Lleno"></el-option>
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">Cancelar</el-button>
        <el-button type="primary" @click="guardarCita">Guardar Cita</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const citas = ref([])
const clientes = ref([])
const motosCliente = ref([]) 
const cargando = ref(false)
const modalVisible = ref(false)
const formRef = ref(null) 
const horasOcupadas = ref([]) 
const catalogo = ref([]) 

// Variables para la selección
const servicioParaAgregar = ref(null)
const serviciosSeleccionados = ref([])
const tiempoTotalTexto = ref('0')

// Variables para edición
const esEdicion = ref(false)
const idEdicion = ref(null)

const formulario = ref({
  cliente_id: null,
  moto_id: null,
  fecha: '',
  motivo: '',
  kilometraje_ingreso: '',
  nivel_gasolina: '',
  duracion_minutos: 0
})

const reglas = {
  cliente_id: [{ required: true, message: 'Seleccione un cliente', trigger: 'change' }],
  moto_id: [{ required: true, message: 'Seleccione una moto', trigger: 'change' }],
  fecha: [{ required: true, message: 'Seleccione fecha y hora', trigger: 'change' }]
}

const calcularDuracion = () => {
  let total = 0
  serviciosSeleccionados.value.forEach(servicio => {
    total += servicio.tiempo_estimado
  })
  
  formulario.value.duracion_minutos = total
  
  if (total >= 60) {
    const horas = Math.floor(total / 60)
    const mins = total % 60
    tiempoTotalTexto.value = mins > 0 ? `${horas}h ${mins}m` : `${horas}h`
  } else {
    tiempoTotalTexto.value = `${total}`
  }

  formulario.value.motivo = serviciosSeleccionados.value.map(s => s.nombre).join(', ')
}

const agregarServicioALista = () => {
  if (!servicioParaAgregar.value) return ElMessage.warning('Seleccione un servicio primero');
  
  const yaExiste = serviciosSeleccionados.value.find(s => s.id === servicioParaAgregar.value.id);
  if (yaExiste) {
    return ElMessage.warning('Ese servicio ya está en la lista');
  }

  serviciosSeleccionados.value.push(servicioParaAgregar.value);
  servicioParaAgregar.value = null;
  calcularDuracion();
}

const quitarServicio = (index) => {
  serviciosSeleccionados.value.splice(index, 1);
  calcularDuracion();
}

const cargarDatos = async () => {
  cargando.value = true
  try {
    const resCitas = await axios.get('http://localhost:3000/api/citas')
    citas.value = resCitas.data
    
    const resClientes = await axios.get('http://localhost:3000/api/clientes')
    clientes.value = resClientes.data

    const resCatalogo = await axios.get('http://localhost:3000/api/catalogo')
    catalogo.value = resCatalogo.data
  } catch (error) {
    ElMessage.error('Error al cargar datos')
  } finally {
    cargando.value = false
  }
}

const abrirModalNuevo = () => {
  esEdicion.value = false
  formulario.value = { cliente_id: null, moto_id: null, fecha: '', motivo: '', kilometraje_ingreso: '', nivel_gasolina: '', duracion_minutos: 0 }
  motosCliente.value = []
  serviciosSeleccionados.value = []
  servicioParaAgregar.value = null
  tiempoTotalTexto.value = '0'
  horasOcupadas.value = []
  modalVisible.value = true
  if (formRef.value) formRef.value.clearValidate()
}

const abrirModalEditar = (cita) => {
  esEdicion.value = true
  idEdicion.value = cita.id
  
  formulario.value = {
    cliente_id: cita.cliente_id,
    moto_id: cita.moto_id,
    fecha: cita.fecha,
    motivo: cita.motivo,
    kilometraje_ingreso: cita.kilometraje_ingreso,
    nivel_gasolina: cita.nivel_gasolina,
    duracion_minutos: cita.duracion_minutos
  }

  cargarMotosCliente()

  const motivosArray = cita.motivo.split(', ')
  serviciosSeleccionados.value = catalogo.value.filter(serv => motivosArray.includes(serv.nombre))
  
  if (serviciosSeleccionados.value.length > 0) {
    calcularDuracion() 
  } else {
    tiempoTotalTexto.value = `${cita.duracion_minutos}`
  }

  modalVisible.value = true
  if (formRef.value) formRef.value.clearValidate()
}

const cargarMotosCliente = async () => {
  if (!formulario.value.cliente_id) return
  try {
    const res = await axios.get('http://localhost:3000/api/motos')
    motosCliente.value = res.data.filter(m => m.cliente_id === formulario.value.cliente_id)
  } catch (error) {
    console.error(error)
  }
}

const deshabilitarFechasPasadas = (time) => {
  return time.getTime() < Date.now() - 8.64e7;
}

const alCambiarFecha = async (valor) => {
  if (valor) {
    if (serviciosSeleccionados.value.length === 0) {
      ElMessage.warning('Por favor, seleccione al menos un servicio primero.');
      formulario.value.fecha = '';
      return;
    }

    const fechaDia = valor.substring(0, 10);
    const horaSeleccionada = valor.substring(11, 16) + ':00'; 
    
    try {
      const res = await axios.get(`http://localhost:3000/api/citas/ocupadas?fecha=${fechaDia}`);
      horasOcupadas.value = res.data;
      
      if (horasOcupadas.value.includes(horaSeleccionada)) {
        ElMessage.warning('Ese horario ya está reservado. Por favor, selecciona una nueva fecha y hora.');
        formulario.value.fecha = ''; 
      }
    } catch (error) {
      console.error(error);
    }
  }
}

const guardarCita = async () => {
  if (!formRef.value) return
  
  if (serviciosSeleccionados.value.length === 0) {
    return ElMessage.warning('Debe seleccionar al menos un servicio para agendar la cita.');
  }
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (esEdicion.value) {
          await axios.put(`http://localhost:3000/api/citas/${idEdicion.value}`, formulario.value)
          ElMessage.success('Cita actualizada exitosamente')
        } else {
          await axios.post('http://localhost:3000/api/citas', formulario.value)
          ElMessage.success('Cita agendada exitosamente')
        }
        modalVisible.value = false
        cargarDatos()
      } catch (error) {
        ElMessage.error('Error al guardar la cita')
      }
    } else {
      ElMessage.warning('Por favor, llene todos los campos obligatorios')
    }
  })
}

const cambiarEstado = async (id, nuevoEstado) => {
  if (nuevoEstado === 'completada') {
    ElMessageBox.prompt('Ingrese las observaciones o servicios realizados:', 'Completar Cita', {
      confirmButtonText: 'Completar',
      cancelButtonText: 'Cancelar',
      inputPlaceholder: 'Ej: Se cambió el aceite y se ajustó la cadena...',
      inputValidator: (value) => {
        if (!value) return 'Debe ingresar las observaciones para completar';
        return true;
      }
    }).then(async ({ value }) => {
      try {
        await axios.put(`http://localhost:3000/api/citas/${id}/estado`, { 
          estado: nuevoEstado, 
          observaciones: value 
        })
        ElMessage.success('Cita completada y guardada en el historial')
        cargarDatos()
      } catch (error) {
        ElMessage.error('Error al actualizar')
      }
    }).catch(() => {})
  }
}

const eliminarCita = (id) => {
  ElMessageBox.confirm('¿Eliminar esta cita?', 'Advertencia', { type: 'warning' }).then(async () => {
    await axios.delete(`http://localhost:3000/api/citas/${id}`)
    ElMessage.success('Cita eliminada')
    cargarDatos()
  }).catch(() => {})
}

const formatearFecha = (fechaString) => {
  if (!fechaString) return ''
  const fecha = String(fechaString).substring(0, 16); 
  const [datePart, timePart] = fecha.split(' ');
  const [year, month, day] = datePart.split('-');
  return `${day}/${month}/${year} ${timePart}`;
}

const esHoy = (fechaString) => {
  if (!fechaString) return false;
  const hoy = new Date();
  const fechaCita = new Date(fechaString);
  return hoy.getDate() === fechaCita.getDate() &&
         hoy.getMonth() === fechaCita.getMonth() &&
         hoy.getFullYear() === fechaCita.getFullYear();
}

const tableRowClassName = ({ row }) => {
  if (esHoy(row.fecha) && row.estado === 'pendiente') {
    return 'fila-hoy'; 
  }
  return '';
}

onMounted(() => {
  cargarDatos()
})
</script>

<style>
.el-table .fila-hoy {
  background-color: #fdf6ec !important; 
  font-weight: bold;
}
</style>