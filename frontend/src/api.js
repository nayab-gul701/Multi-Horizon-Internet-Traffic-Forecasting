import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.PROD ? '' : 'http://127.0.0.1:8001',
})

// GitHub Pages has no backend: read the saved JSON files instead
if (import.meta.env.VITE_STATIC) {
  api.interceptors.request.use((config) => {
    const query = new URLSearchParams(Object.entries(config.params || {}).sort()).toString()
    const key = config.url.replace(/^\//, '') + (query ? '?' + query : '')
    config.url = `${import.meta.env.BASE_URL}api-data/${key.replace(/[^A-Za-z0-9_-]/g, '_')}.json`
    config.params = undefined
    return config
  })
}

export default api
