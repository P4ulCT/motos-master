import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

// Importar Element Plus y sus estilos
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'

// --- IMPORTAR IDIOMA ESPAÑOL ---
import es from 'element-plus/es/locale/lang/es'

const app = createApp(App)

app.use(router)
// --- CONFIGURAR ELEMENT PLUS EN ESPAÑOL ---
app.use(ElementPlus, { locale: es }) 

app.mount('#app')