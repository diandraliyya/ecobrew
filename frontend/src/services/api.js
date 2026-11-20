import axios from 'axios'

// Axios client untuk komunikasi React ke Laravel
const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',

  // Mengirim cookie session ke Laravel
  withCredentials: true,

  // Mengirim token CSRF pada request
  withXSRFToken: true,

  // Response yang diharapkan dari Laravel
  headers: {
    Accept: 'application/json',
  },
})

export default api
