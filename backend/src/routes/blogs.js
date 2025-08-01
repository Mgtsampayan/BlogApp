import express from 'express'
import { body } from 'express-validator'
import { getAllBlogs, getBlogBySlugs, createBlog, updateBlog, deleteBlog, getBlogStats } from '../controllers/blogController.js'
import { authenticate } from '../middleware/auth.js'

const router = express.Router()

// Validation rules
const createBlogValidation = [
    body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Title must be between 1 and 200 characters'),
    body('content').trim().isLength({ min: 50 }).withMessage('Content is required'),
    body('excerpt').trim().isLength({ max: 500 }).withMessage('Excerpt must not exceed 500 characters'),
    body('status').optional().isIn(['DRAFT', 'PUBLISHED', 'ARCHIVED']).withMessage('Invalid status'),
    body('tags').optional().isArray().withMessage('Tags must be an array'),
    body('tags.*').optional().isLength({ min: 1, max: 50 }).withMessage('Each tag must be between 1 and 50 characters'),
]

const updateBlogValidation = [
    body('title').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Title must be between 1 and 200 characters'),
    body('content').optional().trim().isLength({ min: 50 }).withMessage('Content is required'),
    body('excerpt').optional().trim().isLength({ max: 500 }).withMessage('Excerpt must not exceed 500 characters'),
    body('status').optional().isIn(['DRAFT', 'PUBLISHED', 'ARCHIVED']).withMessage('Invalid status'),
    body('tags').optional().isArray().withMessage('Tags must be an array'),
    body('tags.*').optional().isLength({ min: 1, max: 50 }).withMessage('Each tag must be between 1 and 50 characters'),
]

// Public routes
router.get('/', getAllBlogs)
router.get('/:slug', getBlogBySlug)

// Protected routes
router.post('/', authenticate, createBlogValidation, createBlog)
router.put('/:id', authenticate, updateBlogValidation, updateBlog)
router.delete('/:id', authenticateToken, deleteBlog)
router.get('/:id/stats', authenticate, getBlogStats)

export default router