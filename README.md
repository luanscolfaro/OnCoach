# OnCoach 🏋️‍♂️

OnCoach é uma aplicação web que conecta **personal trainers** e **alunos**, permitindo criação de treinos, planejamento semanal e acompanhamento de evolução.  
O foco do projeto é servir como portfólio profissional, com arquitetura organizada, integração front/back e regras de negócio reais.

---

## ✨ Principais funcionalidades

### Conta e rede
- Cadastro e login com autenticação **JWT**
- Dois perfis: **Personal** e **Aluno**
- Vinculação do aluno à rede do personal (convite/código)

### Treinos e acompanhamento
- Personal cria treinos e envia para alunos de forma individual
- Planejamento de treino semanal
- Aluno registra execução/conclusão dos exercícios
- Acompanhamento de evolução e registros por aluno

### Comunicação
- Chat entre personal e aluno (em evolução, com WebSocket em andamento)

---

## 🧱 Stack

**Backend**
- Django
- Django REST Framework
- SimpleJWT
- MySQL

**Frontend**
- React
- Vite
- TailwindCSS

---

## 📁 Estrutura do repositório

