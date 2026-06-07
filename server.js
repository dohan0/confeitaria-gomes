// ============================================
//   server.js — Ponto de entrada do servidor
// ============================================
require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const path     = require('path');
const { getPool } = require('./db');

const app = express();

// ──────────────────────────────────────────
//   Middlewares globais
// ──────────────────────────────────────────
app.use(cors({
  origin: '*', // Em produção, troque pelo domínio real
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve imagens de produto em /uploads
app.use('/uploads', express.static(path.join(__dirname, process.env.UPLOAD_DIR || 'uploads')));

// Serve imagens da pasta img
app.use('/img', express.static(path.join(__dirname, 'img')));

// Serve o frontend (HTML estático)
app.use(express.static(path.join(__dirname, 'frontend')));

// ──────────────────────────────────────────
//   Rotas da API
// ──────────────────────────────────────────
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/produtos',  require('./routes/produtos'));
app.use('/api/carrinho',  require('./routes/carrinho'));
app.use('/api/pedidos',   require('./routes/pedidos'));
app.use('/api/favoritos', require('./routes/favoritos'));

// ──────────────────────────────────────────
//   Rota de health check
// ──────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ──────────────────────────────────────────
//   Qualquer rota não encontrada → retorna o frontend
// ──────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// ──────────────────────────────────────────
//   Handler de erros global
// ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

// ──────────────────────────────────────────
//   Inicia o servidor apenas após conectar ao banco
// ──────────────────────────────────────────
const PORT = process.env.PORT || 3000;

getPool()
  .then(() => {
    app.listen(PORT, () => {
      console.log('');
      console.log('🎂 ================================');
      console.log(`🎂  Confeitaria Gomes — Backend`);
      console.log(`🎂  http://localhost:${PORT}`);
      console.log('🎂 ================================');
      console.log('');
      console.log('📋 Rotas disponíveis:');
      console.log(`   POST   /api/auth/cadastro`);
      console.log(`   POST   /api/auth/login`);
      console.log(`   GET    /api/auth/perfil`);
      console.log(`   PUT    /api/auth/perfil`);
      console.log(`   GET    /api/produtos`);
      console.log(`   GET    /api/produtos/:id`);
      console.log(`   POST   /api/produtos          (admin)`);
      console.log(`   PUT    /api/produtos/:id       (admin)`);
      console.log(`   DELETE /api/produtos/:id       (admin)`);
      console.log(`   GET    /api/carrinho`);
      console.log(`   POST   /api/carrinho/itens`);
      console.log(`   PUT    /api/carrinho/itens/:id`);
      console.log(`   DELETE /api/carrinho/itens/:id`);
      console.log(`   POST   /api/pedidos`);
      console.log(`   GET    /api/pedidos`);
      console.log(`   GET    /api/pedidos/:id`);
      console.log(`   PATCH  /api/pedidos/:id/status (admin)`);
      console.log(`   GET    /api/favoritos`);
      console.log(`   POST   /api/favoritos/:produtoId`);
      console.log(`   DELETE /api/favoritos/:produtoId`);
      console.log('');
    });
  })
  .catch((err) => {
    console.error('❌ Falha ao conectar ao banco de dados:', err.message);
    console.error('   Verifique as variáveis no arquivo .env');
    process.exit(1);
  });
