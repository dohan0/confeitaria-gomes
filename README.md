# 🎂 Confeitaria Gomes — Plataforma de Pedidos Online

> Plataforma web completa para a Confeitaria Gomes, permitindo que clientes naveguem pelo cardápio, adicionem produtos ao carrinho e finalizem pedidos com autenticação segura.

---

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e Execução](#instalação-e-execução)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Rotas da API](#rotas-da-api)

---

## 📖 Sobre o Projeto

A **Confeitaria Gomes** é uma plataforma de e-commerce voltada para uma confeitaria artesanal localizada em São Paulo. O sistema permite que clientes realizem pedidos online de bolos, pães, roscas e outros produtos artesanais, com rastreamento de status de entrega em tempo real.

O projeto foi desenvolvido como solução tecnológica para digitalizar e automatizar o processo de vendas da confeitaria, substituindo o atendimento exclusivamente presencial e por WhatsApp.

---

## ✨ Funcionalidades

### Área do Cliente
- **Cardápio digital** com filtros por categoria e busca por nome
- **Carrinho de compras** com gerenciamento de quantidades
- **Autenticação segura** com cadastro e login (JWT)
- **Perfil do usuário** com atualização de dados e endereço
- **Histórico de pedidos** com acompanhamento de status
- **Lista de favoritos** para salvar produtos preferidos
- **Finalização de pedido** com seleção de forma de pagamento

### Área Administrativa
- **Painel admin** para gerenciamento de produtos
- **CRUD de produtos** com upload de imagens
- **Atualização de status** dos pedidos (pendente → preparando → saiu para entrega → entregue)

---

## 🛠️ Tecnologias Utilizadas

### Backend
| Tecnologia | Versão | Uso |
|---|---|---|
| Node.js | 18+ | Runtime JavaScript |
| Express.js | 4.18.2 | Framework HTTP |
| mssql | 10.0.1 | Driver SQL Server |
| bcryptjs | 2.4.3 | Hash de senhas |
| jsonwebtoken | 9.0.0 | Autenticação JWT |
| multer | 1.4.5 | Upload de imagens |
| dotenv | 16.0.3 | Variáveis de ambiente |
| cors | 2.8.5 | Cross-Origin Resource Sharing |

### Frontend
| Tecnologia | Uso |
|---|---|
| HTML5 / CSS3 | Estrutura e estilização |
| JavaScript (Vanilla) | Interatividade e chamadas à API |
| Google Fonts | Tipografia (Playfair Display, Cormorant Garamond, Raleway) |

### Banco de Dados
| Tecnologia | Uso |
|---|---|
| Microsoft SQL Server | Banco relacional principal |

---

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────┐
│                    NAVEGADOR                        │
│         (HTML + CSS + JavaScript Vanilla)           │
└────────────────────┬────────────────────────────────┘
                     │ HTTP REST (JSON)
┌────────────────────▼────────────────────────────────┐
│              SERVIDOR NODE.JS / EXPRESS             │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────┐│
│  │  /auth   │  │/produtos │  │/carrinho /pedidos  ││
│  │  /perfil │  │ (CRUD)   │  │/favoritos          ││
│  └──────────┘  └──────────┘  └────────────────────┘│
│  ┌───────────────────────────────────────────────┐  │
│  │         Middleware JWT (authMiddleware)        │  │
│  └───────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────┘
                     │ mssql driver
┌────────────────────▼────────────────────────────────┐
│           MICROSOFT SQL SERVER                      │
│  Tb_Usuarios · Tb_Produtos · Tb_Categoria           │
│  Tb_Carrinho · Tb_Itens_Carrinho · Tb_Pedidos       │
│  Tb_Itens_Pedidos · Tb_Produto_Imagens              │
│  Tb_Favoritos · Tb_Comentarios · Tb_Forma_Pagamentos│
└─────────────────────────────────────────────────────┘
```

---

## ⚙️ Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- [Microsoft SQL Server](https://www.microsoft.com/pt-br/sql-server) (Express Edition é suficiente)
- [SQL Server Management Studio (SSMS)](https://aka.ms/ssmsfullsetup) — recomendado

---

## 🚀 Instalação e Execução

### 1. Clone o repositório

```bash
git clone https://github.com/SEU_USUARIO/confeitaria-gomes.git
cd confeitaria-gomes
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure o banco de dados

Abra o **SQL Server Management Studio**, conecte ao seu servidor e execute o arquivo `database/schema.sql` completo. Ele irá:
- Criar o banco `ConfeitariaGomes`
- Criar todas as tabelas com relacionamentos
- Inserir os dados iniciais (categorias, formas de pagamento, produtos e usuário admin)

Ou execute via linha de comando:
```bash
sqlcmd -S localhost -U sa -P sua_senha -i database/schema.sql
```

### 4. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Edite o `.env` com os dados do seu SQL Server (servidor, porta, usuário e senha).

### 5. Ajuste a conexão com o banco

Abra o arquivo `db.js` e atualize as configurações de conexão para bater com o seu ambiente:

```javascript
const config = {
  server:   'localhost',   // seu servidor SQL
  port:     1433,          // porta padrão; ajuste se necessário
  database: 'ConfeitariaGomes',
  user:     'seu_usuario',
  password: 'sua_senha',
  ...
};
```

### 6. Execute a aplicação

```bash
# Modo desenvolvimento (com hot-reload)
npm run dev

# Modo produção
npm start
```

### 7. Acesse no navegador

```
http://localhost:3000
```

---

## 🔑 Credenciais de Acesso (Teste)

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | agua@gmail.com | 123456 |
| Cliente (criar novo) | — | Cadastre-se na plataforma |

---

## 🔧 Variáveis de Ambiente

Crie o arquivo `.env` a partir do `.env.example`:

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=sua_chave_secreta_aqui
JWT_EXPIRES_IN=7d
DB_DATABASE=ConfeitariaGomes
UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880
```

> ⚠️ Nunca suba o `.env` real para o repositório. Credenciais sensíveis devem ficar fora do Git.

---

## 📁 Estrutura de Pastas

```
confeitaria-gomes/
├── database/
│   └── schema.sql            # Script completo de criação do banco
├── frontend/                 # Interface do usuário (HTML/CSS/JS)
│   ├── index.html            # Página inicial
│   ├── cardapio.html         # Cardápio com filtros
│   ├── carrinho.html         # Carrinho de compras
│   ├── login.html            # Login e cadastro
│   ├── perfil.html           # Perfil do usuário
│   ├── sobre.html            # Sobre a confeiteira
│   ├── admin.html            # Painel administrativo
│   ├── css/
│   │   └── style.css         # Estilos globais
│   └── js/
│       ├── api.js            # Funções de chamada à API
│       ├── auth.js           # Controle de autenticação
│       ├── main.js           # Scripts da página inicial
│       ├── carrinho.js       # Scripts do carrinho
│       ├── perfil.js         # Scripts do perfil
│       └── admin.js          # Scripts do painel admin
├── routes/                   # Rotas da API REST
│   ├── auth.js               # Login, cadastro, perfil
│   ├── produtos.js           # CRUD de produtos
│   ├── carrinho.js           # Gerenciamento do carrinho
│   ├── pedidos.js            # Checkout e histórico
│   └── favoritos.js          # Lista de favoritos
├── middleware/
│   └── auth.js               # Middlewares JWT
├── img/                      # Imagens estáticas do site
├── uploads/                  # Imagens de produtos (gerado automaticamente)
├── db.js                     # Configuração e pool de conexão SQL Server
├── server.js                 # Ponto de entrada do servidor
├── package.json
├── .env.example              # Modelo de variáveis de ambiente
└── README.md
```

---

## 🔌 Rotas da API

### Autenticação
| Método | Rota | Descrição | Auth |
|---|---|---|---|
| POST | `/api/auth/cadastro` | Criar nova conta | ❌ |
| POST | `/api/auth/login` | Autenticar usuário | ❌ |
| GET | `/api/auth/perfil` | Obter dados do perfil | ✅ |
| PUT | `/api/auth/perfil` | Atualizar perfil | ✅ |

### Produtos
| Método | Rota | Descrição | Auth |
|---|---|---|---|
| GET | `/api/produtos` | Listar produtos (com filtros) | ❌ |
| GET | `/api/produtos/:id` | Detalhe do produto | ❌ |
| POST | `/api/produtos` | Criar produto | 👑 Admin |
| PUT | `/api/produtos/:id` | Editar produto | 👑 Admin |
| DELETE | `/api/produtos/:id` | Remover produto | 👑 Admin |

### Carrinho
| Método | Rota | Descrição | Auth |
|---|---|---|---|
| GET | `/api/carrinho` | Ver carrinho | ✅ |
| POST | `/api/carrinho/itens` | Adicionar item | ✅ |
| PUT | `/api/carrinho/itens/:id` | Atualizar quantidade | ✅ |
| DELETE | `/api/carrinho/itens/:id` | Remover item | ✅ |

### Pedidos
| Método | Rota | Descrição | Auth |
|---|---|---|---|
| POST | `/api/pedidos` | Finalizar pedido | ✅ |
| GET | `/api/pedidos` | Histórico de pedidos | ✅ |
| GET | `/api/pedidos/:id` | Detalhe do pedido | ✅ |
| PATCH | `/api/pedidos/:id/status` | Atualizar status | 👑 Admin |

### Favoritos
| Método | Rota | Descrição | Auth |
|---|---|---|---|
| GET | `/api/favoritos` | Listar favoritos | ✅ |
| POST | `/api/favoritos/:produtoId` | Adicionar favorito | ✅ |
| DELETE | `/api/favoritos/:produtoId` | Remover favorito | ✅ |

---

## 📄 Licença

Este projeto foi desenvolvido para fins acadêmicos e de impacto social, sem fins lucrativos.
