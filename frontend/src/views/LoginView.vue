<template>
  <div class="login-container">
    <el-card class="login-card">
      
      <!-- LOGO AQUÍ -->
      <div style="text-align: center; margin-bottom: 20px;">
        <img :src="logoMotos" alt="Motos Master Logo" style="width: 200px; max-height: 120px; object-fit: contain;">
      </div>

      <p style="text-align: center; color: gray; margin-bottom: 20px;">Iniciar Sesión</p>
      
      <el-form :model="form" label-position="top" @keyup.enter="hacerLogin">
        <el-form-item label="Usuario">
          <el-input v-model="form.usuario" placeholder="Ingrese su usuario"></el-input>
        </el-form-item>
        <el-form-item label="Contraseña">
          <el-input v-model="form.password" type="password" placeholder="Ingrese su contraseña"></el-input>
        </el-form-item>
        <el-button type="primary" style="width: 100%;" @click="hacerLogin">Ingresar</el-button>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'

// IMPORTAMOS EL LOGO (Verifica si tu archivo termina en .jpg o .jpeg)
import logoMotos from '../assets/logo.jpeg' 

const router = useRouter()
const form = ref({
  usuario: '',
  password: ''
})

const hacerLogin = async () => {
  try {
    const respuesta = await axios.post('http://localhost:3000/api/login', form.value)
    
    ElMessage.success('Bienvenido ' + respuesta.data.usuario.nombre)
    localStorage.setItem('usuario', JSON.stringify(respuesta.data.usuario))
    router.push('/clientes')

  } catch (error) {
    ElMessage.error(error.response?.data?.error || 'Error al conectar con el servidor')
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #f0f2f5; /* Un fondo gris claro */
}
.login-card {
  width: 400px;
  padding: 20px;
  border-radius: 12px;
}
</style>