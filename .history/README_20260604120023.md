# CineAtlas

Filmes, dados e visualização em um só lugar. Uma aplicação web interativa para explorar, analisar e mapear filmes com base em gêneros, avaliações e localidades de filmagem.

## Funcionalidades

- 🎬 **Catálogo Visual**: Visualize filmes em cards interativos com informações completas
- 📊 **Gráficos de Análise**: 
  - Distribuição por gênero (gráfico de pizza)
  - Média de avaliação por ano (gráfico de barras)
- 🗺️ **Mapa Interativo**: Visualize locais de filmagem e origem dos filmes no mapa
- 🔍 **Busca Avançada**: Filtre por título, gênero, local ou país
- 📈 **Estatísticas em Tempo Real**: Resumo dos dados segundo os filtros aplicados

## Estrutura do Projeto

```
├── index.html       # Página principal (HTML5)
├── styles.css       # Estilos responsivos
├── app.js          # Lógica da aplicação (JavaScript vanilla)
└── README.md       # Este arquivo
```

## Tecnologias Utilizadas

- **HTML5** - Estrutura semântica
- **CSS3** - Design responsivo com variáveis CSS
- **JavaScript (Vanilla)** - Sem dependências desnecessárias
- **Chart.js** - Visualização de gráficos
- **Leaflet** - Mapa interativo
- **OpenStreetMap** - Tiles do mapa

## Como Usar

1. Abra o arquivo `index.html` em um navegador moderno
2. Os filmes de demonstração carregarão automaticamente
3. Use os filtros para buscar por título, gênero ou local
4. Clique em um filme para ver detalhes completos
5. Explore os gráficos e o mapa interativo

## Dados

A aplicação pode carregar dados de duas formas:

- **API Local**: Tenta conectar em `http://localhost:3000/filmes`
- **Dados Fallback**: Usa um conjunto padrão de filmes incluído na aplicação

## Responsividade

A aplicação é totalmente responsiva e se adapta a:
- Desktop (1240px+)
- Tablet (769px - 1100px)
- Mobile (até 768px)

## Autor

Desenvolvido por **Antônio De Andrade Bezerra**

## Licença

Este projeto é de código aberto e está disponível para uso educacional.
