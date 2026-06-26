// Lista de tribunais disponíveis na API Pública do DataJud (CNJ).
// Os aliases seguem o padrão documentado: https://datajud-wiki.cnj.jus.br/api-publica/
// Geramos a maior parte programaticamente (padrão mecânico tjXX / trtN / trfN / tre-XX)
// em vez de digitar 90+ entradas manualmente, reduzindo risco de erro de digitação.

const ESTADOS = [
  ["ac", "Acre"], ["al", "Alagoas"], ["am", "Amazonas"], ["ap", "Amapá"],
  ["ba", "Bahia"], ["ce", "Ceará"], ["es", "Espírito Santo"], ["go", "Goiás"],
  ["ma", "Maranhão"], ["mg", "Minas Gerais"], ["ms", "Mato Grosso do Sul"],
  ["mt", "Mato Grosso"], ["pa", "Pará"], ["pb", "Paraíba"], ["pe", "Pernambuco"],
  ["pi", "Piauí"], ["pr", "Paraná"], ["rj", "Rio de Janeiro"], ["rn", "Rio Grande do Norte"],
  ["ro", "Rondônia"], ["rr", "Roraima"], ["rs", "Rio Grande do Sul"], ["sc", "Santa Catarina"],
  ["se", "Sergipe"], ["sp", "São Paulo"], ["to", "Tocantins"],
];

function buildTribunais() {
  const grupos = [];

  // Tribunais Superiores
  grupos.push({
    categoria: "Tribunais Superiores",
    tribunais: [
      { alias: "stf", nome: "Supremo Tribunal Federal" },
      { alias: "stj", nome: "Superior Tribunal de Justiça" },
      { alias: "tst", nome: "Tribunal Superior do Trabalho" },
      { alias: "tse", nome: "Tribunal Superior Eleitoral" },
      { alias: "stm", nome: "Superior Tribunal Militar" },
    ],
  });

  // Tribunais Regionais Federais (1 a 6)
  grupos.push({
    categoria: "Justiça Federal (TRF)",
    tribunais: Array.from({ length: 6 }, (_, i) => ({
      alias: `trf${i + 1}`,
      nome: `TRF da ${i + 1}ª Região`,
    })),
  });

  // Tribunais Regionais do Trabalho (1 a 24)
  grupos.push({
    categoria: "Justiça do Trabalho (TRT)",
    tribunais: Array.from({ length: 24 }, (_, i) => ({
      alias: `trt${i + 1}`,
      nome: `TRT da ${i + 1}ª Região`,
    })),
  });

  // Tribunais de Justiça Estaduais (TJ + UF). DF é caso especial: alias "tjdft".
  grupos.push({
    categoria: "Justiça Estadual (TJ)",
    tribunais: [
      ...ESTADOS.map(([uf, nome]) => ({ alias: `tj${uf}`, nome: `TJ ${nome}` })),
      { alias: "tjdft", nome: "TJ do Distrito Federal e Territórios" },
    ].sort((a, b) => a.nome.localeCompare(b.nome)),
  });

  // Tribunais Regionais Eleitorais (TRE + UF, incluindo DF)
  grupos.push({
    categoria: "Justiça Eleitoral (TRE)",
    tribunais: [
      ...ESTADOS.map(([uf, nome]) => ({ alias: `tre-${uf}`, nome: `TRE ${nome}` })),
      { alias: "tre-df", nome: "TRE do Distrito Federal" },
    ].sort((a, b) => a.nome.localeCompare(b.nome)),
  });

  return grupos;
}

const TRIBUNAIS = buildTribunais();

function isValidAlias(alias) {
  return TRIBUNAIS.some((g) => g.tribunais.some((t) => t.alias === alias));
}

module.exports = { TRIBUNAIS, isValidAlias };
