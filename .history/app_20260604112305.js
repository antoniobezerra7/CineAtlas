const API_URL = "http://localhost:3000/filmes";
const MAPBOX_TOKEN = "COLE_SEU_TOKEN_PUBLICO_DO_MAPBOX_AQUI";

let filmesOriginais = [];
let filmesFiltrados = [];
let pieChart = null;
let barChart = null;
let mapa = null;
let marcadores = [];
let filmeSelecionadoId = null;

const fallbackFilmes = [
  {
    id: 1,
    titulo: "Scarface",
    generos: ["Crime", "Drama"],
    nota: 8.3,
    ano: 1983,
    pais: "Estados Unidos",
    localFilmagem: "Miami",
    coordenadas: [-80.1918, 25.7617],
    imagem: "https://placehold.co/600x900/0f172a/e2e8f0?text=Scarface",
    descricao: "A ascensão e queda de Tony Montana em um clássico absoluto do cinema de crime."
  },
  {
    id: 2,
    titulo: "The Godfather",
    generos: ["Crime", "Drama"],
    nota: 9.2,
    ano: 1972,
    pais: "Estados Unidos",
    localFilmagem: "Nova York",
    coordenadas: [-74.0060, 40.7128],
    imagem: "https://placehold.co/600x900/111827/f8fafc?text=The+Godfather",
    descricao: "Uma saga de família, poder e legado que redefiniu o cinema moderno."
  },
  {
    id: 3,
    titulo: "GoodFellas",
    generos: ["Crime", "Drama"],
    nota: 8.7,
    ano: 1990,
    pais: "Estados Unidos",
    localFilmagem: "Nova York",
    coordenadas: [-74.0060, 40.7128],
    imagem: "https://placehold.co/600x900/1f2937/fef3c7?text=GoodFellas",
    descricao: "A vida no crime contada com ritmo, estilo e uma direção inesquecível."
  },
  {
    id: 4,
    titulo: "The Silence of the Lambs",
    generos: ["Suspense", "Drama"],
    nota: 8.6,
    ano: 1991,
    pais: "Estados Unidos",
    localFilmagem: "Pittsburgh",
    coordenadas: [-79.9959, 40.4406],
    imagem: "https://placehold.co/600x900/1e293b/f8fafc?text=Silence+of+the+Lambs",
    descricao: "Um thriller psicológico marcante, tenso e premiado em várias frentes."
  }
];

function normalizarFilmes(dados) {
  return dados.map((item, index) => ({
    id: item.id ?? index + 1,
    titulo: item.titulo ?? "Sem título",
    generos: Array.isArray(item.generos)
      ? item.generos
      : item.genero
        ? [item.genero]
        : [],
    nota: Number(item.nota ?? 0),
    ano: Number(item.ano ?? 0),
    pais: item.pais ?? "Não informado",
    localFilmagem: item.localFilmagem ?? item.cidade ?? item.pais ?? "Não informado",
    coordenadas: Array.isArray(item.coordenadas) && item.coordenadas.length === 2 ? item.coordenadas : null,
    imagem: item.imagem ?? "https://placehold.co/600x900/1f2937/e5e7eb?text=Filme",
    descricao: item.descricao ?? "Descrição não informada."
  }));
}

async function carregarFilmes() {
  try {
    const resposta = await fetch(API_URL);
    if (!resposta.ok) {
      throw new Error(`HTTP ${resposta.status}`);
    }

    const dados = await resposta.json();
    const filmes = Array.isArray(dados) ? dados : (dados.filmes ?? []);
    return normalizarFilmes(filmes);
  } catch (error) {
    console.warn("Usando dados de fallback:", error);
    return normalizarFilmes(fallbackFilmes);
  }
}

function uniqueGeneros(filmes) {
  return [...new Set(filmes.flatMap(f => f.generos))].sort((a, b) => a.localeCompare(b));
}

