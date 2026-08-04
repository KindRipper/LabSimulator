import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { loadContent } from './content'
import './style.css'

function showFatalError(msg: string) {
  console.error('[fatal]', msg)
  const el = document.getElementById('fatal-error')
  if (el) {
    el.textContent = `运行错误:${msg}`
    el.style.display = 'block'
  }
}

window.addEventListener('error', (e) => {
  showFatalError(String(e.message ?? e.error))
})
window.addEventListener('unhandledrejection', (e) => {
  showFatalError('Promise: ' + String(e.reason))
})

loadContent()
  .then(() => {
    const app = createApp(App)
    app.config.errorHandler = (err, _instance, info) => {
      showFatalError(`${String(err)} [${info}]`)
    }
    app.use(createPinia()).mount('#app')
  })
  .catch((e) => {
    console.error('内容加载失败', e)
    showFatalError('内容加载失败:' + String(e))
  })
