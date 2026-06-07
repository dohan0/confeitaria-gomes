// ============================================
//   middleware/auth.js — Verificação JWT
// ============================================
const jwt = require('jsonwebtoken');

// Middleware padrão — bloqueia se não tiver token válido
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer <token>"

  if (!token) {
    return res.status(401).json({ erro: 'Token não fornecido. Faça login.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, usuario) => {
    if (err) {
      return res.status(403).json({ erro: 'Token inválido ou expirado.' });
    }
    req.usuario = usuario; // { id, nome, email, tipo }
    next();
  });
}

// Middleware admin — só deixa passar se Tipo === 'Admin'
function adminMiddleware(req, res, next) {
  authMiddleware(req, res, () => {
    if (req.usuario.tipo !== 'Admin') {
      return res.status(403).json({ erro: 'Acesso restrito a administradores.' });
    }
    next();
  });
}

module.exports = { authMiddleware, adminMiddleware };
