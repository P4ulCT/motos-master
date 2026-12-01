<template>
  <div style="padding: 20px;">
    <el-card>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>Gestión de Clientes</h2>
        <div>
          <el-button type="primary" @click="abrirModalNuevo">Nuevo Cliente</el-button>
          <el-button type="success" @click="$router.push('/motos')">Ir a Motos</el-button>
        </div>
      </div>

      <el-table :data="clientes" style="width: 100%" v-loading="cargando">
        <el-table-column prop="id" label="ID" width="60"></el-table-column>
        <el-table-column prop="nombre" label="Nombre Completo"></el-table-column>
        <el-table-column prop="cedula" label="Cédula"></el-table-column>
        <el-table-column prop="telefono" label="Teléfono"></el-table-column>
        <el-table-column prop="email" label="Email"></el-table-column>
        
        <!-- COLUMNA DE ACCIONES CORREGIDA -->
        <el-table-column label="Acciones" width="200" align="center">
          <template #default="scope">
            <el-button size="small" type="warning" @click="abrirModalEditar(scope.row)" style="margin-right: 8px;">Editar</el-button>
            <el-button size="small" type="danger" @click="eliminarCliente(scope.row.id)">Eliminar</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Modal para Crear/Editar -->
    <el-dialog v-model="modalVisible" :title="esEdicion ? 'Editar Cliente' : 'Nuevo Cliente'" width="500px">
      <el-form :model="formulario" label-position="top">
        <el-form-item label="Nombre">
          <el-input v-model="formulario.nombre" placeholder="Ej: Juan Perez"></el-input>
        </el-form-item>
        <el-form-item label="Cédula">
          <el-input v-model="formulario.cedula" placeholder="Ej: 1712345678"></el-input>
        </el-form-item>
        <el-form-item label="Teléfono">
          <el-input v-model="formulario.telefono" placeholder="Ej: 0999999999"></el-input>
        </el-form-item>
        <el-form-item label="Email">
          <el-input v-model="formulario.email" placeholder="Ej: correo@ejemplo.com"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">Cancelar</el-button>
        <el-button type="primary" @click="guardarCliente" :loading="guardando">Guardar</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

const router = useRouter()
const API_URL = 'http://localhost:3000/api/clientes'

const clientes = ref([])
const cargando = ref(false)
const modalVisible = ref(false)
const esEdicion = ref(false)
const guardando = ref(false)
const idEdicion = ref(null)

const formulario = ref({
  nombre: '',
  cedula: '',
  telefono: '',
  email: ''
})

const obtenerClientes = async () => {
  cargando.value = true
  try {
    const respuesta = await axios.get(API_URL)
    clientes.value = respuesta.data
  } catch (error) {
    ElMessage.error('Error al cargar los clientes')
  } finally {
    cargando.value = false
  }
}

const abrirModalNuevo = () => {
  esEdicion.value = false
  formulario.value = { nombre: '', cedula: '', telefono: '', email: '' }
  modalVisible.value = true
}

const abrirModalEditar = (cliente) => {
  esEdicion.value = true
  idEdicion.value = cliente.id
  formulario.value = { 
    nombre: cliente.nombre, 
    cedula: cliente.cedula, 
    telefono: cliente.telefono, 
    email: cliente.email 
  }
  modalVisible.value = true
}

const guardarCliente = async () => {
  if (!formulario.value.nombre) {
    return ElMessage.warning('El nombre es obligatorio')
  }
  
  guardando.value = true
  try {
    if (esEdicion.value) {
      await axios.put(`${API_URL}/${idEdicion.value}`, formulario.value)
      ElMessage.success('Cliente actualizado')
    } else {
      await axios.post(API_URL, formulario.value)
      ElMessage.success('Cliente creado')
    }
    modalVisible.value = false
    obtenerClientes()
  } catch (error) {
    ElMessage.error('Error al guardar el cliente')
  } finally {
    guardando.value = false
  }
}

const eliminarCliente = (id) => {
  ElMessageBox.confirm('¿Está seguro de eliminar este cliente?', 'Advertencia', {
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
    type: 'warning'
  }).then(async () => {
    try {
      await axios.delete(`${API_URL}/${id}`)
      ElMessage.success('Cliente eliminado')
      obtenerClientes()
    } catch (error) {
      ElMessage.error('Error al eliminar')
    }
  }).catch(() => {})
}

onMounted(() => {
  obtenerClientes()
})
</script>