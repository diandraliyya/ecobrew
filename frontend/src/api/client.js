import api from '../services/api'

export const initCsrf = () => api.get('/sanctum/csrf-cookie')

export default api