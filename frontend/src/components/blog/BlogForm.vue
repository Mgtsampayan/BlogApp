<template>
    <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- Title -->
        <div>
            <label for="title" class="block text-sm font-medium text-gray-700 mb-2">
                Title *
            </label>
            <input id="title" v-model="formData.title" type="text" required
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                :class="{ 'border-red-500': errors.title }" placeholder="Enter blog title..." />
            <p v-if="errors.title" class="mt-1 text-sm text-red-600">
                {{ errors.title }}
            </p>
        </div>

        <!-- Excerpt -->
        <div>
            <label for="excerpt" class="block text-sm font-medium text-gray-700 mb-2">
                Excerpt
            </label>
            <textarea id="excerpt" v-model="formData.excerpt" rows="3"
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                :class="{ 'border-red-500': errors.excerpt }" placeholder="Brief description of your blog post..." />
            <p v-if="errors.excerpt" class="mt-1 text-sm text-red-600">
                {{ errors.excerpt }}
            </p>
            <p class="mt-1 text-sm text-gray-500">
                {{ formData.excerpt?.length || 0 }}/300 characters
            </p>
        </div>

        <!-- Cover Image -->
        <div>
            <label for="coverImage" class="block text-sm font-medium text-gray-700 mb-2">
                Cover Image URL
            </label>
            <input id="coverImage" v-model="formData.coverImage" type="url"
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                placeholder="https://example.com/image.jpg" />

            <!-- Image Preview -->
            <div v-if="formData.coverImage" class="mt-3">
                <img :src="formData.coverImage" alt="Cover preview" class="w-full h-48 object-cover rounded-lg"
                    @error="handleImageError" />
            </div>
        </div>

        <!-- Tags -->
        <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
                Tags
            </label>
            <div class="space-y-3">
                <!-- Tag Input -->
                <div class="flex gap-2">
                    <input v-model="newTag.name" type="text" placeholder="Tag name"
                        class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        @keydown.enter.prevent="addTag" />
                    <input v-model="newTag.color" type="color"
                        class="w-12 h-10 border border-gray-300 rounded-lg cursor-pointer" title="Tag color" />
                    <button type="button" @click="addTag" :disabled="!newTag.name.trim()"
                        class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                        Add
                    </button>
                </div>

                <!-- Selected Tags -->
                <div v-if="formData.tags.length" class="flex flex-wrap gap-2">
                    <span v-for="(tag, index) in formData.tags" :key="index"
                        class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white"
                        :style="{ backgroundColor: tag.color }">
                        {{ tag.name }}
                        <button type="button" @click="removeTag(index)"
                            class="ml-2 hover:bg-black/10 rounded-full p-0.5 transition-colors">
                            <XMarkIcon class="w-3 h-3" />
                        </button>
                    </span>
                </div>
            </div>
        </div>

        <!-- Content -->
        <div>
            <label for="content" class="block text-sm font-medium text-gray-700 mb-2">
                Content *
            </label>
            <textarea id="content" v-model="formData.content" rows="12" required
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-y"
                :class="{ 'border-red-500': errors.content }" placeholder="Write your blog content here..." />
            <p v-if="errors.content" class="mt-1 text-sm text-red-600">
                {{ errors.content }}
            </p>
            <p class="mt-1 text-sm text-gray-500">
                {{ formData.content?.length || 0 }} characters (minimum 50)
            </p>
        </div>

        <!-- Published Status -->
        <div class="flex items-center">
            <input id="published" v-model="formData.published" type="checkbox"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2" />
            <label for="published" class="ml-2 text-sm font-medium text-gray-700">
                Publish immediately
            </label>
        </div>

        <!-- Actions -->
        <div class="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <button type="button" @click="$emit('cancel')"
                class="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Cancel
            </button>
            <button type="submit" :disabled="loading || !isFormValid"
                class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center">
                <svg v-if="loading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                    <path class="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {{ loading ? 'Saving...' : (isEdit ? 'Update Blog' : 'Create Blog') }}
            </button>
        </div>
    </form>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { XMarkIcon } from '@heroicons/vue/24/outline'

const props = defineProps({
    initialData: {
        type: Object,
        default: () => ({})
    },
    loading: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['submit', 'cancel'])

const isEdit = computed(() => !!props.initialData?.id)

const formData = reactive({
    title: '',
    excerpt: '',
    coverImage: '',
    content: '',
    published: false,
    tags: [],
    ...props.initialData
})

const newTag = reactive({
    name: '',
    color: '#3B82F6'
})

const errors = ref({})

const isFormValid = computed(() => {
    return formData.title?.trim() &&
        formData.content?.trim() &&
        formData.content.length >= 50
})

const addTag = () => {
    const tagName = newTag.name.trim()
    if (!tagName) return

    const slug = tagName.toLowerCase().replace(/[^a-z0-9]+/g, '-')

    // Check if tag already exists
    if (formData.tags.some(tag => tag.slug === slug)) {
        return
    }

    formData.tags.push({
        name: tagName,
        slug,
        color: newTag.color
    })

    newTag.name = ''
    newTag.color = '#3B82F6'
}

const removeTag = (index) => {
    formData.tags.splice(index, 1)
}

const handleImageError = () => {
    formData.coverImage = ''
}

const validateForm = () => {
    errors.value = {}

    if (!formData.title?.trim()) {
        errors.value.title = 'Title is required'
    } else if (formData.title.length < 5) {
        errors.value.title = 'Title must be at least 5 characters'
    } else if (formData.title.length > 200) {
        errors.value.title = 'Title must not exceed 200 characters'
    }

    if (formData.excerpt && formData.excerpt.length > 300) {
        errors.value.excerpt = 'Excerpt must not exceed 300 characters'
    }

    if (!formData.content?.trim()) {
        errors.value.content = 'Content is required'
    } else if (formData.content.length < 50) {
        errors.value.content = 'Content must be at least 50 characters'
    }

    return Object.keys(errors.value).length === 0
}

const handleSubmit = () => {
    if (!validateForm()) return

    emit('submit', { ...formData })
}

// Watch for validation on input
watch(() => formData.title, validateForm)
watch(() => formData.content, validateForm)
watch(() => formData.excerpt, validateForm)
</script>