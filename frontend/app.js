const API_BASE = "http://localhost:3001";

const form = document.getElementById("form-consulta");
const numeroInput = document.getElementById("numero");
const tribunalSelect = document.getElementById("tribunal");
const btnConsultar = document.getElementById("btn-consultar");
const btnLimpar = document.getElementById("btn-limpar");
const resultadoEl = document.getElementById("resultado");
const erroEl = document.getElementById("erro");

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

btnLimpar.addEventListener("click", () => {
  numeroInput.value = "";
  tribunalSelect.selectedIndex = 0;
  resultadoEl.hidden = true;
  erroEl.hidden = true;
  resultadoEl.innerHTML = "";
  erroEl.textContent = "";
  numeroInput.focus();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  resultadoEl.hidden = true;
  erroEl.hidden = true;
  btnConsultar.disabled = true;
  btnConsultar.textContent = "Consultando...";

  try {
    const params = new URLSearchParams({
      numero: numeroInput.value,
      tribunal: tribunalSelect.value,
    });
    const resp = await fetch(`${API_BASE}/api/consulta?${params}`);
    const data = await resp.json();

    if (!resp.ok) {
      mostrarErro(data.erro || "Erro ao consultar o processo.");
      return;
    }

    renderizarResultado(data.processos);
  } catch (err) {
    mostrarErro("Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
  } finally {
    btnConsultar.disabled = false;
    btnConsultar.textContent = "Consultar";
  }
});

carregarTribunais();
