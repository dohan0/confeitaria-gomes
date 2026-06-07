# 📚 Documentação Técnica — Confeitaria Gomes

**Versão:** 1.0.0
**Data:** Junho de 2026
**Projeto:** Plataforma de Pedidos Online — Confeitaria Gomes

---

## 1. Visão Geral

A **Confeitaria Gomes** é uma aplicação web full-stack desenvolvida para digitalizar o processo de vendas de uma confeitaria artesanal localizada em São Paulo/SP. O sistema permite que clientes realizem pedidos online com autenticação, carrinho de compras e acompanhamento de status, enquanto a proprietária gerencia produtos e pedidos pelo painel administrativo.

---

## 2. Tecnologias Utilizadas

### 2.1 Backend

| Tecnologia | Versão | Finalidade |
|---|---|---|
| Node.js | 18+ | Ambiente de execução JavaScript server-side |
| Express.js | 4.18.2 | Framework web para criação da API REST |
| mssql | 10.0.1 | Driver de conexão com Microsoft SQL Server |
| bcryptjs | 2.4.3 | Hashing seguro de senhas (salt rounds: 12) |
| jsonwebtoken | 9.0.0 | Geração e validação de tokens JWT |
| multer | 1.4.5-lts.1 | Middleware para upload de arquivos/imagens |
| dotenv | 16.0.3 | Carregamento de variáveis de ambiente |
| cors | 2.8.5 | Controle de Cross-Origin Resource Sharing |
| nodemon | 3.0.1 | Hot-reload em ambiente de desenvolvimento |

### 2.2 Frontend

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura semântica das páginas |
| CSS3 | Estilização com variáveis CSS customizadas e animações |
| JavaScript (ES6+) | Lógica de interação, chamadas à API via `fetch` |
| Google Fonts | Tipografia: Playfair Display, Cormorant Garamond, Raleway |

### 2.3 Banco de Dados

| Tecnologia | Finalidade |
|---|---|
| Microsoft SQL Server | Banco de dados relacional principal |
| T-SQL | Linguagem para queries e manipulação de dados |

---

## 3. Arquitetura da Aplicação

### 3.1 Diagrama de Arquitetura

```
┌──────────────────────────────────────────────────────────────┐
│                        CLIENTE (Browser)                     │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │index.html│  │cardapio  │  │ carrinho │  │   admin    │  │
│  │          │  │.html     │  │  .html   │  │   .html    │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬──────┘  │
│       │              │              │               │         │
│  ┌────▼──────────────▼──────────────▼───────────────▼──────┐ │
│  │                    js/api.js (fetch wrapper)            │ │
│  └───────────────────────────┬────────────────────────────┘ │
└──────────────────────────────┼───────────────────────────────┘
                               │ HTTPS REST (JSON)
                    Authorization: Bearer <JWT>
┌──────────────────────────────▼───────────────────────────────┐
│                    SERVIDOR (Node.js + Express)               │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              server.js (Entry Point)                │    │
│  │  • CORS configurado                                 │    │
│  │  • Static files: /frontend, /img, /uploads          │    │
│  │  • Monta todas as rotas em /api/*                   │    │
│  └─────────────────────────┬───────────────────────────┘    │
│                            │                                 │
│  ┌─────────┐ ┌──────────┐ ┌▼─────────┐ ┌──────┐ ┌───────┐ │
│  │/auth    │ │/produtos │ │/carrinho │ │/ped. │ │/fav.  │ │
│  └─────────┘ └──────────┘ └──────────┘ └──────┘ └───────┘ │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │         middleware/auth.js (JWT Middleware)          │    │
│  │  • authMiddleware: valida token para usuários        │    │
│  │  • adminMiddleware: valida token + tipo Admin        │    │
│  └─────────────────────────┬───────────────────────────┘    │
└──────────────────────────────┼───────────────────────────────┘
                               │ mssql (pool de conexões)
┌──────────────────────────────▼───────────────────────────────┐
│                  BANCO DE DADOS (SQL Server)                  │
│                                                              │
│  Tb_Usuarios          Tb_Produtos        Tb_Categorias       │
│  Tb_Carrinho          Tb_Itens_Carrinho  Tb_Pedidos          │
│  Tb_Itens_Pedido      Tb_Favoritos       Tb_Comentarios      │
│  Tb_Produto_Imagens   Tb_Formas_Pagamento                    │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 Padrão Arquitetural

O projeto segue o padrão **MVC simplificado** (sem camada de Model explícita):

- **View:** Páginas HTML em `/frontend`
- **Controller:** Rotas em `/routes`
- **Model (implícito):** Queries T-SQL executadas diretamente nas rotas via `db.js`

### 3.3 Autenticação

O sistema utiliza **JWT (JSON Web Token)** para autenticação stateless:

1. No login/cadastro, o servidor gera um token assinado com `JWT_SECRET`
2. O token contém: `{ id, nome, email, tipo }` com validade de 7 dias
3. O frontend armazena o token no `localStorage`
4. Nas requisições protegidas, o token é enviado no header: `Authorization: Bearer <token>`
5. O `authMiddleware` valida o token antes de processar a requisição

---

## 4. Modelo de Banco de Dados

### 4.1 Diagrama de Entidades (resumido)

```
Tb_Usuarios ──< Tb_Carrinho ──< Tb_Itens_Carrinho >── Tb_Produtos
     │                │                                     │
     │                └──< Tb_Pedidos                       │
     │                         │                            │
     └──< Tb_Favoritos >────────│────────────────────────────┘
     │                         │
     └──< Tb_Comentarios >──────┘
                                │
                        Tb_Produto_Imagens
                        Tb_Categorias
                        Tb_Formas_Pagamento
