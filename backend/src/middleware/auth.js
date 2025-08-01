import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient()

export const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization
        const token = authHeader && authHeader.split(' ')[1]

        if (!token) { return res.status(401).json({ error: 'Access token required' }) }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await prisma.user.findUnique({ where: { id: decoded.id }, select: { id: true, email: true, username: true, role: true, isActive: true } })

        if (!user || !user.isActive) { return res.status(401).json({ error: 'Invalid or expired token' }) }

        req.user = user
        next()
    } catch (error) {
        console.error('Token verification error:', error);
        return res.status(401).json({ error: 'Invalid token' })
    }
}

export const requiredRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' })
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' })
        }

        next()
    }
}