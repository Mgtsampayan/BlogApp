import axios from 'axios'
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export function useApi() {
    const loading = ref(false)
    const error = ref(null)

    const api = axios.create({
        baseURL,
        timeout: 10000,
        headers: {
            'Content-Type': 'application/json'
        }
    })

    // Request interceptor
    api.interceptors.request.use(
        (config) => {
            loading.value = true
            error.value = null

            const authStore = useAuthStore()
            if (authStore.token) {
                config.headers.Authorization = `Bearer ${authStore.token}`
            }

            return config
        },
        (error) => {
            loading.value = false
            return Promise.reject(error)
        }
    )

    // Response interceptor
    api.interceptors.response.use(
        (response) => {
            loading.value = false
            return response
        },
        (error) => {
            loading.value = false

            if (error.response?.status === 401) {
                const authStore = useAuthStore()
                authStore.logout()
            }

            return Promise.reject(error)
        }
    )

    return {
        api,
        loading,
        error
    }
}