// ============================================
//   routes/favoritos.js
// ============================================
const express = require('express');
const { sql, query } = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /favoritos — Lista favoritos do usuário
router.get('/', async (req, res) => {
  try {
    const resultado = await query(
      `SELECT
         f.Id AS FavoritoId,
         p.Id AS ProdutoId, p.Nome, p.Preco, p.Descricao,
         c.Nome AS Categoria,
         ISNULL(AVG(CAST(cm.Nota AS FLOAT)), 0) AS MediaNota,
         (SELECT TOP 1 Url_Imagem FROM Tb_Produto_Imagens WHERE Tb_Produtos_Id = p.Id) AS Imagem
       FROM Tb_Favoritos f
       JOIN Tb_Produtos p ON p.Id = f.Tb_Produtos_Id
       JOIN Tb_Categoria c ON c.Id = p.Tb_Categoria_Id
       LEFT JOIN Tb_Comentarios cm ON cm.Tb_Produtos_Id = p.Id
       WHERE f.Tb_Usuarios_Id = @uid
       GROUP BY f.Id, p.Id, p.Nome, p.Preco, p.Descricao, c.Nome`,
      { uid: { type: sql.Int, value: req.usuario.id } }
    );

    return res.json(resultado.recordset);
  } catch (err) {
    console.error('Erro ao listar favoritos:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// POST /favoritos/:produtoId — Adiciona favorito
router.post('/:produtoId', async (req, res) => {
  try {
    const produtoId = parseInt(req.params.produtoId);

    // Verifica se já é favorito
    const existe = await query(
      'SELECT Id FROM Tb_Favoritos WHERE Tb_Produtos_Id = @pId AND Tb_Usuarios_Id = @uid',
      {
        pId: { type: sql.Int, value: produtoId },
        uid: { type: sql.Int, value: req.usuario.id },
      }
    );

    if (existe.recordset.length) {
      return res.status(409).json({ erro: 'Produto já está nos favoritos.' });
    }

    await query(
      'INSERT INTO Tb_Favoritos (Tb_Produtos_Id, Tb_Usuarios_Id) VALUES (@pId, @uid)',
      {
        pId: { type: sql.Int, value: produtoId },
        uid: { type: sql.Int, value: req.usuario.id },
      }
    );

    return res.status(201).json({ mensagem: 'Adicionado aos favoritos!' });
  } catch (err) {
    console.error('Erro ao favoritar:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// DELETE /favoritos/:produtoId — Remove favorito
router.delete('/:produtoId', async (req, res) => {
  try {
    await query(
      'DELETE FROM Tb_Favoritos WHERE Tb_Produtos_Id = @pId AND Tb_Usuarios_Id = @uid',
      {
        pId: { type: sql.Int, value: parseInt(req.params.produtoId) },
        uid: { type: sql.Int, value: req.usuario.id },
      }
    );

    return res.json({ mensagem: 'Removido dos favoritos.' });
  } catch (err) {
    console.error('Erro ao remover favorito:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

module.exports = router;
