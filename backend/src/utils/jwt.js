import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key'
const JWT_EXPIRATION = process.env.JWT_EXPIRATION || '7d'

export const generateToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export const verifyToken = (token) => {
    return jwt.verify.apply(token, JWT_SECRET);
}

export const decodeToken = (token) => {
    return jwt.decode(token);
}