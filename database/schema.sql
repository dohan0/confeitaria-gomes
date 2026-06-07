-- ============================================
--   schema.sql — Banco de Dados Confeitaria Gomes
--   Execute no SQL Server Management Studio
-- ============================================

-- Cria o banco de dados
CREATE DATABASE ConfeitariaGomes;
GO

USE ConfeitariaGomes;
GO

-- ── TABELAS ────────────────────────────────

CREATE TABLE [dbo].[Tb_Usuarios] (
  [Id]       INT IDENTITY(1,1) NOT NULL,
  [Nome]     VARCHAR(70)  NOT NULL,
  [Telefone] VARCHAR(20)  NOT NULL DEFAULT (''),
  [Rua]      VARCHAR(100) NOT NULL DEFAULT (''),
  [Numero]   VARCHAR(10)  NOT NULL DEFAULT (''),
  [Bairro]   VARCHAR(100) NOT NULL DEFAULT (''),
  [Email]    VARCHAR(80)  NOT NULL,
  [Senha]    VARCHAR(100) NOT NULL,
  [Genero]   VARCHAR(20)  NOT NULL DEFAULT (''),
  [Tipo]     VARCHAR(20)  NOT NULL DEFAULT ('Cliente'),
  PRIMARY KEY CLUSTERED ([Id] ASC),
  CONSTRAINT [UQ_Usuarios_Email] UNIQUE ([Email]),
  CONSTRAINT [CK_Usuarios_Tipo] CHECK ([Tipo] = 'Admin' OR [Tipo] = 'Cliente')
);
GO

CREATE TABLE [dbo].[Tb_Categoria] (
  [Id]   INT IDENTITY(1,1) NOT NULL,
  [Nome] VARCHAR(30) NOT NULL,
  PRIMARY KEY CLUSTERED ([Id] ASC)
);
GO

CREATE TABLE [dbo].[Tb_Produtos] (
  [Id]             INT IDENTITY(1,1) NOT NULL,
  [Tb_Categoria_Id] INT NOT NULL,
  [Nome]           VARCHAR(50)      NOT NULL,
  [Descricao]      VARCHAR(150)     NOT NULL,
  [Preco]          DECIMAL(10,2)    NOT NULL,
  [Disponivel]     BIT              NOT NULL DEFAULT (1),
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Categoria_Id]) REFERENCES [dbo].[Tb_Categoria] ([Id])
);
GO

CREATE TABLE [dbo].[Tb_Produto_Imagens] (
  [Id]            INT IDENTITY(1,1) NOT NULL,
  [Tb_Produtos_Id] INT NOT NULL,
  [Url_Imagem]    VARCHAR(250) NOT NULL,
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Produtos_Id]) REFERENCES [dbo].[Tb_Produtos] ([Id])
);
GO

CREATE TABLE [dbo].[Tb_Forma_Pagamentos] (
  [Id]   INT IDENTITY(1,1) NOT NULL,
  [Nome] VARCHAR(40) NOT NULL,
  PRIMARY KEY CLUSTERED ([Id] ASC)
);
GO

CREATE TABLE [dbo].[Tb_Carrinho] (
  [Id]             INT IDENTITY(1,1) NOT NULL,
  [Tb_Usuarios_Id] INT NOT NULL,
  [Data_Criacao]   DATETIME NOT NULL DEFAULT (GETDATE()),
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Usuarios_Id]) REFERENCES [dbo].[Tb_Usuarios] ([Id])
);
GO

CREATE TABLE [dbo].[Tb_Itens_Carrinho] (
  [Id]             INT IDENTITY(1,1) NOT NULL,
  [Tb_Produtos_Id] INT NOT NULL,
  [Tb_Carrinho_Id] INT NOT NULL,
  [Quantidade]     INT NOT NULL DEFAULT (1),
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Produtos_Id]) REFERENCES [dbo].[Tb_Produtos] ([Id]),
  FOREIGN KEY ([Tb_Carrinho_Id]) REFERENCES [dbo].[Tb_Carrinho] ([Id])
);
GO

CREATE TABLE [dbo].[Tb_Pedidos] (
  [Id]                   INT IDENTITY(1,1) NOT NULL,
  [Tb_Forma_Pagamentos_Id] INT NOT NULL,
  [Tb_Usuarios_Id]       INT NOT NULL,
  [Data_Pedido]          DATETIME      NOT NULL DEFAULT (GETDATE()),
  [Data_Entrega]         DATETIME      NOT NULL,
  [Valor_Total]          DECIMAL(10,2) NOT NULL,
  [Status_Pedido]        VARCHAR(30)   NOT NULL DEFAULT ('pendente'),
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Forma_Pagamentos_Id]) REFERENCES [dbo].[Tb_Forma_Pagamentos] ([Id]),
  FOREIGN KEY ([Tb_Usuarios_Id])         REFERENCES [dbo].[Tb_Usuarios] ([Id])
);
GO