function calcularResumo(filmes) {
  const total = filmes.length;
  const media = total ? filmes.reduce((acc, filme) => acc + Number(filme.nota || 0), 0) / total : 0;

  const porGenero = {};
  const porPais = {};

  filmes.forEach(filme => {
    filme.generos.forEach(g => {
      porGenero[g] = (porGenero[g] || 0) + 1;
    });
    porPais[filme.pais] = (porPais[filme.pais] || 0) + 1;
  });

  const generoMaisForte = Object.entries(porGenero).sort((a, b) => b[1] - a[1])[0];
  const paisMaisForte = Object.entries(porPais).sort((a, b) => b[1] - a[1])[0];

  return {
    total,
    media,
    generoMaisForte: generoMaisForte ? `${generoMaisForte[0]} (${generoMaisForte[1]})` : "-",
    paisMaisForte: paisMaisForte ? `${paisMaisForte[0]} (${paisMaisForte[1]})` : "-"
  };
}

function renderResumo(filmes) {
  const stats = document.getElementById("stats");
  if (!stats) return;

  const resumo = calcularResumo(filmes);

  stats.innerHTML = `
    <article class="stat-card">
      <div class="stat-label">Filmes visíveis</div>
      <div class="stat-value">${resumo.total}</div>
      <div class="stat-hint">Conjunto atual após os filtros.</div>
    </article>
    <article class="stat-card">
      <div class="stat-label">Média geral</div>
      <div class="stat-value">${resumo.media.toFixed(1)}</div>
      <div class="stat-hint">Nota média dos títulos exibidos.</div>
    </article>
    <article class="stat-card">
      <div class="stat-label">Gênero mais comum</div>
      <div class="stat-value" style="font-size:1.05rem;">${resumo.generoMaisForte}</div>
      <div class="stat-hint">Distribuição do catálogo filtrado.</div>
    </article>
    <article class="stat-card">
      <div class="stat-label">País mais frequente</div>
      <div class="stat-value" style="font-size:1.05rem;">${resumo.paisMaisForte}</div>
      <div class="stat-hint">Origem/filmagem predominante.</div>
    </article>
  `;
}

function destroyCharts() {
  if (pieChart) {
    pieChart.destroy();
    pieChart = null;
  }

  if (barChart) {
    barChart.destroy();
    barChart = null;
  }
}

function renderCharts(filmes) {
  destroyCharts();

  const pieCtx = document.getElementById("graficoPizza");
  const barCtx = document.getElementById("graficoBarra");

  if (!pieCtx || !barCtx) return;

  const generoCount = {};
  filmes.forEach(filme => {
    filme.generos.forEach(genero => {
      generoCount[genero] = (generoCount[genero] || 0) + 1;
    });
  });

  const anos = {};
  filmes.forEach(filme => {
    if (!anos[filme.ano]) {
      anos[filme.ano] = { soma: 0, count: 0 };
    }
    anos[filme.ano].soma += Number(filme.nota || 0);
    anos[filme.ano].count += 1;
  });

  const labelsGenero = Object.keys(generoCount);
  const dataGenero = Object.values(generoCount);

  const labelsAno = Object.keys(anos).sort((a, b) => Number(a) - Number(b));
  const dataAno = labelsAno.map(ano => {
    const item = anos[ano];
    return item.count ? +(item.soma / item.count).toFixed(2) : 0;
  });

  Chart.defaults.color = "#dbe7ff";
  Chart.defaults.borderColor = "rgba(255,255,255,0.08)";

  pieChart = new Chart(pieCtx, {
    type: "pie",
    data: {
      labels: labelsGenero,
      datasets: [{
        data: dataGenero,
        backgroundColor: [
          "#3a86ff",
          "#00c3ff",
          "#16a34a",
          "#f59e0b",
          "#ef4444",
          "#8b5cf6",
          "#ec4899",
          "#14b8a6"
        ],
        borderColor: "#080b12",
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom"
        }
      }
    }
  });

  barChart = new Chart(barCtx, {
    type: "bar",
    data: {
      labels: labelsAno,
      datasets: [{
        label: "Média de notas",
        data: dataAno,
        backgroundColor: "#3a86ff",
        borderRadius: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: 10
        }
      },
      plugins: {
        legend: {
          display: false
        }
      }
    }
  });
}

