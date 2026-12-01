<template>
  <div style="padding: 20px;">
    <el-card>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>Catálogo de Servicios y Tiempos</h2>
        <el-button type="primary" @click="abrirModalNuevo">Nuevo Servicio</el-button>
      </div>

      <el-table :data="servicios" style="width: 100%" v-loading="cargando">
        <el-table-column prop="categoria" label="Categoría" width="150"></el-table-column>
        <el-table-column prop="nombre" label="Servicio"></el-table-column>
        <el-table-column prop="tiempo_estimado" label="Tiempo (min)" width="120"></el-table-column>
        
        <!-- COLUMNA DE ACCIONES CORREGIDA -->
        <el-table-column label="Acciones" width="200" align="center">
          <template #default="scope">
            <el-button size="small" type="warning" @click="abrirModalEditar(scope.row)" style="margin-right: 8px;">Editar</el-button>
            <el-button size="small" type="danger" @click="eliminarServicio(scope.row.id)">Eliminar</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Modal para Crear/Editar -->
    <el-dialog v-model="modalVisible" :title="esEdicion ? 'Editar Servicio' : 'Nuevo Servicio'" width="400px">
      <el-form :model="formulario" label-position="top">
        <el-form-item label="Categoría">
          <el-input v-model="formulario.categoria" placeholder="Ej: Mantenimiento"></el-input>
        </el-form-item>
        <el-form-item label="Nombre del Servicio">
          <el-input v-model="formulario.nombre" placeholder="Ej: Cambio de aceite"></el-input>
        </el-form-item>
        <el-form-item label="Tiempo Estimado (minutos)">
          <el-input v-model="formulario.tiempo_estimado" type="number" placeholder="Ej: 30"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">Cancelar</el-button>
        <el-button type="primary" @click="guardarServicio" :loading="guardando">Guardar</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const servicios = ref([])
const cargando = ref(false)
const modalVisible = ref(false)
const esEdicion = ref(false)
const guardando = ref(false)
const idEdicion = ref(null)

const formulario = ref({ categoria: '', nombre: '', tiempo_estimado: '' })

const cargarServicios = async () => {
  cargando.value = true
  try {
    const res = await axios.get('http://localhost:3000/api/catalogo')
    servicios.value = res.data
  } catch (error) {
    ElMessage.error('Error al cargar el catálogo')
  } finally {
    cargando.value = false
  }
}

const abrirModalNuevo = () => {
  esEdicion.value = false
  formulario.value = { categoria: '', nombre: '', tiempo_estimado: '' }
  modalVisible.value = true
}

const abrirModalEditar = (servicio) => {
  esEdicion.value = true
  idEdicion.value = servicio.id
  formulario.value = { categoria: servicio.categoria, nombre: servicio.nombre, tiempo_estimado: servicio.tiempo_estimado }
  modalVisible.value = true
}

const guardarServicio = async () => {
  if (!formulario.value.categoria || !formulario.value.nombre || !formulario.value.tiempo_estimado) {
    return ElMessage.warning('Todos los campos son obligatorios')
  }
  
  guardando.value = true
  try {
    if (esEdicion.value) {
      await axios.put(`http://localhost:3000/api/catalogo/${idEdicion.value}`, formulario.value)
      ElMessage.success('Servicio actualizado')
    } else {
      await axios.post('http://localhost:3000/api/catalogo', formulario.value)
      ElMessage.success('Servicio creado')
    }
    modalVisible.value = false
    cargarServicios()
  } catch (error) {
    ElMessage.error('Error al guardar el servicio')
  } finally {
    guardando.value = false
  }
}

const eliminarServicio = (id) => {
  ElMessageBox.confirm('¿Eliminar este servicio del catálogo?', 'Advertencia', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:3000/api/catalogo/${id}`)
      ElMessage.success('Servicio eliminado')
      cargarServicios()
    } catch (error) {
      ElMessage.error('Error al eliminar el servicio')
    }
  }).catch(() => {})
}

onMounted(() => {
  cargarServicios()
})
</script>