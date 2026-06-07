// ============================================
//   routes/carrinho.js — Carrinho de Compras
// ============================================
const express = require('express');
const { sql, query } = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Todas as rotas do carrinho exigem login
router.use(authMiddleware);

// ──────────────────────────────────────────
// Helper — busca ou cria carrinho do usuário
// ──────────────────────────────────────────
async function obterOuCriarCarrinho(usuarioId) {
  // Busca carrinho ativo (sem pedido vinculado)
  let carrinho = await query(
    `SELECT TOP 1 Id FROM Tb_Carrinho
     WHERE Tb_Usuarios_Id = @id
     ORDER BY Data_Criacao DESC`,
    { id: { type: sql.Int, value: usuarioId } }
  );

  if (carrinho.recordset.length === 0) {
    // Cria novo carrinho
    await query(
      `INSERT INTO Tb_Carrinho (Tb_Usuarios_Id, Data_Criacao)
       VALUES (@id, GETDATE())`,
      { id: { type: sql.Int, value: usuarioId } }
    );
    carrinho = await query(
      'SELECT TOP 1 Id FROM Tb_Carrinho WHERE Tb_Usuarios_Id = @id ORDER BY Id DESC',
      { id: { type: sql.Int, value: usuarioId } }
    );
  }

  return carrinho.recordset[0].Id;
}

// ──────────────────────────────────────────
// GET /carrinho
// Retorna itens do carrinho do usuário logado
// ──────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const carrinhoId = await obterOuCriarCarrinho(req.usuario.id);

    const itens = await query(
      `SELECT
         ic.Id, ic.Quantidade,
         p.Id AS ProdutoId, p.Nome, p.Preco, p.Descricao,
         (ic.Quantidade * p.Preco) AS Subtotal,
         (SELECT TOP 1 Url_Imagem FROM Tb_Produto_Imagens WHERE Tb_Produtos_Id = p.Id) AS Imagem
       FROM Tb_Itens_Carrinho ic
       JOIN Tb_Produtos p ON p.Id = ic.Tb_Produtos_Id
       WHERE ic.Tb_Carrinho_Id = @carrinhoId`,
      { carrinhoId: { type: sql.Int, value: carrinhoId } }
    );

    const total = itens.recordset.reduce((sum, i) => sum + parseFloat(i.Subtotal), 0);

    return res.json({
      carrinhoId,
      itens: itens.recordset,
      total: parseFloat(total.toFixed(2)),
      quantidadeItens: itens.recordset.reduce((s, i) => s + i.Quantidade, 0),
    });

  } catch (err) {
    console.error('Erro ao buscar carrinho:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// POST /carrinho/itens
// Body: { produtoId, quantidade }
// ──────────────────────────────────────────
router.post('/itens', async (req, res) => {
  try {
    const { produtoId, quantidade = 1 } = req.body;

    if (!produtoId) return res.status(400).json({ erro: 'produtoId é obrigatório.' });
    if (quantidade < 1) return res.status(400).json({ erro: 'Quantidade inválida.' });

    // Verifica se produto existe
    const produto = await query(
      'SELECT Id, Nome, Preco FROM Tb_Produtos WHERE Id = @id',
      { id: { type: sql.Int, value: parseInt(produtoId) } }
    );
    if (!produto.recordset.length) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    const carrinhoId = await obterOuCriarCarrinho(req.usuario.id);

    // Se o produto já está no carrinho, incrementa a quantidade
    const jaExiste = await query(
      'SELECT Id, Quantidade FROM Tb_Itens_Carrinho WHERE Tb_Carrinho_Id = @cId AND Tb_Produtos_Id = @pId',
      {
        cId: { type: sql.Int, value: carrinhoId },
        pId: { type: sql.Int, value: parseInt(produtoId) },
      }
    );

    if (jaExiste.recordset.length > 0) {
      const novaQtd = jaExiste.recordset[0].Quantidade + parseInt(quantidade);
      await query(
        'UPDATE Tb_Itens_Carrinho SET Quantidade = @qtd WHERE Id = @id',
        {
          qtd: { type: sql.Int, value: novaQtd },
          id:  { type: sql.Int, value: jaExiste.recordset[0].Id },
        }
      );
      return res.json({ mensagem: 'Quantidade atualizada no carrinho!' });
    }

    // Insere novo item
    await query(
      `INSERT INTO Tb_Itens_Carrinho (Tb_Produtos_Id, Tb_Carrinho_Id, Quantidade)
       VALUES (@pId, @cId, @qtd)`,
      {
        pId: { type: sql.Int, value: parseInt(produtoId) },
        cId: { type: sql.Int, value: carrinhoId },
        qtd: { type: sql.Int, value: parseInt(quantidade) },
      }
    );

    return res.status(201).json({ mensagem: `${produto.recordset[0].Nome} adicionado ao carrinho!` });

  } catch (err) {
    console.error('Erro ao adicionar ao carrinho:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// PUT /carrinho/itens/:itemId
// Body: { quantidade }
// ──────────────────────────────────────────
router.put('/itens/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantidade } = req.body;

    if (quantidade < 1) return res.status(400).json({ erro: 'Quantidade mínima é 1.' });

    // Garante que o item pertence ao carrinho do usuário logado
    const item = await query(
      `SELECT ic.Id FROM Tb_Itens_Carrinho ic
       JOIN Tb_Carrinho c ON c.Id = ic.Tb_Carrinho_Id
       WHERE ic.Id = @itemId AND c.Tb_Usuarios_Id = @userId`,
      {
        itemId: { type: sql.Int, value: parseInt(itemId) },
        userId: { type: sql.Int, value: req.usuario.id },
      }
    );

    if (!item.recordset.length) {
      return res.status(404).json({ erro: 'Item não encontrado no seu carrinho.' });
    }

    await query(
      'UPDATE Tb_Itens_Carrinho SET Quantidade = @qtd WHERE Id = @id',
      {
        qtd: { type: sql.Int, value: parseInt(quantidade) },
        id:  { type: sql.Int, value: parseInt(itemId) },
      }
    );

    return res.json({ mensagem: 'Quantidade atualizada!' });
  } catch (err) {
    console.error('Erro ao atualizar carrinho:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// DELETE /carrinho/itens/:itemId
// ──────────────────────────────────────────
router.delete('/itens/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;

    await query(
      `DELETE FROM Tb_Itens_Carrinho
       WHERE Id = @itemId
       AND Tb_Carrinho_Id IN (
         SELECT Id FROM Tb_Carrinho WHERE Tb_Usuarios_Id = @userId
       )`,
      {
        itemId: { type: sql.Int, value: parseInt(itemId) },
        userId: { type: sql.Int, value: req.usuario.id },
      }
    );

    return res.json({ mensagem: 'Item removido do carrinho.' });
  } catch (err) {
    console.error('Erro ao remover item:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// DELETE /carrinho — Limpa o carrinho inteiro
// ──────────────────────────────────────────
router.delete('/', async (req, res) => {
  try {
    const carrinhoId = await obterOuCriarCarrinho(req.usuario.id);

    await query(
      'DELETE FROM Tb_Itens_Carrinho WHERE Tb_Carrinho_Id = @cId',
      { cId: { type: sql.Int, value: carrinhoId } }
    );

    return res.json({ mensagem: 'Carrinho limpo.' });
  } catch (err) {
    console.error('Erro ao limpar carrinho:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

module.exports = router;