function notaEstrelas(nota) {
  return "★".repeat(Math.round(nota)) + "☆".repeat(Math.max(0, 10 - Math.round(nota)));
}

function renderFilmeDetalhe(filme) {
  const box = document.getElementById("detalheFilme");
  if (!box) return;

  box.innerHTML = `
    <img class="filme-imagem" src="${filme.imagem}" alt="${filme.titulo}">
    <h3 class="filme-titulo">${filme.titulo}</h3>

    <div class="filme-meta">
      <span class="chip">Ano: ${filme.ano}</span>
      <span class="chip">País: ${filme.pais}</span>
      <span class="chip">Nota: ${filme.nota.toFixed(1)}</span>
    </div>

    <div class="filme-meta">
      ${filme.generos.map(g => `<span class="chip">${g}</span>`).join("")}
    </div>

    <p class="filme-texto"><strong>Local:</strong> ${filme.localFilmagem}</p>
    <p class="filme-texto"><strong>Avaliação visual:</strong> <span class="rating">${notaEstrelas(filme.nota)}</span></p>
    <p class="filme-texto">${filme.descricao}</p>
  `;
}

function limparMarcadores() {
  marcadores.forEach(marker => marker.remove());
  marcadores = [];
}

function renderMapa(filmes) {
  const status = document.getElementById("mapStatus");
  const container = document.getElementById("map");
  if (!status || !container) return;

  if (!window.mapboxgl || !MAPBOX_TOKEN || MAPBOX_TOKEN.includes("COLE_SEU_TOKEN_PUBLICO_DO_MAPBOX_AQUI")) {
    status.className = "map-status warning";
    status.textContent = "Adicione seu token público do Mapbox em MAPBOX_TOKEN para ativar o mapa.";
    limparMarcadores();
    return;
  }

  status.className = "map-status";
  status.textContent = "";

  if (!mapa) {
    mapboxgl.accessToken = MAPBOX_TOKEN;

    mapa = new mapboxgl.Map({
      container: "map",
      style: "mapbox://styles/mapbox/dark-v11",
      center: [-25, 20],
      zoom: 1.4
    });

    mapa.addControl(new mapboxgl.NavigationControl());
  }

  limparMarcadores();

  const comCoordenadas = filmes.filter(f => Array.isArray(f.coordenadas));

  if (comCoordenadas.length === 0) {
    status.className = "map-status warning";
    status.textContent = "Nenhum filme filtrado possui coordenadas suficientes para ser exibido no mapa.";
    return;
  }

  const bounds = new mapboxgl.LngLatBounds();

  comCoordenadas.forEach(filme => {
    const [lng, lat] = filme.coordenadas;

    const popup = new mapboxgl.Popup({ offset: 24 }).setHTML(`
      <strong>${filme.titulo}</strong><br>
      ${filme.localFilmagem} - ${filme.pais}<br>
      Nota: ${filme.nota.toFixed(1)}
    `);

    const marker = new mapboxgl.Marker({ color: "#3a86ff" })
      .setLngLat([lng, lat])
      .setPopup(popup)
      .addTo(mapa);

    marcadores.push(marker);
    bounds.extend([lng, lat]);
  });

  if (comCoordenadas.length === 1) {
    mapa.flyTo({
      center: comCoordenadas[0].coordenadas,
      zoom: 4.2
    });
  } else {
    mapa.fitBounds(bounds, {
      padding: 60,
      duration: 700
    });
  }
}