```

### 4.2 Tabelas Principais

**Tb_Usuarios** — Cadastro de clientes e administradores
```sql
Id, Nome, Email, Senha(hash), Telefone, Genero,
Rua, Numero, Bairro, Tipo (Cliente | Admin)
```

**Tb_Produtos** — Catálogo de produtos
```sql
Id, Nome, Descricao, Preco, Tb_Categoria_Id
```

**Tb_Pedidos** — Registro de compras finalizadas
```sql
Id, Tb_Usuarios_Id, Tb_Carrinho_Id,
Tb_Forma_Pagamento_Id, Total, Status, Data_Pedido
```

**Status do pedido:** `pendente → preparando → saiu para entrega → entregue`

---

## 5. Páginas do Frontend

| Página | Arquivo | Descrição |
|---|---|---|
| Início | `index.html` | Hero, categorias em destaque, produtos recentes |
| Cardápio | `cardapio.html` | Listagem com filtros por categoria e busca |
| Carrinho | `carrinho.html` | Resumo dos itens e checkout |
| Login/Cadastro | `login.html` | Formulários de autenticação |
| Perfil | `perfil.html` | Dados pessoais, endereço, histórico de pedidos |
| Sobre | `sobre.html` | História da confeiteira, missão, valores |
| Admin | `admin.html` | Painel de gestão de produtos e pedidos |

---

## 6. Instruções de Instalação Passo a Passo

### Pré-requisitos

- Node.js v18+ instalado ([nodejs.org](https://nodejs.org))
- SQL Server instalado e em execução
- Git instalado

### Passo 1 — Clonar o repositório

```bash
git clone https://github.com/SEU_USUARIO/confeitaria-gomes.git
cd confeitaria-gomes
```

### Passo 2 — Instalar dependências Node

```bash
npm install
```

### Passo 3 — Criar banco de dados

Execute o script SQL (disponível em `/database/schema.sql`) no SQL Server Management Studio ou via `sqlcmd`:

```bash
sqlcmd -S localhost -U sa -P sua_senha -i database/schema.sql
```

### Passo 4 — Configurar variáveis de ambiente

```bash
cp .env.example .env
```

Edite o `.env` com os dados do seu SQL Server.

**Atenção:** o arquivo `db.js` está pré-configurado para conectar em `localhost` na porta `53483`. Se seu SQL Server usar outra porta, ajuste diretamente em `db.js`.

### Passo 5 — Executar a aplicação

```bash
# Desenvolvimento (com hot-reload)
npm run dev

# Produção
npm start
```

### Passo 6 — Acessar

Abra o navegador em: **http://localhost:3000**

### Criar usuário administrador

Execute no SQL Server:

```sql
-- Substitua os valores pelos dados desejados
INSERT INTO Tb_Usuarios (Nome, Email, Senha, Telefone, Tipo)
VALUES ('Admin', 'admin@confeitaria.com', '<hash_bcrypt>', '(13) 00000-0000', 'Admin');
```

Para gerar o hash da senha, use o script Node:

```javascript
const bcrypt = require('bcryptjs');
bcrypt.hash('SuaSenha@123', 12).then(h => console.log(h));
```

---

## 7. Configuração de Variáveis de Ambiente

| Variável | Obrigatório | Descrição | Exemplo |
|---|---|---|---|
| `PORT` | Não | Porta do servidor | `3000` |
| `NODE_ENV` | Não | Ambiente de execução | `development` |
| `JWT_SECRET` | **Sim** | Chave para assinar tokens | `chave_aleatoria_longa` |
| `JWT_EXPIRES_IN` | Não | Validade do token | `7d` |
| `DB_DATABASE` | **Sim** | Nome do banco de dados | `ConfeitariaGomes` |
| `UPLOAD_DIR` | Não | Diretório de uploads | `uploads` |
| `MAX_FILE_SIZE` | Não | Limite de upload em bytes | `5242880` |

---

## 8. Segurança

- **Senhas:** armazenadas com hash bcrypt (salt rounds = 12)
- **Autenticação:** tokens JWT com expiração de 7 dias
- **Autorização:** middleware verifica tipo do usuário para rotas admin
- **Upload:** aceita apenas imagens JPG, PNG e WEBP, limitado a 5MB
- **Credenciais:** nunca expostas no repositório (uso de `.env`)

---

## 9. Dependências do `package.json`

```json
{
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.0.3",
    "express": "^4.18.2",
    "jsonwebtoken": "^9.0.0",
    "mssql": "^10.0.1",
    "multer": "^1.4.5-lts.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}
```
