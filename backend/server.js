require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { TRIBUNAIS, isValidAlias } = require("./src/tribunais");

const app = express();
app.use(cors());
app.use(express.static("../frontend"));

const DATAJUD_BASE = "https://api-publica.datajud.cnj.jus.br";
const API_KEY = process.env.DATAJUD_API_KEY;

// GET /health — verifica se o servidor está de pé
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// GET /api/tribunais — lista de tribunais disponíveis, pro frontend montar o dropdown
app.get("/api/tribunais", (req, res) => {
  res.json(TRIBUNAIS);
});

// GET /api/consulta?numero=...&tribunal=...
app.get("/api/consulta", async (req, res) => {
  const { numero, tribunal } = req.query;

  if (!numero || !tribunal) {
    return res.status(400).json({ erro: "Parâmetros 'numero' e 'tribunal' são obrigatórios." });
  }

  if (!isValidAlias(tribunal)) {
    return res.status(400).json({ erro: "Tribunal inválido." });
  }

  const numeroLimpo = numero.replace(/\D/g, "");
  if (numeroLimpo.length !== 20) {
    return res.status(400).json({
      erro: `Número de processo deve ter 20 dígitos (formato CNJ). Recebido: ${numeroLimpo.length} dígitos.`,
    });
  }

  if (!API_KEY) {
    return res.status(500).json({
      erro: "API key do DataJud não configurada no servidor. Defina DATAJUD_API_KEY no .env.",
    });
  }

  const url = `${DATAJUD_BASE}/api_publica_${tribunal}/_search`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `APIKey ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: { match: { numeroProcesso: numeroLimpo } },
      }),
    });

    if (!response.ok) {
      const texto = await response.text();
      return res.status(response.status).json({
        erro: `DataJud retornou erro ${response.status}.`,
        detalhe: texto,
      });
    }

    const data = await response.json();
    const hits = data.hits?.hits || [];

    if (hits.length === 0) {
      return res.status(404).json({ erro: "Processo não encontrado neste tribunal." });
    }

    // Normaliza o retorno pro frontend não precisar conhecer a estrutura do Elasticsearch
    const processos = hits.map((h) => {
      const s = h._source;
      return {
        numeroProcesso: s.numeroProcesso,
        classe: s.classe?.nome,
        tribunal: s.tribunal,
        grau: s.grau,
        dataAjuizamento: s.dataAjuizamento,
        orgaoJulgador: s.orgaoJulgador?.nome,
        assuntos: (s.assuntos || []).map((a) => a.nome),
        movimentos: (s.movimentos || [])
          .map((m) => ({ data: m.dataHora, nome: m.nome }))
          .sort((a, b) => new Date(b.data) - new Date(a.data)),
      };
    });

    res.json({ processos });
  } catch (err) {
    res.status(502).json({ erro: "Falha ao consultar o DataJud.", detalhe: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
