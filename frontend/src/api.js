import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.PROD ? '' : 'http://127.0.0.1:8001',
})

export default api
