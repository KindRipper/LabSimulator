import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { loadContent } from './content'
import './style.css'

loadContent()
  .then(() => {
    createApp(App).use(createPinia()).mount('#app')
  })
  .catch((e) => {
    console.error('内容加载失败', e)
    document.body.innerHTML = '<div style="color:#fff;padding:40px">内容加载失败:' + String(e) + '</div>'
  })
