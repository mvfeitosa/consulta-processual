const API_BASE = "http://localhost:3001";

const form = document.getElementById("form-consulta");
const numeroInput = document.getElementById("numero");
const tribunalSelect = document.getElementById("tribunal");
const btnConsultar = document.getElementById("btn-consultar");
const btnLimpar = document.getElementById("btn-limpar");
const resultadoEl = document.getElementById("resultado");
const erroEl = document.getElementById("erro");
const favoritosListaEl = document.getElementById("favoritos-lista");
const favoritosVazioEl = document.getElementById("favoritos-vazio");
const resultadoAcoesEl = document.getElementById("resultado-acoes");
const btnFavorito = document.getElementById("btn-favorito");

const FAVORITOS_KEY = "consultaProcessual.favoritos";

// Máscara simples de número de processo: 0000000-00.0000.0.00.0000
numeroInput.addEventListener("input", (e) => {
  let v = e.target.value.replace(/\D/g, "").slice(0, 20);
  let masked = v;
  if (v.length > 7) masked = `${v.slice(0, 7)}-${v.slice(7)}`;
  if (v.length > 9) masked = `${masked.slice(0, 10)}.${masked.slice(10)}`;
  if (v.length > 13) masked = `${masked.slice(0, 15)}.${masked.slice(15)}`;
  if (v.length > 14) masked = `${masked.slice(0, 17)}.${masked.slice(17)}`;
  if (v.length > 16) masked = `${masked.slice(0, 20)}.${masked.slice(20)}`;
  e.target.value = masked;
});

async function carregarTribunais() {
  try {
    const resp = await fetch(`${API_BASE}/api/tribunais`);
    const grupos = await resp.json();

    tribunalSelect.innerHTML = '<option value="" disabled selected>Selecione o tribunal</option>';

    grupos.forEach((grupo) => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = grupo.categoria;
      grupo.tribunais.forEach((t) => {
        const option = document.createElement("option");
        option.value = t.alias;
        option.textContent = t.nome;
        optgroup.appendChild(option);
      });
      tribunalSelect.appendChild(optgroup);
    });
  } catch (err) {
    tribunalSelect.innerHTML = '<option value="" disabled selected>Erro ao carregar tribunais</option>';
  }
}

function formatarData(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString("pt-BR");
}

function renderizarResultado(processos) {
  resultadoEl.innerHTML = "";
  processos.forEach((p) => {
    const card = document.createElement("div");
    card.className = "processo-card";
    card.innerHTML = `
      <h2>${p.numeroProcesso}</h2>
      <div class="meta-grid">
        <div class="meta-item">
          <div class="rotulo">Classe</div>
          <div class="valor">${p.classe || "—"}</div>
        </div>
        <div class="meta-item">
          <div class="rotulo">Órgão julgador</div>
          <div class="valor">${p.orgaoJulgador || "—"}</div>
        </div>
        <div class="meta-item">
          <div class="rotulo">Grau</div>
          <div class="valor">${p.grau || "—"}</div>
        </div>
        <div class="meta-item">
          <div class="rotulo">Data de ajuizamento</div>
          <div class="valor">${formatarData(p.dataAjuizamento)}</div>
        </div>
        <div class="meta-item">
          <div class="rotulo">Assuntos</div>
          <div class="valor">${(p.assuntos || []).join(", ") || "—"}</div>
        </div>
      </div>
      <div class="movimentos">
        <h3>Movimentações (${p.movimentos?.length || 0})</h3>
        ${(p.movimentos || [])
          .map(
            (m) => `
          <div class="movimento-item">
            <span class="data">${formatarData(m.data)}</span>
            <span>${m.nome}</span>
          </div>`
          )
          .join("") || "<p>Nenhuma movimentação encontrada.</p>"}
      </div>
    `;
    resultadoEl.appendChild(card);
  });
  resultadoEl.hidden = false;
}

function mostrarErro(mensagem) {
  erroEl.textContent = mensagem;
  erroEl.hidden = false;
}

// --- Favoritos (localStorage) ---

function lerFavoritos() {
  try {
    const salvos = JSON.parse(localStorage.getItem(FAVORITOS_KEY));
    return Array.isArray(salvos) ? salvos : [];
  } catch (err) {
    return [];
  }
}

