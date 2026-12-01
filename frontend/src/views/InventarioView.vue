<template>
  <div style="padding: 20px;">
    <el-card>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>Control de Inventario</h2>
        <div>
          <el-button type="primary" @click="abrirModalNuevo">Nuevo Insumo</el-button>
        </div>
      </div>

      <!-- Filtro por Categoría DINÁMICO -->
      <div style="margin-bottom: 20px;">
        <el-select v-model="filtroCategoria" placeholder="Filtrar por Categoría" clearable style="width: 250px;">
          <!-- Aquí se generan las categorías dinámicamente -->
          <el-option v-for="cat in categoriasDisponibles" :key="cat" :label="cat" :value="cat"></el-option>
        </el-select>
      </div>

      <el-table :data="insumosFiltrados" style="width: 100%" v-loading="cargando">
        <el-table-column prop="id" label="ID" width="60"></el-table-column>
        <el-table-column prop="nombre" label="Insumo"></el-table-column>
        <el-table-column prop="categoria" label="Categoría"></el-table-column>
        <el-table-column prop="descripcion" label="Descripción"></el-table-column>
        <el-table-column label="Stock" width="150">
          <template #default="scope">
            <el-tag :type="scope.row.cantidad <= scope.row.stock_minimo ? 'danger' : 'success'">
              {{ scope.row.cantidad }} unds. (Mín: {{ scope.row.stock_minimo }})
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Precio" width="100">
          <template #default="scope">
            $ {{ scope.row.precio }}
          </template>
        </el-table-column>
        <el-table-column label="Acciones" width="200" align="center">
          <template #default="scope">
            <el-button size="small" type="warning" @click="abrirModalEditar(scope.row)" style="margin-right: 8px;">Editar</el-button>
            <el-button size="small" type="danger" @click="eliminarInsumo(scope.row.id)">Eliminar</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Modal -->
    <el-dialog v-model="modalVisible" :title="esEdicion ? 'Editar Insumo' : 'Nuevo Insumo'" width="500px">
      <el-form :model="formulario" label-position="top">
        <el-form-item label="Nombre del Insumo">
          <el-input v-model="formulario.nombre" placeholder="Ej: Aceite 20W-50"></el-input>
        </el-form-item>
        
        <el-form-item label="Categoría">
          <!-- Al usar allow-create, el usuario puede escribir una nueva categoría y dar Enter -->
          <el-select 
            v-model="formulario.categoria" 
            placeholder="Seleccione o escriba una nueva" 
            filterable 
            allow-create 
            default-first-option
            style="width: 100%">
            <!-- El desplegable se llena con las categorías existentes -->
            <el-option v-for="cat in categoriasDisponibles" :key="cat" :label="cat" :value="cat"></el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="Descripción">
          <el-input v-model="formulario.descripcion" placeholder="Ej: Aceite para motor de 4 tiempos"></el-input>
        </el-form-item>
        <el-form-item label="Cantidad en Stock">
          <el-input v-model="formulario.cantidad" type="number" placeholder="Ej: 10"></el-input>
        </el-form-item>
        <el-form-item label="Stock Mínimo (Alerta)">
          <el-input v-model="formulario.stock_minimo" type="number" placeholder="Ej: 3"></el-input>
        </el-form-item>
        
        <el-form-item label="Precio Unitario">
          <el-input v-model="formulario.precio" type="number" step="0.01" placeholder="Ej: 15.50">
            <template #prepend>$</template>
          </el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">Cancelar</el-button>
        <el-button type="primary" @click="guardarInsumo" :loading="guardando">Guardar</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const insumos = ref([])
const cargando = ref(false)
const modalVisible = ref(false)
const esEdicion = ref(false)
const guardando = ref(false)
const idEdicion = ref(null)
const filtroCategoria = ref('')

const formulario = ref({
  nombre: '',
  descripcion: '',
  cantidad: 0,
  stock_minimo: 5,
  precio: 0,
  categoria: 'General'
})

// MAGIA: Extrae las categorías únicas de los insumos que ya tienes en la BD
const categoriasDisponibles = computed(() => {
  // Usamos un Set para evitar duplicados (si hay 3 aceites, solo muestra "Aceites" una vez)
  const categorias = new Set(insumos.value.map(i => i.categoria))
  // Siempre agregamos "General" por si acaso
  categorias.add('General')
  return Array.from(categorias).sort()
})

const insumosFiltrados = computed(() => {
  if (!filtroCategoria.value) return insumos.value
  return insumos.value.filter(i => i.categoria === filtroCategoria.value)
})

const cargarInsumos = async () => {
  cargando.value = true
  try {
    const res = await axios.get('http://localhost:3000/api/insumos')
    insumos.value = res.data
  } catch (error) {
    ElMessage.error('Error al cargar el inventario')
  } finally {
    cargando.value = false
  }
}

const abrirModalNuevo = () => {
  esEdicion.value = false
  formulario.value = { nombre: '', descripcion: '', cantidad: 0, stock_minimo: 5, precio: 0, categoria: 'General' }
  modalVisible.value = true
}

const abrirModalEditar = (insumo) => {
  esEdicion.value = true
  idEdicion.value = insumo.id
  formulario.value = { 
    nombre: insumo.nombre, 
    descripcion: insumo.descripcion, 
    cantidad: insumo.cantidad,
    stock_minimo: insumo.stock_minimo,
    precio: insumo.precio,
    categoria: insumo.categoria || 'General'
  }
  modalVisible.value = true
}

const guardarInsumo = async () => {
  if (!formulario.value.nombre) {
    return ElMessage.warning('El nombre es obligatorio')
  }
  
  guardando.value = true
  try {
    if (esEdicion.value) {
      await axios.put(`http://localhost:3000/api/insumos/${idEdicion.value}`, formulario.value)
      ElMessage.success('Insumo actualizado')
    } else {
      await axios.post('http://localhost:3000/api/insumos', formulario.value)
      ElMessage.success('Insumo registrado')
    }
    modalVisible.value = false
    cargarInsumos() // Al recargar, la nueva categoría aparecerá en el selector
  } catch (error) {
    ElMessage.error('Error al guardar el insumo')
  } finally {
    guardando.value = false
  }
}

const eliminarInsumo = (id) => {
  ElMessageBox.confirm('¿Eliminar este insumo del inventario?', 'Advertencia', { type: 'warning' }).then(async () => {
    await axios.delete(`http://localhost:3000/api/insumos/${id}`)
    ElMessage.success('Insumo eliminado')
    cargarInsumos()
  }).catch(() => {})
}

onMounted(() => {
  cargarInsumos()
})
</script>