import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import PhotoNoteDemo from './demo/PhotoNoteDemo.vue'
import './styles/index.scss'

const app = createApp(PhotoNoteDemo)
app.use(ElementPlus)
app.mount('#app') 