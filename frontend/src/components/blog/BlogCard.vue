<template>
    <article
        class="group relative overflow-hidden rounded-2xl bg-white shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-gray-200"
        :class="{ 'opacity-70': !blog.published }">
        <!-- Cover Image -->
        <div v-if="blog.coverImage" class="aspect-video overflow-hidden bg-gray-100">
            <img :src="blog.coverImage" :alt="blog.title"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy" />
        </div>

        <!-- Content -->
        <div class="p-6">
            <!-- Tags -->
            <div v-if="blog.tags?.length" class="flex flex-wrap gap-2 mb-3">
                <span v-for="tag in blog.tags.slice(0, 3)" :key="tag.id"
                    class="px-2 py-1 text-xs font-medium rounded-full text-white"
                    :style="{ backgroundColor: tag.color }">
                    {{ tag.name }}
                </span>
                <span v-if="blog.tags.length > 3"
                    class="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-600">
                    +{{ blog.tags.length - 3 }}
                </span>
            </div>

            <!-- Title -->
            <h3 class="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                {{ blog.title }}
            </h3>

            <!-- Excerpt -->
            <p v-if="blog.excerpt" class="text-gray-600 text-sm mb-4 line-clamp-3">
                {{ blog.excerpt }}
            </p>

            <!-- Meta Info -->
            <div class="flex items-center justify-between text-sm text-gray-500">
                <div class="flex items-center space-x-2">
                    <div v-if="blog.author?.avatar" class="w-6 h-6 rounded-full overflow-hidden">
                        <img :src="blog.author.avatar" :alt="authorName" class="w-full h-full object-cover" />
                    </div>
                    <div v-else
                        class="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center text-xs font-medium text-white">
                        {{ authorInitials }}
                    </div>
                    <span class="font-medium">{{ authorName }}</span>
                </div>

                <div class="flex items-center space-x-4">
                    <span class="flex items-center">
                        <ChatBubbleLeftIcon class="w-4 h-4 mr-1" />
                        {{ blog._count?.comments || 0 }}
                    </span>
                    <time :datetime="blog.publishedAt || blog.createdAt">
                        {{ formatDate(blog.publishedAt || blog.createdAt) }}
                    </time>
                </div>
            </div>

            <!-- Status Badge -->
            <div v-if="showStatus && !blog.published"
                class="absolute top-4 right-4 px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
                Draft
            </div>
        </div>

        <!-- Actions for authors -->
        <div v-if="canEdit" class="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <div class="flex space-x-2">
                <button @click.stop="$emit('edit', blog)"
                    class="p-2 bg-white rounded-full shadow-md hover:bg-gray-50 transition-colors">
                    <PencilIcon class="w-4 h-4 text-gray-600" />
                </button>
                <button @click.stop="$emit('delete', blog)"
                    class="p-2 bg-white rounded-full shadow-md hover:bg-red-50 transition-colors">
                    <TrashIcon class="w-4 h-4 text-red-600" />
                </button>
            </div>
        </div>
    </article>
</template>

<script setup>
import { computed } from 'vue';
import { ChatBubbleLeftIcon, PencilIcon, TrashIcon } from '@heroicons/vue/24/outline';
import { useAuthStore } from '../../stores/auth';
import { format, parseISO } from 'date-fns';

const props = defineProps({
    blog: {
        type: Object,
        required: true
    },
    showStatus: {
        type: Boolean,
        default: false
    }
})

defineEmits(['edit', 'delete']);

const authStore = useAuthStore()

const canEdit = computed(() => {
    return authStore.isAuthenticated && (authStore.user?.id === props.blog.authorId || authStore.isAdmin)
})

const authorName = computed(() => {
    const { author } = props.blog
    if (!author) return 'Unknown Author'
    return author.firstName && author.lastName
        ? `${author.firstName} ${author.lastName}`
        : author.username
})

const authorInitials = computed(() => {
    const { author } = props.blog
    if (!author) return 'U'
    if (author.firstName && author.lastName) {
        return `${author.firstName[0]}${author.lastName[0]}`.toUpperCase()
    }
    return author.username[0].toUpperCase()
})

const formatDate = (date) => {
    if (!dateString) return ''
    try {
        return format(parseISO(dateString), 'MMM d, yyyy')
    } catch (error) {
        return ''
    }
}
</script>

<style scoped>
.line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.line-clamp-3 {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
</style>
