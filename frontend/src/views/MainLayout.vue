<template>
  <el-container style="height: 100vh;">
    <!-- Menú Lateral (Responsive) -->
    <el-aside :width="isCollapse ? '0px' : '220px'" style="background-color: #304156; color: white; transition: width 0.3s; overflow: hidden;">
      <div v-if="!isCollapse" style="padding: 15px; text-align: center; border-bottom: 1px solid #1f2d3d;">
        <img :src="logoMotos" alt="Motos Master" style="width: 100%; max-height: 80px; object-fit: contain;">
      </div>
      <el-menu 
        v-if="!isCollapse"
        active-text-color="#ffd04b" 
        background-color="#304156" 
        text-color="#bfcbd9" 
        :default-active="$route.path"
        router 
        style="border-right: none;"
      > 
        <el-menu-item index="/clientes"><span>Clientes</span></el-menu-item>
        <el-menu-item index="/motos"><span>Motos</span></el-menu-item>
        <el-menu-item index="/citas"><span>Citas</span></el-menu-item>
        <el-menu-item index="/servicios"><span>Historial Servicios</span></el-menu-item>
        
        <el-menu-item index="/catalogo" style="margin-top: 40px; border-top: 1px solid #1f2d3d;">
          <span>Catálogo Servicios</span>
        </el-menu-item>
        
        <el-menu-item index="/inventario" style="margin-top: 40px; border-top: 1px solid #1f2d3d;">
          <span>Inventario</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <!-- Barra Superior -->
      <el-header style="background-color: white; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #ccc; padding: 0 20px;">
        
        <!-- Botón de Hamburguesa -->
        <div style="display: flex; align-items: center; cursor: pointer; margin-right: 15px;" @click="isCollapse = !isCollapse">
          <el-icon size="24"><Menu /></el-icon>
        </div>

        <!-- Zona de Alertas (Alineación condicional y tamaño uniforme) -->
        <div 
          class="alert-container"
          style="flex: 1; display: flex; flex-direction: row; gap: 10px; align-items: center; margin-right: 20px; overflow: hidden;"
          :style="{ justifyContent: (alertaStock && citasHoy > 0) ? 'flex-start' : 'center' }"
        >
          <!-- Alerta de Stock Mínimo -->
          <el-alert
            v-if="alertaStock"
            title="Hay insumos por debajo del stock mínimo. Clic aquí para revisar."
            type="error"
            show-icon
            :closable="false"
            style="cursor: pointer; flex: 1; min-width: 350px; max-width: 500px;"
            @click="$router.push('/inventario')"
          />
          
          <!-- Alerta de Citas de Hoy -->
          <el-alert
            v-if="citasHoy > 0"
            :title="`Tienes ${citasHoy} citas pendientes para hoy. Clic aquí para verlas.`"
            type="info"
            show-icon
            :closable="false"
            style="cursor: pointer; flex: 1; min-width: 350px; max-width: 500px;"
            @click="$router.push('/citas')"
          />
        </div>
        
        <!-- Usuario y Opciones -->
        <div style="display: flex; align-items: center; margin-left: 20px;">
          <el-dropdown trigger="click">
            <span style="cursor: pointer; font-weight: bold; display: flex; align-items: center;">
              Administrador <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="modalPasswordVisible = true">Cambiar Contraseña</el-dropdown-item>
                <el-dropdown-item divided @click="cerrarSesion">Cerrar Sesión</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- Contenido de las páginas -->
      <el-main style="background-color: #f0f2f5;">
        <router-view />
      </el-main>
    </el-container>

    <!-- Modal para Cambiar Contraseña -->
    <el-dialog v-model="modalPasswordVisible" title="Cambiar Contraseña" width="400px">
      <el-form :model="formPassword" label-position="top">
        <el-form-item label="Contraseña Actual">
          <el-input v-model="formPassword.passwordActual" type="password" placeholder="Ingrese su contraseña actual"></el-input>
        </el-form-item>
        <el-form-item label="Nueva Contraseña">
          <el-input v-model="formPassword.passwordNueva" type="password" placeholder="Ingrese la nueva contraseña"></el-input>
          <div style="font-size: 11px; color: #999; margin-top: 5px; line-height: 1.2;">
            * Mínimo 8 caracteres, al menos una mayúscula, un número y un símbolo (ej: !@#$%).
          </div>
        </el-form-item>
        <el-form-item label="Confirmar Nueva Contraseña">
          <el-input v-model="formPassword.confirmarPassword" type="password" placeholder="Repita la nueva contraseña"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalPasswordVisible = false">Cancelar</el-button>
        <el-button type="primary" @click="cambiarPassword" :loading="cambiandoPassword">Guardar</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowDown, Menu } from '@element-plus/icons-vue'
