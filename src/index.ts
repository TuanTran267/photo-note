import { App } from 'vue'
import PhotoNote from './components/PhotoNote.vue'
import './styles/index.scss'

export { PhotoNote }

export default {
  install: (app: App) => {
    app.component('PhotoNote', PhotoNote)
  }
} 