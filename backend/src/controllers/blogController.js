import { PrismaClient } from '@prisma/client'
import { validationResult } from 'express-validator'

const prisma = new PrismaClient()

// Generate slug from title
const generateSlug = (title) => { return title.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim('-'); };

// Calculate read time (approximate)
const calculateReadTime = (content) => {
    const wordPerMinute = 200;
    const wordCount = content.split(/\s+/).length;
    return Math.ceil(wordCount / wordPerMinute);
};

export const getAllBlogs = async (req, res) => {
    try {
        const { page = 1, limit = 10, status = 'PUBLISHED', search, tags, authorId, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit)

        const where = {
            status,
            ...(search && {
                OR: [{ title: { contains: search, mode: 'insensitive' } }, { content: { contains: search, mode: 'insensitive' } }, { excerpt: { contains: search, mode: 'insensitive' } }]
            }),
            ...(tags && { tags: { hasSome: tags.split(',') } }),
            ...(authorId && { authorId })
        };

        const [blogs, totalCount] = await Promise.all([
            prisma.blog.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: { [sortBy]: sortOrder },
                include: {
                    author: {
                        select: { id: true, username: true, firstName: true, lastName: true, avatar: true }
                    },
                    _count: {
                        select: { comments: true }
                    }
                }
            }),
            prisma.blog.count({ where })
        ])

        res.json({ blogs, pagination: { currentPage: parseInt(page), totalPages, totalCount, hasNextPage: parseInt(page) < totalPages, hasPrevPage: parseInt(page) > 1 } });
    } catch (error) {
        console.error('Error fetching blogs:', error)
        res.status(500).json({ error: 'Internal Server Error' })
    }
}

export const getBlogBySlug = async (req, res) => {
    try {
        const { slug } = req.params;

        const blog = await prisma.blog.findUnique({
            where: { slug },
            include: {
                author: { select: { id: true, username: true, firstName: true, lastName: true, avatar: true, bio: true } },
                comments: {
                    where: { isActive: true }, orderBy: { createdAt: 'desc' }, include: { author: { select: { id: true, username: true, firstName: true, lastName: true, avatar: true } } }
                }
            }
        });

        if (!blog) { return res.status(404).json({ error: 'Blog not found' }); }

        // Increment view count
        await prisma.blog.update({ where: { id: blog.id }, data: { viewCount: { increment: 1 } } });
        res.json(blog);
    } catch (error) {
        console.error('Error fetching blog:', error);
        res.status(500).json({ error: 'Failed to fetch blog' });
    }
};

export const createBlog = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { title, content, excerpt, coverImage, status = 'DRAFT', tags = [] } = req.body;
        const authorId = req.user.id;

        let slug = generateSlug(title);

        // Ensure slug uniqueness
        const existingBlog = await prisma.blog.findUnique({ where: { slug } });
        if (existingBlog) {
            slug = `${slug}-${Date.now()}`;
        }

        const readTime = calculateReadTime(content);

        const blog = await prisma.blog.create({
            data: { title, slug, content, excerpt, coverImage, status, tags, readTime, authorId, ...(status === 'PUBLISHED' && { publishedAt: new Date() }) },
            include: { author: { select: { id: true, username: true, firstName: true, lastName: true, avatar: true } } }
        });

        res.status(201).json(blog);
    } catch (error) {
        console.error('Error creating blog:', error);
        res.status(500).json({ error: 'Failed to create blog' });
    }
};

export const updateBlog = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { id } = req.params;
        const { title, content, excerpt, coverImage, status, tags } = req.body;
        const userId = req.user.id;

        // Check if blog exists and user has permission
        const existingBlog = await prisma.blog.findUnique({
            where: { id },
            include: { author: true }
        });

        if (!existingBlog) {
            return res.status(404).json({ error: 'Blog not found' });
        }

        if (existingBlog.authorId !== userId && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Not authorized to update this blog' });
        }

        const updateData = {
            ...(title && { title, slug: title !== existingBlog.title ? generateSlug(title) : existingBlog.slug }
            ),
            ...(content && { content, readTime: calculateReadTime(content) }
            ),
            ...(excerpt !== undefined && { excerpt }),
            ...(coverImage !== undefined && { coverImage }),
            ...(status && { status, ...(status === 'PUBLISHED' && !existingBlog.publishedAt && { publishedAt: new Date() }) }
            ),
            ...(tags && { tags })
        };

        // Ensure slug uniqueness if title changed
        if (updateData.slug && updateData.slug !== existingBlog.slug) {
            const slugExists = await prisma.blog.findUnique({ where: { slug: updateData.slug } });
            if (slugExists) {
                updateData.slug = `${updateData.slug}-${Date.now()}`;
            }
        }

        const blog = await prisma.blog.update({
            where: { id },
            data: updateData,
            include: { author: { select: { id: true, username: true, firstName: true, lastName: true, avatar: true } } }
        });

        res.json(blog);
    } catch (error) {
        console.error('Error updating blog:', error);
        res.status(500).json({ error: 'Failed to update blog' });
    }
};

export const deleteBlog = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const blog = await prisma.blog.findUnique({
            where: { id },
            include: { author: true }
        });

        if (!blog) {
            return res.status(404).json({ error: 'Blog not found' });
        }

        if (blog.authorId !== userId && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Not authorized to delete this blog' });
        }

        await prisma.blog.delete({ where: { id } });

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting blog:', error);
        res.status(500).json({ error: 'Failed to delete blog' });
    }
};

export const getBlogStats = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const blog = await prisma.blog.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        comments: { where: { isActive: true } }
                    }
                }
            }
        });

        if (!blog) {
            return res.status(404).json({ error: 'Blog not found' });
        }

        if (blog.authorId !== userId && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Not authorized to view blog stats' });
        }

        res.json({
            viewCount: blog.viewCount,
            commentCount: blog._count.comments,
            readTime: blog.readTime,
            publishedAt: blog.publishedAt,
            lastUpdated: blog.updatedAt
        });
    } catch (error) {
        console.error('Error fetching blog stats:', error);
        res.status(500).json({ error: 'Failed to fetch blog stats' });
    }
};