// ============================================
//   routes/pedidos.js — Checkout e Histórico
// ============================================
const express = require('express');
const { sql, query } = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Status válidos (mesma ordem do fluxo)
const STATUS_VALIDOS = ['pendente', 'preparando', 'saiu para entrega', 'entregue'];

// ──────────────────────────────────────────
// POST /pedidos — Finaliza o checkout
// Body: { formaPagamentoId }
// ──────────────────────────────────────────
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { formaPagamentoId } = req.body;

    if (!formaPagamentoId) {
      return res.status(400).json({ erro: 'Forma de pagamento é obrigatória.' });
    }

    // 1. Busca o carrinho ativo do usuário
    const carrinho = await query(
      'SELECT TOP 1 Id FROM Tb_Carrinho WHERE Tb_Usuarios_Id = @uid ORDER BY Data_Criacao DESC',
      { uid: { type: sql.Int, value: req.usuario.id } }
    );

    if (!carrinho.recordset.length) {
      return res.status(400).json({ erro: 'Carrinho não encontrado.' });
    }
    const carrinhoId = carrinho.recordset[0].Id;

    // 2. Busca itens do carrinho com preço atual dos produtos
    const itens = await query(
      `SELECT ic.Id, ic.Quantidade, p.Id AS ProdutoId, p.Preco, p.Nome
       FROM Tb_Itens_Carrinho ic
       JOIN Tb_Produtos p ON p.Id = ic.Tb_Produtos_Id
       WHERE ic.Tb_Carrinho_Id = @cId`,
      { cId: { type: sql.Int, value: carrinhoId } }
    );

    if (!itens.recordset.length) {
      return res.status(400).json({ erro: 'Seu carrinho está vazio.' });
    }

    // 3. Calcula o valor total
    const valorTotal = itens.recordset.reduce(
      (sum, i) => sum + parseFloat(i.Preco) * i.Quantidade, 0
    );

    // 4. Busca endereço do usuário para registro
    const usuario = await query(
      'SELECT Rua, Numero, Bairro FROM Tb_Usuarios WHERE Id = @id',
      { id: { type: sql.Int, value: req.usuario.id } }
    );

    // 5. Cria o pedido
    await query(
      `INSERT INTO Tb_Pedidos
         (Tb_Forma_Pagamentos_Id, Tb_Usuarios_Id, Data_Pedido, Data_Entrega, Valor_Total, Status_Pedido)
       VALUES
         (@pagId, @userId, GETDATE(), DATEADD(day, 1, GETDATE()), @total, 'pendente')`,
      {
        pagId:  { type: sql.Int,            value: parseInt(formaPagamentoId) },
        userId: { type: sql.Int,            value: req.usuario.id },
        total:  { type: sql.Decimal(10, 2), value: parseFloat(valorTotal.toFixed(2)) },
      }
    );

    // 6. Busca o ID do pedido recém criado
    const pedidoCriado = await query(
      'SELECT TOP 1 Id FROM Tb_Pedidos WHERE Tb_Usuarios_Id = @uid ORDER BY Id DESC',
      { uid: { type: sql.Int, value: req.usuario.id } }
    );
    const pedidoId = pedidoCriado.recordset[0].Id;

    // 7. Copia os itens do carrinho para Tb_Itens_Pedidos
    for (const item of itens.recordset) {
      await query(
        `INSERT INTO Tb_Itens_Pedidos (Tb_Produtos_Id, Tb_Pedidos_Id, Quantidade, Preco_Unitario)
         VALUES (@pId, @pedId, @qtd, @preco)`,
        {
          pId:   { type: sql.Int,            value: item.ProdutoId },
          pedId: { type: sql.Int,            value: pedidoId },
          qtd:   { type: sql.Int,            value: item.Quantidade },
          preco: { type: sql.Decimal(10, 2), value: parseFloat(item.Preco) },
        }
      );
    }

    // 8. Limpa o carrinho
    await query(
      'DELETE FROM Tb_Itens_Carrinho WHERE Tb_Carrinho_Id = @cId',
      { cId: { type: sql.Int, value: carrinhoId } }
    );

    return res.status(201).json({
      mensagem: 'Pedido realizado com sucesso!',
      pedidoId,
      valorTotal: parseFloat(valorTotal.toFixed(2)),
      status: 'pendente',
    });

  } catch (err) {
    console.error('Erro ao criar pedido:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// GET /pedidos — Histórico do usuário logado
// ──────────────────────────────────────────
router.get('/', authMiddleware, async (req, res) => {
  try {
    const pedidos = await query(
      `SELECT
         p.Id, p.Data_Pedido, p.Data_Entrega, p.Valor_Total, p.Status_Pedido,
         fp.Nome AS FormaPagamento
       FROM Tb_Pedidos p
       JOIN Tb_Forma_Pagamentos fp ON fp.Id = p.Tb_Forma_Pagamentos_Id
       WHERE p.Tb_Usuarios_Id = @uid
       ORDER BY p.Data_Pedido DESC`,
      { uid: { type: sql.Int, value: req.usuario.id } }
    );

    return res.json(pedidos.recordset);
  } catch (err) {
    console.error('Erro ao listar pedidos:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// GET /pedidos/:id — Detalhe do pedido
// ──────────────────────────────────────────
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const pedido = await query(
      `SELECT
         p.Id, p.Data_Pedido, p.Data_Entrega, p.Valor_Total, p.Status_Pedido,
         fp.Nome AS FormaPagamento,
         u.Nome AS ClienteNome, u.Email AS ClienteEmail,
         u.Rua, u.Numero, u.Bairro
       FROM Tb_Pedidos p
       JOIN Tb_Forma_Pagamentos fp ON fp.Id = p.Tb_Forma_Pagamentos_Id
       JOIN Tb_Usuarios u ON u.Id = p.Tb_Usuarios_Id
       WHERE p.Id = @id AND (p.Tb_Usuarios_Id = @uid OR @tipo = 'Admin')`,
      {
        id:   { type: sql.Int,        value: parseInt(id) },
        uid:  { type: sql.Int,        value: req.usuario.id },
        tipo: { type: sql.VarChar(20), value: req.usuario.tipo },
      }
    );

    if (!pedido.recordset.length) {
      return res.status(404).json({ erro: 'Pedido não encontrado.' });
    }

    const itens = await query(
      `SELECT ip.Quantidade, ip.Preco_Unitario,
              p.Nome AS Produto,
              (ip.Quantidade * ip.Preco_Unitario) AS Subtotal,
              (SELECT TOP 1 Url_Imagem FROM Tb_Produto_Imagens WHERE Tb_Produtos_Id = p.Id) AS Imagem
       FROM Tb_Itens_Pedidos ip
       JOIN Tb_Produtos p ON p.Id = ip.Tb_Produtos_Id
       WHERE ip.Tb_Pedidos_Id = @id`,
      { id: { type: sql.Int, value: parseInt(id) } }
    );

    return res.json({ ...pedido.recordset[0], itens: itens.recordset });
  } catch (err) {
    console.error('Erro ao buscar pedido:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// PATCH /pedidos/:id/status — Admin: atualiza status
// Body: { status: 'preparando' | 'saiu para entrega' | 'entregue' }
// ──────────────────────────────────────────
router.patch('/:id/status', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!STATUS_VALIDOS.includes(status)) {
      return res.status(400).json({
        erro: `Status inválido. Use: ${STATUS_VALIDOS.join(', ')}`,
      });
    }

    await query(
      'UPDATE Tb_Pedidos SET Status_Pedido = @status WHERE Id = @id',
      {
        status: { type: sql.VarChar(30), value: status },
        id:     { type: sql.Int,         value: parseInt(id) },
      }
    );

    return res.json({ mensagem: `Status atualizado para "${status}".` });
  } catch (err) {
    console.error('Erro ao atualizar status:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// GET /pedidos/admin/todos — Admin: lista todos
// ──────────────────────────────────────────
router.get('/admin/todos', adminMiddleware, async (req, res) => {
  try {
    const { status } = req.query;
    let whereClause = '';
    const params = {};

    if (status) {
      whereClause = 'WHERE p.Status_Pedido = @status';
      params.status = { type: sql.VarChar(30), value: status };
    }

    const pedidos = await query(
      `SELECT
         p.Id, p.Data_Pedido, p.Valor_Total, p.Status_Pedido,
         u.Nome AS ClienteNome, u.Email AS ClienteEmail,
         fp.Nome AS FormaPagamento
       FROM Tb_Pedidos p
       JOIN Tb_Usuarios u ON u.Id = p.Tb_Usuarios_Id
       JOIN Tb_Forma_Pagamentos fp ON fp.Id = p.Tb_Forma_Pagamentos_Id
       ${whereClause}
       ORDER BY p.Data_Pedido DESC`,
      params
    );

    return res.json(pedidos.recordset);
  } catch (err) {
    console.error('Erro ao listar pedidos admin:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// GET /pedidos/formas-pagamento — Lista formas
// ──────────────────────────────────────────
router.get('/formas/pagamento', async (req, res) => {
  try {
    const resultado = await query('SELECT Id, Nome FROM Tb_Forma_Pagamentos');
    return res.json(resultado.recordset);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

module.exports = router;
