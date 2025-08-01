import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    // Clean existing data
    await prisma.comment.deleteMany({});
    await prisma.blog.deleteMany({});
    await prisma.user.deleteMany({});

    // Create users
    const hashedPassword = await bcrypt.hash('password123', 12);

    const admin = await prisma.user.create({
        data: {
            email: 'admin@blog.com',
            username: 'admin',
            password: hashedPassword,
            firstName: 'Admin',
            lastName: 'User',
            role: 'ADMIN',
            bio: 'Blog administrator and content creator'
        }
    });

    const user = await prisma.user.create({
        data: {
            email: 'john@blog.com',
            username: 'johndoe',
            password: hashedPassword,
            firstName: 'John',
            lastName: 'Doe',
            bio: 'Passionate writer and tech enthusiast'
        }
    });

    // Create sample blogs
    const blogs = await Promise.all([
        prisma.blog.create({
            data: {
                title: 'Getting Started with Vue 3.5',
                slug: 'getting-started-vue-35',
                content: `# Getting Started with Vue 3.5, Vue 3.5 brings exciting new features and improvements that make building modern web applications even more enjoyable.`,
                excerpt: 'Learn about the new features and improvements in Vue 3.5',
                status: 'PUBLISHED',
                tags: ['Vue.js', 'JavaScript', 'Frontend'],
                readTime: 5,
                publishedAt: new Date(),
                authorId: admin.id
            }
        }),
        prisma.blog.create({
            data: {
                title: 'Advanced Prisma Patterns',
                slug: 'advanced-prisma-patterns',
                content: `# Advanced Prisma Patterns Explore advanced patterns and techniques for working with Prisma ORM in production applications.`,
                excerpt: 'Advanced patterns for Prisma ORM in production',
                status: 'PUBLISHED',
                tags: ['Prisma', 'Database', 'Node.js'],
                readTime: 8,
                publishedAt: new Date(),
                authorId: user.id
            }
        }),
        prisma.blog.create({
            data: {
                title: 'Draft Post - Work in Progress',
                slug: 'draft-post-wip',
                content: 'This is a draft post that is still being worked on...',
                excerpt: 'A draft post for testing purposes',
                status: 'DRAFT',
                tags: ['Draft'],
                readTime: 3,
                authorId: admin.id
            }
        })
    ]);

    // Create sample comments
    await Promise.all([
        prisma.comment.create({
            data: {
                content: 'Great article! Very informative.',
                authorId: user.id,
                blogId: blogs[0].id
            }
        }),
        prisma.comment.create({
            data: {
                content: 'Thanks for sharing these advanced patterns.',
                authorId: admin.id,
                blogId: blogs[1].id
            }
        })
    ]);

    console.log('✅ Database seeded successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });