// ============================================
//   routes/auth.js — Login e Cadastro
// ============================================
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { sql, query } = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// ──────────────────────────────────────────
// POST /auth/cadastro
// Body: { nome, email, senha, telefone, genero, rua, numero, bairro }
// ──────────────────────────────────────────
router.post('/cadastro', async (req, res) => {
  try {
    const { nome, email, senha, telefone, genero, rua, numero, bairro } = req.body;

    // Validações básicas
    if (!nome || !email || !senha || !telefone) {
      return res.status(400).json({ erro: 'Campos obrigatórios: nome, email, senha, telefone.' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ erro: 'Senha deve ter ao menos 6 caracteres.' });
    }

    // Verifica se email já existe
    const existe = await query(
      'SELECT Id FROM Tb_Usuarios WHERE Email = @email',
      { email: { type: sql.VarChar(80), value: email } }
    );
    if (existe.recordset.length > 0) {
      return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
    }

    // Hash da senha com bcrypt (salt 12)
    const senhaHash = await bcrypt.hash(senha, 12);

    // Insere usuário
    await query(
      `INSERT INTO Tb_Usuarios (Nome, Email, Senha, Telefone, Genero, Rua, Numero, Bairro, Tipo)
       VALUES (@nome, @email, @senha, @telefone, @genero, @rua, @numero, @bairro, 'Cliente')`,
      {
        nome:      { type: sql.VarChar(70),  value: nome },
        email:     { type: sql.VarChar(80),  value: email },
        senha:     { type: sql.VarChar(100), value: senhaHash },
        telefone:  { type: sql.VarChar(20),  value: telefone || '' },
        genero:    { type: sql.VarChar(20),  value: genero  || '' },
        rua:       { type: sql.VarChar(100), value: rua     || '' },
        numero:    { type: sql.VarChar(10),  value: numero  || '' },
        bairro:    { type: sql.VarChar(100), value: bairro  || '' },
      }
    );

    // Busca o usuário recém criado para gerar o token
    const novo = await query(
      'SELECT Id, Nome, Email, Tipo FROM Tb_Usuarios WHERE Email = @email',
      { email: { type: sql.VarChar(80), value: email } }
    );
    const usuario = novo.recordset[0];

    const token = gerarToken(usuario);

    return res.status(201).json({
      mensagem: 'Conta criada com sucesso!',
      token,
      usuario: { id: usuario.Id, nome: usuario.Nome, email: usuario.Email, tipo: usuario.Tipo },
    });

  } catch (err) {
    console.error('Erro no cadastro:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// POST /auth/login
// Body: { email, senha }
// ──────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
    }

    // Busca usuário pelo email
    const resultado = await query(
      'SELECT Id, Nome, Email, Senha, Tipo FROM Tb_Usuarios WHERE Email = @email',
      { email: { type: sql.VarChar(80), value: email } }
    );

    if (resultado.recordset.length === 0) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const usuario = resultado.recordset[0];

    // Compara senha com hash
    const senhaValida = await bcrypt.compare(senha, usuario.Senha);
    if (!senhaValida) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const token = gerarToken(usuario);

    return res.json({
      mensagem: 'Login realizado com sucesso!',
      token,
      usuario: { id: usuario.Id, nome: usuario.Nome, email: usuario.Email, tipo: usuario.Tipo },
    });

  } catch (err) {
    console.error('Erro no login:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// GET /auth/perfil
// Header: Authorization: Bearer <token>
// ──────────────────────────────────────────
router.get('/perfil', authMiddleware, async (req, res) => {
  try {
    const resultado = await query(
      'SELECT Id, Nome, Email, Telefone, Genero, Rua, Numero, Bairro, Tipo FROM Tb_Usuarios WHERE Id = @id',
      { id: { type: sql.Int, value: req.usuario.id } }
    );

    if (!resultado.recordset.length) {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }

    return res.json(resultado.recordset[0]);
  } catch (err) {
    console.error('Erro ao buscar perfil:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// PUT /auth/perfil
// Atualiza dados do usuário logado
// ──────────────────────────────────────────
router.put('/perfil', authMiddleware, async (req, res) => {
  try {
    const { nome, telefone, genero, rua, numero, bairro, senhaAtual, novaSenha } = req.body;

    // Se quiser trocar a senha, valida a senha atual
    if (novaSenha) {
      const user = await query(
        'SELECT Senha FROM Tb_Usuarios WHERE Id = @id',
        { id: { type: sql.Int, value: req.usuario.id } }
      );
      const ok = await bcrypt.compare(senhaAtual, user.recordset[0].Senha);
      if (!ok) return res.status(401).json({ erro: 'Senha atual incorreta.' });

      const novoHash = await bcrypt.hash(novaSenha, 12);
      await query(
        'UPDATE Tb_Usuarios SET Senha = @senha WHERE Id = @id',
        {
          senha: { type: sql.VarChar(100), value: novoHash },
          id:    { type: sql.Int, value: req.usuario.id },
        }
      );
    }

    await query(
      `UPDATE Tb_Usuarios
       SET Nome = @nome, Telefone = @telefone, Genero = @genero,
           Rua = @rua, Numero = @numero, Bairro = @bairro
       WHERE Id = @id`,
      {
        nome:     { type: sql.VarChar(70),  value: nome },
        telefone: { type: sql.VarChar(20),  value: telefone },
        genero:   { type: sql.VarChar(20),  value: genero },
        rua:      { type: sql.VarChar(100), value: rua },
        numero:   { type: sql.VarChar(10),  value: numero },
        bairro:   { type: sql.VarChar(100), value: bairro },
        id:       { type: sql.Int, value: req.usuario.id },
      }
    );

    return res.json({ mensagem: 'Perfil atualizado com sucesso!' });
  } catch (err) {
    console.error('Erro ao atualizar perfil:', err);
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ──────────────────────────────────────────
// Função auxiliar — gera JWT
// ──────────────────────────────────────────
function gerarToken(usuario) {
  return jwt.sign(
    { id: usuario.Id, nome: usuario.Nome, email: usuario.Email, tipo: usuario.Tipo },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

module.exports = router;
