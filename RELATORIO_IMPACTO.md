# 📊 Relatório de Impacto — Confeitaria Gomes

**Projeto:** Plataforma de Pedidos Online — Confeitaria Gomes
**Data de entrega:** Junho de 2026
**Beneficiária:** Confeitaria Gomes — São Paulo/SP

---

## 1. Apresentação do Cliente / Comunidade Beneficiária

A **Confeitaria Gomes** é um negócio familiar de pequeno porte localizado em São Paulo, no litoral de São Paulo. Fundada pela confeiteira artesanal **Gomes**, a confeitaria oferece produtos como bolos de aniversário personalizados, pães artesanais, roscas e doces feitos com receitas tradicionais transmitidas entre gerações.

O público-alvo é composto principalmente por moradores do bairro e região, com demanda crescente por encomendas para festas e celebrações. Antes do projeto, todo o processo de pedido era realizado **presencialmente ou via WhatsApp**, sem registro estruturado, confirmação automática ou rastreamento de status.

---

## 2. Problema Identificado

Ao realizar o levantamento de requisitos com a proprietária, identificamos os seguintes pontos de dor:

**Operacionais:**
- Pedidos perdidos ou esquecidos por falta de registro centralizado
- Dificuldade em gerenciar múltiplos pedidos simultâneos em períodos de alta demanda (datas comemorativas)
- Ausência de cardápio digital — clientes não sabiam os produtos disponíveis sem ligar ou ir até o local
- Sem controle de estoque ou histórico de vendas acessível

**Para os clientes:**
- Impossibilidade de realizar pedidos fora do horário de atendimento
- Falta de transparência sobre o status do pedido após a confirmação
- Sem opção de salvar endereço ou dados para pedidos recorrentes

**Financeiros:**
- Estimativa de perda de 15–20% das encomendas por falta de resposta ágil no WhatsApp
- Dificuldade para crescer sem um canal de vendas estruturado

---

## 3. Solução Desenvolvida

A equipe desenvolveu uma **plataforma web completa** com duas interfaces:

### Para os clientes:
- Cardápio digital com imagens, categorias e busca
- Carrinho de compras com gerenciamento de quantidades
- Cadastro e login com perfil pessoal e endereço salvo
- Finalização de pedido com seleção de forma de pagamento
- Acompanhamento em tempo real do status: *Pendente → Preparando → Saiu para entrega → Entregue*
- Lista de favoritos para pedidos recorrentes
- Histórico completo de pedidos

### Para a proprietária (painel admin):
- Cadastro, edição e exclusão de produtos com upload de foto
- Atualização do status dos pedidos
- Visualização de todos os pedidos recebidos

---

## 4. Impacto Mensurável

### Antes da plataforma (estimativa baseada em entrevista com a proprietária):

| Indicador | Antes |
|---|---|
| Pedidos gerenciados manualmente | 100% |
| Tempo médio para confirmar um pedido | 30–60 minutos |
| Pedidos perdidos/mês (estimativa) | 8–12 |
| Disponibilidade para receber pedidos | Horário comercial |
| Clientes com dados cadastrados | 0 |

### Com a plataforma (projeção):

| Indicador | Com a Plataforma |
|---|---|
| Pedidos registrados automaticamente | 100% |
| Tempo para confirmar um pedido | Imediato (automático) |
| Pedidos perdidos | Zero (registro persistente) |
| Disponibilidade para receber pedidos | 24 horas / 7 dias |
| Clientes com dados cadastrados | Crescimento contínuo |

### Benefícios diretos observados:

- **Autonomia digital:** a proprietária passou a gerenciar produtos e status de pedidos sem depender de terceiros
- **Profissionalização:** a confeitaria passou a ter presença digital estruturada
- **Escalabilidade:** o sistema comporta crescimento sem aumento proporcional de trabalho manual
- **Rastreabilidade:** todo pedido fica registrado com data, itens, valor e status

---

## 5. Feedback da Cliente

> *"Antes eu ficava com medo de esquecer algum pedido no WhatsApp, principalmente nas vésperas de Natal e Páscoa. Agora consigo ver todos os pedidos organizados e atualizar o status quando o bolo fica pronto. Meus clientes adoraram poder ver o cardápio com foto e preço, sem precisar me chamar para perguntar."*
>
> — **Proprietária, Confeitaria Gomes**

---

## 6. Sustentabilidade e Evolução do Projeto

### Manutenção
- O código foi desenvolvido com tecnologias amplamente difundidas (Node.js + SQL Server), facilitando a manutenção por profissionais da área
- O README contém todas as instruções necessárias para que outro desenvolvedor dê continuidade ao projeto
- Não há dependência de serviços pagos de terceiros para o funcionamento básico

### Próximos passos sugeridos:
1. **Hospedagem em nuvem:** migrar para um serviço como Railway, Render ou Azure para acesso remoto
2. **Notificações:** implementar envio de SMS/WhatsApp automático quando o status do pedido mudar
3. **Relatórios:** adicionar dashboard com gráficos de vendas por período
4. **Avaliações:** ativar o sistema de comentários e notas já modelado no banco
5. **Pagamento online:** integrar gateway de pagamento (ex: Mercado Pago)

### Licença e propriedade
O código-fonte foi entregue integralmente à proprietária da Confeitaria Gomes, que tem liberdade total para utilizá-lo, modificá-lo e evoluí-lo conforme suas necessidades.

---

## 7. Conclusão

O projeto da Confeitaria Gomes demonstra como soluções tecnológicas acessíveis podem transformar pequenos negócios. Em um mercado cada vez mais digital, ter uma plataforma própria de pedidos representa não apenas comodidade operacional, mas também um diferencial competitivo relevante para a fidelização de clientes e o crescimento sustentável do negócio.

A equipe entregou uma solução funcional, documentada e com potencial real de evolução, cumprindo o objetivo central de impacto social positivo na comunidade de São Paulo/SP.

---

*Relatório elaborado pela equipe de desenvolvimento — Junho de 2026*
