import { ref, computed, watch } from 'vue'
import { useApi } from './useApi'

interface Blog {
    id: string
    title: string
    content: string
    tags: { slug: string }[]
    published: boolean
    createdAt: string
    [key: string]: any
}

interface BlogResponse {
    blogs: Blog[]
    pagination: Pagination
}

interface Pagination {
    page: number
    limit: number
    total: number
    pages: number
}

interface Filters {
    search: string
    tag: string
    published: boolean
    sortBy: string
    sortOrder: 'asc' | 'desc'
}

export function useBlog() {
    const { api } = useApi()

    const blogs = ref<Blog[]>([])
    const currentBlog = ref<Blog | null>(null)
    const loading = ref<boolean>(false)
    const error = ref<string | null>(null)
    const pagination = ref({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0
    })

    const filters = ref({
        search: '',
        tag: '',
        published: true,
        sortBy: 'createdAt',
        sortOrder: 'desc'
    })

    const isLoading = computed(() => loading.value)
    const hasError = computed(() => !!error.value)
    const isEmpty = computed(() => blogs.value.length === 0)

    const fetchBlogs = async (params = {}) => {
        try {
            loading.value = true
            error.value = null

            const queryParams = {
                page: pagination.value.page,
                limit: pagination.value.limit,
                ...filters.value,
                ...params
            }

            const response = await api.get<BlogResponse>('/blogs', { params: queryParams })

            blogs.value = response.data.blogs
            pagination.value = response.data.pagination
        } catch (err: any) {
            error.value = err.response?.data?.error || 'Failed to fetch blogs'
            console.error('Fetch blogs error:', err)
        } finally {
            loading.value = false
        }
    }

    const fetchBlogById = async (id: string): Promise<Blog> => {
        try {
            loading.value = true
            error.value = null

            const response = await api.get<Blog>(`/blogs/${id}`)
            currentBlog.value = response.data

            return response.data
        } catch (err: any) {
            error.value = err.response?.data?.error || 'Failed to fetch blog'
            console.error('Fetch blog error:', err)
            throw err
        } finally {
            loading.value = false
        }
    }

    const createBlog = async (blogData: Partial<Blog>): Promise<Blog> => {
        try {
            loading.value = true
            error.value = null

            const response = await api.post<Blog>('/blogs', blogData)

            // Add to blogs array if it matches current filters
            if (shouldIncludeBlog(response.data)) {
                blogs.value.unshift(response.data)
            }

            return response.data
        } catch (err: any) {
            error.value = err.response?.data?.error || 'Failed to create blog'
            throw err
        } finally {
            loading.value = false
        }
    }

    const updateBlog = async (id: string, blogData: Partial<Blog>): Promise<Blog> => {
        try {
            loading.value = true
            error.value = null

            const response = await api.put<Blog>(`/blogs/${id}`, blogData)

            // Update in blogs array
            const index = blogs.value.findIndex(blog => blog.id === id)
            if (index !== -1) {
                blogs.value[index] = response.data
            }

            // Update current blog if it's the same
            if (currentBlog.value?.id === id) {
                currentBlog.value = response.data
            }

            return response.data
        } catch (err: any) {
            error.value = err.response?.data?.error || 'Failed to update blog'
            throw err
        } finally {
            loading.value = false
        }
    }

    const deleteBlog = async (id: string): Promise<void> => {
        try {
            loading.value = true
            error.value = null

            await api.delete(`/blogs/${id}`)

            // Remove from blogs array
            blogs.value = blogs.value.filter(blog => blog.id !== id)

            // Clear current blog if it's the same
            if (currentBlog.value?.id === id) {
                currentBlog.value = null
            }
        } catch (err: any) {
            error.value = err.response?.data?.error || 'Failed to delete blog'
            throw err
        } finally {
            loading.value = false
        }
    }

    const shouldIncludeBlog = (blog: Blog): boolean => {
        if (filters.value.published && !blog.published) return false
        if (filters.value.search && !blog.title.toLowerCase().includes(filters.value.search.toLowerCase())) return false
        if (filters.value.tag && !blog.tags.some(tag => tag.slug === filters.value.tag)) return false
        return true
    }

    const setFilters = (newFilters: Partial<Filters>) => {
        Object.assign(filters.value, newFilters)
        pagination.value.page = 1
    }

    const nextPage = () => {
        if (pagination.value.page < pagination.value.pages) {
            pagination.value.page++
            fetchBlogs()
        }
    }

    const prevPage = () => {
        if (pagination.value.page > 1) {
            pagination.value.page--
            fetchBlogs()
        }
    }

    const clearError = () => {
        error.value = null
    }

    // Watch for filter changes
    watch(filters, () => {
        fetchBlogs()
    }, { deep: true })

    return {
        // State
        blogs,
        currentBlog,
        loading,
        error,
        pagination,
        filters,

        // Computed
        isLoading,
        hasError,
        isEmpty,

        // Methods
        fetchBlogs,
        fetchBlogById,
        createBlog,
        updateBlog,
        deleteBlog,
        setFilters,
        nextPage,
        prevPage,
        clearError
    }
}