CREATE TABLE [dbo].[Tb_Itens_Pedidos] (
  [Id]             INT IDENTITY(1,1) NOT NULL,
  [Tb_Produtos_Id] INT NOT NULL,
  [Tb_Pedidos_Id]  INT NOT NULL,
  [Quantidade]     INT           NOT NULL,
  [Preco_Unitario] DECIMAL(10,2) NOT NULL,
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Produtos_Id]) REFERENCES [dbo].[Tb_Produtos] ([Id]),
  FOREIGN KEY ([Tb_Pedidos_Id])  REFERENCES [dbo].[Tb_Pedidos]  ([Id])
);
GO

CREATE TABLE [dbo].[Tb_Favoritos] (
  [Id]             INT IDENTITY(1,1) NOT NULL,
  [Tb_Produtos_Id] INT NOT NULL,
  [Tb_Usuarios_Id] INT NOT NULL,
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Produtos_Id]) REFERENCES [dbo].[Tb_Produtos] ([Id]),
  FOREIGN KEY ([Tb_Usuarios_Id]) REFERENCES [dbo].[Tb_Usuarios] ([Id])
);
GO

CREATE TABLE [dbo].[Tb_Comentarios] (
  [Id]              INT IDENTITY(1,1) NOT NULL,
  [Tb_Produtos_Id]  INT NOT NULL,
  [Tb_Usuarios_Id]  INT NOT NULL,
  [Comentario]      VARCHAR(300) NOT NULL,
  [Nota]            INT NOT NULL,
  [Data_Comentario] DATETIME NOT NULL DEFAULT (GETDATE()),
  PRIMARY KEY CLUSTERED ([Id] ASC),
  FOREIGN KEY ([Tb_Produtos_Id]) REFERENCES [dbo].[Tb_Produtos] ([Id]),
  FOREIGN KEY ([Tb_Usuarios_Id]) REFERENCES [dbo].[Tb_Usuarios] ([Id]),
  CONSTRAINT [CK_Comentarios_Nota] CHECK ([Nota] >= 1 AND [Nota] <= 5)
);
GO

-- ── DADOS INICIAIS ─────────────────────────

-- Categorias
SET IDENTITY_INSERT [dbo].[Tb_Categoria] ON;
INSERT INTO [dbo].[Tb_Categoria] ([Id], [Nome]) VALUES (1, N'Pães'), (2, N'Roscas'), (3, N'Bolos');
SET IDENTITY_INSERT [dbo].[Tb_Categoria] OFF;
GO

-- Formas de pagamento
SET IDENTITY_INSERT [dbo].[Tb_Forma_Pagamentos] ON;
INSERT INTO [dbo].[Tb_Forma_Pagamentos] ([Id], [Nome])
VALUES (1, N'Pix'), (2, N'Cartão Crédito'), (3, N'Cartão Débito'), (4, N'Dinheiro');
SET IDENTITY_INSERT [dbo].[Tb_Forma_Pagamentos] OFF;
GO

-- Produtos
SET IDENTITY_INSERT [dbo].[Tb_Produtos] ON;
INSERT INTO [dbo].[Tb_Produtos] ([Id], [Tb_Categoria_Id], [Nome], [Descricao], [Preco], [Disponivel])
VALUES
  (1, 1, N'Pão de Forma',        N'Pão caseiro artesanal',   15.00, 1),
  (2, 2, N'Rosca de Chocolate',  N'Rosca doce recheada',     25.00, 1),
  (3, 2, N'Rosca de Coco',       N'Rosca doce sabor coco',   25.00, 1),
  (4, 3, N'Bolo de Aniversário', N'Preço por kilo',          70.00, 1);
SET IDENTITY_INSERT [dbo].[Tb_Produtos] OFF;
GO

-- Imagens dos produtos
SET IDENTITY_INSERT [dbo].[Tb_Produto_Imagens] ON;
INSERT INTO [dbo].[Tb_Produto_Imagens] ([Id], [Tb_Produtos_Id], [Url_Imagem])
VALUES (1, 1, N'/img/pao.jpg'), (2, 2, N'/img/rosca_chocolate.jpg'),
       (3, 3, N'/img/rosca_coco.jpg'), (4, 4, N'/img/bolo_aniversario.jpg');
SET IDENTITY_INSERT [dbo].[Tb_Produto_Imagens] OFF;
GO

-- Usuário administrador (senha: admin123)
SET IDENTITY_INSERT [dbo].[Tb_Usuarios] ON;
INSERT INTO [dbo].[Tb_Usuarios] ([Id],[Nome],[Telefone],[Rua],[Numero],[Bairro],[Email],[Senha],[Genero],[Tipo])
VALUES (13, N'Administrador', N'(13) 00000-0000', N'', N'', N'', N'admin@gmail.com',
        N'$2a$12$PYHQpNIpHzB8MJK6uL15UOoipmPsOe4ton3Xa3ATQVyC2XQIlaIri', N'', N'Admin');
SET IDENTITY_INSERT [dbo].[Tb_Usuarios] OFF;
GO