import axios from 'axios'

import logoMotos from '../assets/logo.jpeg'

const router = useRouter()
const route = useRoute()
const alertaStock = ref(false)
const citasHoy = ref(0)

const isCollapse = ref(false)

const modalPasswordVisible = ref(false)
const cambiandoPassword = ref(false)
const formPassword = ref({
  passwordActual: '',
  passwordNueva: '',
  confirmarPassword: ''
})

const verificarStock = async () => {
  try {
    const res = await axios.get('http://localhost:3000/api/insumos')
    alertaStock.value = res.data.some(insumo => insumo.cantidad <= insumo.stock_minimo)
  } catch (error) {
    console.error(error)
  }
}

const verificarCitasHoy = async () => {
  try {
    const res = await axios.get('http://localhost:3000/api/citas')
    const citas = res.data
    
    const hoy = new Date()
    
    const citasPendientesHoy = citas.filter(cita => {
      if (!cita.fecha) return false
      
      const fechaCita = new Date(cita.fecha)
      
      return fechaCita.getDate() === hoy.getDate() &&
             fechaCita.getMonth() === hoy.getMonth() &&
             fechaCita.getFullYear() === hoy.getFullYear() &&
             cita.estado === 'pendiente'
    })
    
    citasHoy.value = citasPendientesHoy.length
  } catch (error) {
    console.error(error)
  }
}

watch(() => route.path, () => {
  verificarStock()
  verificarCitasHoy()
  if (window.innerWidth < 768) {
    isCollapse.value = true
  }
})

onMounted(() => {
  verificarStock()
  verificarCitasHoy()
  if (window.innerWidth < 768) {
    isCollapse.value = true
  }
})

const cerrarSesion = () => {
  localStorage.removeItem('usuario')
  ElMessage.info('Sesión cerrada')
  router.push('/')
}

const cambiarPassword = async () => {
  if (!formPassword.value.passwordActual || !formPassword.value.passwordNueva) {
    return ElMessage.warning('Complete todos los campos');
  }
  if (formPassword.value.passwordNueva !== formPassword.value.confirmarPassword) {
    return ElMessage.warning('Las contraseñas nuevas no coinciden');
  }

  const password = formPassword.value.passwordNueva;
  const tieneMayuscula = /[A-Z]/.test(password);
  const tieneMinuscula = /[a-z]/.test(password);
  const tieneNumero = /[0-9]/.test(password);
  const tieneSimbolo = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  const tieneLongitud = password.length >= 8;

  if (!tieneLongitud) {
    return ElMessage.warning('La contraseña debe tener al menos 8 caracteres');
  }
  if (!tieneMayuscula) {
    return ElMessage.warning('La contraseña debe contener al menos una letra mayúscula');
  }
  if (!tieneNumero) {
    return ElMessage.warning('La contraseña debe contener al menos un número');
  }
  if (!tieneSimbolo) {
    return ElMessage.warning('La contraseña debe contener al menos un símbolo (ej: !@#$%^&*)');
  }

  cambiandoPassword.value = true;
  try {
    const usuario = JSON.parse(localStorage.getItem('usuario'));
    await axios.put('http://localhost:3000/api/cambiar-password', {
      id: usuario.id,
      passwordActual: formPassword.value.passwordActual,
      passwordNueva: formPassword.value.passwordNueva
    });
    ElMessage.success('Contraseña actualizada correctamente');
    modalPasswordVisible.value = false;
    formPassword.value = { passwordActual: '', passwordNueva: '', confirmarPassword: '' };
  } catch (error) {
    ElMessage.error(error.response?.data?.error || 'Error al cambiar la contraseña');
  } finally {
    cambiandoPassword.value = false;
  }
}
</script>

<style>
.el-alert__title {
  white-space: normal !important;
  word-break: break-word !important;
  line-height: 1.4 !important;
}

@media (max-width: 768px) {
  .alert-container {
    flex-direction: column !important;
    justify-content: center !important;
    align-items: stretch !important;
  }
  .alert-container .el-alert {
    max-width: 100% !important;
    min-width: 100% !important;
  }
}
</style>