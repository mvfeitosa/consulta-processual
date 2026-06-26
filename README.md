# Consulta Processual — MVP

Web app simples pra consultar a situação de um processo judicial brasileiro pelo número único CNJ, usando a API Pública do DataJud (CNJ).

## Escopo do MVP (decisão registrada)

- ✅ Consulta por **número do processo**
- ❌ Consulta por CPF/CNPJ/nome — não suportado nesta fase (DataJud não indexa CPF/CNPJ por LGPD; busca por nome exigiria varrer 91 endpoints). Ver `CLAUDE.md` para detalhes.
- O tribunal é selecionado manualmente em um dropdown (89 tribunais), não inferido automaticamente do número.

## Stack

- **Backend**: Node.js + Express (proxy simples pra API do DataJud, normaliza a resposta)
- **Frontend**: HTML + CSS + JS puro (sem framework — suficiente pro MVP)

## Como rodar

### 1. Obter a API key do DataJud

Acesse https://datajud-wiki.cnj.jus.br/api-publica/acesso/ e copie a chave pública vigente (o CNJ pode trocá-la sem aviso).

### 2. Configurar o backend

```bash
cd backend
cp .env.example .env
# edite o .env e cole a API key em DATAJUD_API_KEY
npm install
npm start
```

Servidor sobe em `http://localhost:3001`.

### 3. Abrir o frontend

Basta abrir `frontend/index.html` no navegador (ou servir com qualquer servidor estático, ex: `npx serve frontend`).

### 4. Testar

Use um número de processo real, no formato `0000000-00.0000.0.00.0000`, e selecione o tribunal correspondente.

## Estrutura

```
judicial-app/
  CLAUDE.md                  ← persona Tech Lead + decisões de escopo do projeto
  .claude/agents/
    frontend-dev.md
    backend-dev.md
  backend/
    server.js                ← proxy pra API DataJud
    src/tribunais.js         ← lista de aliases de tribunais
    .env.example
  frontend/
    index.html
    style.css
    app.js
```

## Próximos passos sugeridos (decisão do Business Owner)

- Cache de consultas (evitar bater na API DataJud repetidamente pro mesmo processo)
- Histórico de consultas do usuário
- Avaliar API paga (Escavador/Judit.io) se quiser cobrir busca por CPF/CNPJ/nome
- Deploy (ex: backend em Render/Railway, frontend em Vercel/Netlify)