function salvarFavoritos(favoritos) {
  localStorage.setItem(FAVORITOS_KEY, JSON.stringify(favoritos));
}

function encontrarIndiceFavorito(numero, tribunalAlias) {
  return lerFavoritos().findIndex(
    (f) => f.numero === numero && f.tribunalAlias === tribunalAlias
  );
}

function atualizarBotaoFavorito(numero, tribunalAlias) {
  const jaSalvo = encontrarIndiceFavorito(numero, tribunalAlias) !== -1;
  btnFavorito.textContent = jaSalvo ? "★ Remover dos favoritos" : "☆ Salvar nos favoritos";
  btnFavorito.classList.toggle("favoritado", jaSalvo);
}

function renderizarFavoritos() {
  const favoritos = lerFavoritos();
  favoritosListaEl.innerHTML = "";

  if (favoritos.length === 0) {
    favoritosVazioEl.hidden = false;
    favoritosListaEl.hidden = true;
    return;
  }

  favoritosVazioEl.hidden = true;
  favoritosListaEl.hidden = false;

  favoritos.forEach((f) => {
    const item = document.createElement("li");
    item.className = "favorito-item";
    item.innerHTML = `
      <button type="button" class="favorito-consultar">
        <span class="favorito-tribunal">${f.tribunalNome}</span>
        <span class="favorito-numero">${f.numero}</span>
      </button>
      <button type="button" class="favorito-remover" aria-label="Remover favorito ${f.numero} (${f.tribunalNome})">🗑</button>
    `;

    item.querySelector(".favorito-consultar").addEventListener("click", () => {
      numeroInput.value = f.numero;
      tribunalSelect.value = f.tribunalAlias;
      consultarProcesso();
    });

    item.querySelector(".favorito-remover").addEventListener("click", () => {
      const atualizados = lerFavoritos().filter(
        (fv) => !(fv.numero === f.numero && fv.tribunalAlias === f.tribunalAlias)
      );
      salvarFavoritos(atualizados);
      renderizarFavoritos();
      atualizarBotaoFavorito(numeroInput.value, tribunalSelect.value);
    });

    favoritosListaEl.appendChild(item);
  });
}

btnFavorito.addEventListener("click", () => {
  const numero = numeroInput.value;
  const tribunalAlias = tribunalSelect.value;
  const tribunalNome =
    tribunalSelect.options[tribunalSelect.selectedIndex]?.textContent || tribunalAlias;

  const favoritos = lerFavoritos();
  const index = encontrarIndiceFavorito(numero, tribunalAlias);

  if (index === -1) {
    favoritos.push({
      numero,
      tribunalAlias,
      tribunalNome,
      salvoEm: new Date().toISOString(),
    });
  } else {
    favoritos.splice(index, 1);
  }

  salvarFavoritos(favoritos);
  renderizarFavoritos();
  atualizarBotaoFavorito(numero, tribunalAlias);
});

btnLimpar.addEventListener("click", () => {
  numeroInput.value = "";
  tribunalSelect.selectedIndex = 0;
  resultadoEl.hidden = true;
  erroEl.hidden = true;
  resultadoAcoesEl.hidden = true;
  resultadoEl.innerHTML = "";
  erroEl.textContent = "";
  numeroInput.focus();
});

async function consultarProcesso() {
  resultadoEl.hidden = true;
  erroEl.hidden = true;
  resultadoAcoesEl.hidden = true;
  btnConsultar.disabled = true;
  btnConsultar.textContent = "Consultando...";

  const numero = numeroInput.value;
  const tribunalAlias = tribunalSelect.value;

  try {
    const params = new URLSearchParams({
      numero,
      tribunal: tribunalAlias,
    });
    const resp = await fetch(`${API_BASE}/api/consulta?${params}`);
    const data = await resp.json();

    if (!resp.ok) {
      mostrarErro(data.erro || "Erro ao consultar o processo.");
      return;
    }

    renderizarResultado(data.processos);
    atualizarBotaoFavorito(numero, tribunalAlias);
    resultadoAcoesEl.hidden = false;
  } catch (err) {
    mostrarErro("Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
  } finally {
    btnConsultar.disabled = false;
    btnConsultar.textContent = "Consultar";
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  consultarProcesso();
});

renderizarFavoritos();
carregarTribunais();
