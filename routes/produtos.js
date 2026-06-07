// ============================================
//   routes/produtos.js — CRUD de Produtos
// ============================================
const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { sql, query } = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Config do multer — salva imagens em /uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = process.env.UPLOAD_DIR || 'uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    if (allowed.test(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Apenas imagens JPG, PNG e WEBP são aceitas.'));
  },
});

// ──────────────────────────────────────────
// GET /produtos
// Query params: ?categoria=1&busca=bolo&pagina=1&limite=12
// ──────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { categoria, busca, pagina = 1, limite = 12 } = req.query;
    const offset = (parseInt(pagina) - 1) * parseInt(limite);

    let whereClause = 'WHERE 1=1';
    const params = {};

    if (categoria) {
      whereClause += ' AND p.Tb_Categoria_Id = @categoria';
      params.categoria = { type: sql.Int, value: parseInt(categoria) };
    }
    if (busca) {
      whereClause += ' AND (p.Nome LIKE @busca OR p.Descricao LIKE @busca)';
      params.busca = { type: sql.VarChar(100), value: `%${busca}%` };
    }

    // Busca produtos com categoria e média de avaliações
    const resultado = await query(
      `SELECT
         p.Id, p.Nome, p.Descricao, p.Preco,
         c.Nome AS Categoria,
         c.Id   AS CategoriaId,
         ISNULL(AVG(CAST(cm.Nota AS FLOAT)), 0) AS MediaNota,
         COUNT(DISTINCT cm.Id) AS TotalAvaliacoes,
         (SELECT TOP 1 pi2.Url_Imagem
          FROM Tb_Produto_Imagens pi2
          WHERE pi2.Tb_Produtos_Id = p.Id) AS ImagemPrincipal
       FROM Tb_Produtos p
       JOIN Tb_Categoria c ON c.Id = p.Tb_Categoria_Id
       LEFT JOIN Tb_Comentarios cm ON cm.Tb_Produtos_Id = p.Id
       ${whereClause}
       GROUP BY p.Id, p.Nome, p.Descricao, p.Preco, c.Nome, c.Id
       ORDER BY p.Id
       OFFSET @offset ROWS FETCH NEXT @limite ROWS ONLY`,
      {
        ...params,
        offset: { type: sql.Int, value: offset },
        limite: { type: sql.Int, value: parseInt(limite) },
      }
    );

    // Total de registros para paginação
    const total = await query(
      `SELECT COUNT(*) AS Total
       FROM Tb_Produtos p
       JOIN Tb_Categoria c ON c.Id = p.Tb_Categoria_Id
       ${whereClause}`,
      params
    );

    return res.json({
      produtos:   resultado.recordset,
      total:      total.recordset[0].Total,
      pagina:     parseInt(pagina),
      totalPaginas: Math.ceil(total.recordset[0].Total / parseInt(limite)),
    });

  } catch (err) {
    console.error('Erro ao listar produtos:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// GET /produtos/:id — Detalhe do produto
// ──────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const produto = await query(
      `SELECT
         p.Id, p.Nome, p.Descricao, p.Preco,
         c.Nome AS Categoria, c.Id AS CategoriaId,
         ISNULL(AVG(CAST(cm.Nota AS FLOAT)), 0) AS MediaNota,
         COUNT(DISTINCT cm.Id) AS TotalAvaliacoes
       FROM Tb_Produtos p
       JOIN Tb_Categoria c ON c.Id = p.Tb_Categoria_Id
       LEFT JOIN Tb_Comentarios cm ON cm.Tb_Produtos_Id = p.Id
       WHERE p.Id = @id
       GROUP BY p.Id, p.Nome, p.Descricao, p.Preco, c.Nome, c.Id`,
      { id: { type: sql.Int, value: parseInt(id) } }
    );

    if (!produto.recordset.length) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    // Imagens do produto
    const imagens = await query(
      'SELECT Id, Url_Imagem FROM Tb_Produto_Imagens WHERE Tb_Produtos_Id = @id',
      { id: { type: sql.Int, value: parseInt(id) } }
    );

    // Comentários do produto
    const comentarios = await query(
      `SELECT cm.Id, cm.Comentario, cm.Nota, cm.Data_Comentario,
              u.Nome AS AutorNome
       FROM Tb_Comentarios cm
       JOIN Tb_Usuarios u ON u.Id = cm.Tb_Usuarios_Id
       WHERE cm.Tb_Produtos_Id = @id
       ORDER BY cm.Data_Comentario DESC`,
      { id: { type: sql.Int, value: parseInt(id) } }
    );

    return res.json({
      ...produto.recordset[0],
      imagens:     imagens.recordset,
      comentarios: comentarios.recordset,
    });

  } catch (err) {
    console.error('Erro ao buscar produto:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// POST /produtos — Admin: cria produto
// ──────────────────────────────────────────
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const { nome, descricao, preco, categoriaId } = req.body;

    if (!nome || !descricao || !preco || !categoriaId) {
      return res.status(400).json({ erro: 'Campos obrigatórios: nome, descricao, preco, categoriaId.' });
    }

    await query(
      `INSERT INTO Tb_Produtos (Nome, Descricao, Preco, Tb_Categoria_Id)
       VALUES (@nome, @descricao, @preco, @categoriaId)`,
      {
        nome:        { type: sql.VarChar(50),    value: nome },
        descricao:   { type: sql.VarChar(150),   value: descricao },
        preco:       { type: sql.Decimal(10, 2), value: parseFloat(preco) },
        categoriaId: { type: sql.Int,            value: parseInt(categoriaId) },
      }
    );

    const novo = await query(
      'SELECT TOP 1 * FROM Tb_Produtos ORDER BY Id DESC'
    );

    return res.status(201).json({ mensagem: 'Produto criado!', produto: novo.recordset[0] });
  } catch (err) {
    console.error('Erro ao criar produto:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// PUT /produtos/:id — Admin: edita produto
// ──────────────────────────────────────────
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, descricao, preco, categoriaId } = req.body;

    await query(
      `UPDATE Tb_Produtos
       SET Nome = @nome, Descricao = @descricao, Preco = @preco, Tb_Categoria_Id = @categoriaId
       WHERE Id = @id`,
      {
        nome:        { type: sql.VarChar(50),    value: nome },
        descricao:   { type: sql.VarChar(150),   value: descricao },
        preco:       { type: sql.Decimal(10, 2), value: parseFloat(preco) },
        categoriaId: { type: sql.Int,            value: parseInt(categoriaId) },
        id:          { type: sql.Int,            value: parseInt(id) },
      }
    );

    return res.json({ mensagem: 'Produto atualizado!' });
  } catch (err) {
    console.error('Erro ao atualizar produto:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// DELETE /produtos/:id — Admin: remove produto
// ──────────────────────────────────────────
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Remove imagens associadas primeiro (FK)
    await query(
      'DELETE FROM Tb_Produto_Imagens WHERE Tb_Produtos_Id = @id',
      { id: { type: sql.Int, value: parseInt(id) } }
    );

    await query(
      'DELETE FROM Tb_Produtos WHERE Id = @id',
      { id: { type: sql.Int, value: parseInt(id) } }
    );

    return res.json({ mensagem: 'Produto removido.' });
  } catch (err) {
    console.error('Erro ao remover produto:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// POST /produtos/:id/imagens — Upload de imagem
// ──────────────────────────────────────────
router.post('/:id/imagens', adminMiddleware, upload.single('imagem'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ erro: 'Nenhuma imagem enviada.' });

    const url = `/uploads/${req.file.filename}`;

    await query(
      'INSERT INTO Tb_Produto_Imagens (Tb_Produtos_Id, Url_Imagem) VALUES (@produtoId, @url)',
      {
        produtoId: { type: sql.Int,         value: parseInt(req.params.id) },
        url:       { type: sql.VarChar(250), value: url },
      }
    );

    return res.status(201).json({ mensagem: 'Imagem adicionada!', url });
  } catch (err) {
    console.error('Erro ao fazer upload:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// GET /produtos/categorias/listar
// ──────────────────────────────────────────
router.get('/categorias/listar', async (req, res) => {
  try {
    const resultado = await query('SELECT Id, Nome FROM Tb_Categoria ORDER BY Nome');
    return res.json(resultado.recordset);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// POST /produtos/:id/comentarios
// ──────────────────────────────────────────
router.post('/:id/comentarios', authMiddleware, async (req, res) => {
  try {
    const { comentario, nota } = req.body;
    const produtoId = parseInt(req.params.id);

    if (!comentario || !nota) {
      return res.status(400).json({ erro: 'Comentário e nota são obrigatórios.' });
    }
    if (nota < 1 || nota > 5) {
      return res.status(400).json({ erro: 'Nota deve ser entre 1 e 5.' });
    }

    // Verifica se usuário já comentou nesse produto
    const jaComentou = await query(
      'SELECT Id FROM Tb_Comentarios WHERE Tb_Produtos_Id = @prodId AND Tb_Usuarios_Id = @userId',
      {
        prodId:  { type: sql.Int, value: produtoId },
        userId:  { type: sql.Int, value: req.usuario.id },
      }
    );
    if (jaComentou.recordset.length) {
      return res.status(409).json({ erro: 'Você já avaliou este produto.' });
    }

    await query(
      `INSERT INTO Tb_Comentarios (Tb_Produtos_Id, Tb_Usuarios_Id, Comentario, Nota, Data_Comentario)
       VALUES (@prodId, @userId, @comentario, @nota, GETDATE())`,
      {
        prodId:     { type: sql.Int,         value: produtoId },
        userId:     { type: sql.Int,         value: req.usuario.id },
        comentario: { type: sql.VarChar(300), value: comentario },
        nota:       { type: sql.Int,         value: parseInt(nota) },
      }
    );

    return res.status(201).json({ mensagem: 'Avaliação enviada!' });
  } catch (err) {
    console.error('Erro ao comentar:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

module.exports = router;
