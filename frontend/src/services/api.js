import axios from 'axios'

// Development uses the local Laravel server.
// Production routes through Vercel so Sanctum cookies stay first-party
// on the EcoBrew frontend domain.
const apiBaseURL = import.meta.env.DEV
  ? 'http://localhost:8000'
  : '/backend'

const api = axios.create({
  baseURL: apiBaseURL,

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
