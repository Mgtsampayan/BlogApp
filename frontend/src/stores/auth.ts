import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useApi } from '../composables/useApi.ts'

interface User {
    id: string
    username: string
    email: string
    role: 'USER' | 'ADMIN' | string
    [key: string]: any
}

interface Credentials {
    email: string
    password: string
}

interface RegisterData {
    name: string
    email: string
    password: string
    [key: string]: any
}

interface AuthResponse {
    user: User
    token: string
}

export const useAuthStore = defineStore('auth', () => {
    const { api } = useApi()

    const user = ref<User | null>(null)
    const token = ref<string | null>(localStorage.getItem('token'))
    const loading = ref<boolean>(false)
    const error = ref<string | null>(null)

    const isAuthenticated = computed(() => !!token.value && !!user.value)
    const isAdmin = computed(() => user.value?.role === 'ADMIN')

    const login = async (credentials: Credentials) => {
        try {
            loading.value = true
            error.value = null

            const response = await api.post('/auth/login', credentials)
            const { user: userData, token: userToken } = response.data

            user.value = userData
            token.value = userToken
            localStorage.setItem('token', userToken)

            return userData
        } catch (err: any) {
            error.value = err.response?.data?.error || 'Login failed'
            throw err
        } finally {
            loading.value = false
        }
    }

    const register = async (userData: RegisterData): Promise<User> => {
        try {
            loading.value = true
            error.value = null

            const response = await api.post<AuthResponse>('/auth/register', userData)
            const { user: newUser, token: userToken } = response.data

            user.value = newUser
            token.value = userToken
            localStorage.setItem('token', userToken)

            return newUser
        } catch (err: any) {
            error.value = err.response?.data?.error || 'Registration failed'
            throw err
        } finally {
            loading.value = false
        }
    }

    const logout = () => {
        user.value = null
        token.value = null
        localStorage.removeItem('token')
        error.value = null
    }

    const fetchProfile = async () => {
        try {
            if (!token.value) return null

            loading.value = true
            const response = await api.get('/auth/profile')
            user.value = response.data

            return response.data
        } catch (err) {
            console.error('Failed to fetch profile:', err)
            logout()
            return null
        } finally {
            loading.value = false
        }
    }

    const clearError = () => {
        error.value = null
    }

    if (token.value) {
        fetchProfile()
    }

    return {
        user,
        token,
        loading,
        error,
        isAuthenticated,
        isAdmin,
        login,
        register,
        logout,
        fetchProfile,
        clearError
    }
})