function renderFilmesGrid(filmes) {
  const grid = document.getElementById("gridFilmes");
  const semResultado = document.getElementById("semResultado");
  if (!grid || !semResultado) return;

  grid.innerHTML = "";

  if (filmes.length === 0) {
    semResultado.classList.remove("hidden");
    return;
  }

  semResultado.classList.add("hidden");

  filmes.forEach(filme => {
    const card = document.createElement("article");
    card.className = "filme-card";
    card.dataset.id = String(filme.id);

    if (Number(filmeSelecionadoId) === Number(filme.id)) {
      card.classList.add("active");
    }

    card.innerHTML = `
      <div class="filme-card__imagem">
        <img src="${filme.imagem}" alt="${filme.titulo}">
      </div>
      <div class="filme-card__corpo">
        <span class="chip">${filme.ano}</span>
        <h3 class="filme-card__titulo">${filme.titulo}</h3>
        <div class="filme-card__meta">
          <span>${filme.pais}</span>
          <span class="rating">${filme.nota.toFixed(1)}</span>
        </div>
        <p class="filme-card__desc">${filme.descricao}</p>
        <div class="filme-card__meta">
          <span>${filme.generos.slice(0, 2).join(" · ")}</span>
        </div>
      </div>
    `;

    card.addEventListener("click", () => {
      selecionarFilme(filme.id);
    });

    grid.appendChild(card);
  });
}

function selecionarFilme(id) {
  filmeSelecionadoId = Number(id);
  const filme = filmesFiltrados.find(item => Number(item.id) === Number(id)) || filmesOriginais.find(item => Number(item.id) === Number(id));
  if (!filme) return;

  renderFilmeDetalhe(filme);

  document.querySelectorAll(".filme-card").forEach(card => {
    card.classList.toggle("active", Number(card.dataset.id) === Number(id));
  });

  if (mapa && Array.isArray(filme.coordenadas)) {
    mapa.flyTo({
      center: filme.coordenadas,
      zoom: 4.3,
      essential: true
    });
  }
}

function getFiltrosAtivos() {
  const busca = (document.getElementById("busca")?.value || "").trim().toLowerCase();
  const genero = document.getElementById("generoFiltro")?.value || "todos";
  return { busca, genero };
}

function filtrarFilmes() {
  const { busca, genero } = getFiltrosAtivos();

  return filmesOriginais.filter(filme => {
    const texto = [
      filme.titulo,
      filme.pais,
      filme.localFilmagem,
      ...filme.generos
    ].join(" ").toLowerCase();

    const combinaBusca = texto.includes(busca);
    const combinaGenero = genero === "todos" || filme.generos.includes(genero);

    return combinaBusca && combinaGenero;
  });
}

function renderTudo() {
  filmesFiltrados = filtrarFilmes();

  renderResumo(filmesFiltrados);
  renderCharts(filmesFiltrados);
  renderFilmesGrid(filmesFiltrados);
  renderMapa(filmesFiltrados);

  const atual = filmesFiltrados.find(f => Number(f.id) === Number(filmeSelecionadoId)) || filmesFiltrados[0] || null;

  if (atual) {
    selecionarFilme(atual.id);
  } else {
    const box = document.getElementById("detalheFilme");
    if (box) {
      box.innerHTML = `<p class="empty-state">Nenhum filme encontrado para os filtros atuais.</p>`;
    }
  }
}

function preencherGeneros() {
  const select = document.getElementById("generoFiltro");
  if (!select) return;

  const generos = uniqueGeneros(filmesOriginais);

  select.innerHTML = `<option value="todos">Todos os gêneros</option>`;
  generos.forEach(genero => {
    const option = document.createElement("option");
    option.value = genero;
    option.textContent = genero;
    select.appendChild(option);
  });
}

function addEventListeners() {
  const busca = document.getElementById("busca");
  const genero = document.getElementById("generoFiltro");
  const limpar = document.getElementById("limparFiltros");

  if (busca) {
    busca.addEventListener("input", renderTudo);
  }

  if (genero) {
    genero.addEventListener("change", renderTudo);
  }

  if (limpar) {
    limpar.addEventListener("click", () => {
      if (busca) busca.value = "";
      if (genero) genero.value = "todos";
      renderTudo();
    });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  filmesOriginais = await carregarFilmes();
  preencherGeneros();
  addEventListeners();
  renderTudo();
});