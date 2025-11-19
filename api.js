// API de TMDB (The Movie Database)
const API_KEY = 'bc0bdde22b34c3195067e0880f8295e7';
const API_BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/original';

// API de Groq para generación de contenido con IA
const GROQ_API_KEY = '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';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama3-70b-8192'; // Modelo de IA más potente de Groq

// Elementos del DOM
const heroBackground = document.getElementById('hero-background');
const heroTitle = document.getElementById('hero-title');
const heroDescription = document.getElementById('hero-description');
const heroPlayBtn = document.getElementById('hero-play-btn');
const heroInfoBtn = document.getElementById('hero-info-btn');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const trendingMovies = document.getElementById('trending-movies');
const trendingTv = document.getElementById('trending-tv');

// Función para hacer peticiones a la API de TMDB
async function fetchFromAPI(endpoint) {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}?api_key=${API_KEY}&language=es-ES`);
        if (!response.ok) throw new Error('Error en la petición a la API');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        return null;
    }
}

// Función para generar descripciones mejoradas con Groq AI
async function generateAIDescription(title, type, originalOverview) {
    try {
        const prompt = `Crea una descricripción atractiva y concisa (máximo 100 palabras) para ${type === 'movie' ? 'la película' : 'la serie'} "${title}". Basado en esta información: "${originalOverview || 'Sin descripción disponible'}". La descripción debe ser en español, intrigante y destacar los elementos más interesantes.`;

        const response = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: GROQ_MODEL,
                messages: [
                    {
                        role: "system",
                        content: "Eres un experto en cine y televisión que crea descripciones atractivas para películas y series."
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                max_tokens: 150,
                temperature: 0.7
            })
        });

        if (!response.ok) throw new Error('Error en la petición a la API de Groq');

        const data = await response.json();
        return data.choices[0].message.content.trim();
    } catch (error) {
        console.error('Error al generar descripción con IA:', error);
        return originalOverview || 'No hay descripción disponible.';
    }
}

// Función para crear una tarjeta de película/serie con descripción IA
function createMediaCard(media) {
    const { id, title, name, poster_path, vote_average, media_type, overview } = media;
    const displayTitle = title || name;
    const type = media_type || (media.title ? 'movie' : 'tv');

    const card = document.createElement('div');
    card.className = 'media-card relative h-64 w-full overflow-hidden rounded-lg bg-gray-800 cursor-pointer';

    card.innerHTML = `
        <div class="relative h-full">
            ${poster_path ?
                `<img src="${IMAGE_BASE_URL}${poster_path}" alt="${displayTitle}" class="h-full w-full object-cover">` :
                `<div class="flex h-full items-center justify-center">
                    <div class="text-center">
                        <div class="mb-2 text-4xl text-gray-600">🎬</div>
                        <p class="px-2 text-xs text-gray-400">Imagen no disponible</p>
                    </div>
                </div>`
            }
            ${vote_average ?
                `<div class="rating-badge absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white">
                    ${vote_average.toFixed(1)}
                </div>` : ''
            }
            <!-- Contenedor para descripción mejorada por IA -->
            <div class="ai-description absolute bottom-0 left-0 right-0 bg-black/80 p-3 transform translate-y-full transition-transform duration-300 max-h-full overflow-y-auto">
                <div class="text-xs text-white">
                    <div class="loading-indicator inline-block animate-pulse">Generando descripción con IA...</div>
                </div>
            </div>
        </div>
        <div class="mt-2">
            <h3 class="truncate text-sm font-medium text-white">${displayTitle}</h3>
            <p class="text-xs text-gray-400">${type === 'movie' ? 'Película' : 'Serie'}</p>
        </div>
    `;

    // Referencias a elementos
    const aiDescription = card.querySelector('.ai-description');
    const loadingIndicator = card.querySelector('.loading-indicator');
    let isDescriptionLoaded = false;

    // Añadir evento de hover para mostrar descripción mejorada
    card.addEventListener('mouseenter', async () => {
        if (!isDescriptionLoaded) {
            try {
                // Generar descripción mejorada con IA
                const enhancedDescription = await generateAIDescription(
                    displayTitle,
                    type,
                    overview
                );

                // Actualizar la descripción
                loadingIndicator.textContent = enhancedDescription;
                isDescriptionLoaded = true;
            } catch (error) {
                loadingIndicator.textContent = 'Error al generar descripción.';
            }
        }

        // Mostrar el contenedor de descripción
        aiDescription.style.transform = 'translateY(0)';
    });

    // Ocultar descripción cuando el ratón sale
    card.addEventListener('mouseleave', () => {
        aiDescription.style.transform = 'translateY(100%)';
    });

    // Añadir evento de clic para navegar a la página de detalles
    card.addEventListener('click', () => {
        // En una aplicación real, esto navegaría a una página de detalles
        // Por ahora, solo mostramos una alerta
        alert(`Ver detalles de: ${displayTitle} (${type === 'movie' ? 'Película' : 'Serie'})`);
    });

    return card;
}

// Función para cargar el banner principal con contenido destacado
async function loadHeroBanner() {
    try {
        // Obtener películas en tendencia
        const data = await fetchFromAPI('/trending/movie/day');
        if (!data || !data.results || data.results.length === 0) return;

        // Seleccionar la primera película como destacada
        const featuredMovie = data.results[0];

        // Actualizar el banner
        heroBackground.innerHTML = `
            <img src="${BACKDROP_BASE_URL}${featuredMovie.backdrop_path}" alt="${featuredMovie.title}" class="h-full w-full object-cover">
        `;
        heroTitle.textContent = featuredMovie.title;

        // Mostrar un indicador de carga mientras se genera la descripción
        heroDescription.innerHTML = `<span class="inline-block animate-pulse">Generando descripción con IA...</span>`;

        // Generar descripción mejorada con IA
        const enhancedDescription = await generateAIDescription(
            featuredMovie.title,
            'movie',
            featuredMovie.overview
        );

        // Actualizar la descripción con la versión mejorada
        heroDescription.textContent = enhancedDescription;

        // Configurar botones
        heroPlayBtn.addEventListener('click', () => {
            alert(`Reproducir: ${featuredMovie.title}`);
        });

        heroInfoBtn.addEventListener('click', () => {
            alert(`Más información sobre: ${featuredMovie.title}`);
        });
    } catch (error) {
        console.error('Error al cargar el banner principal:', error);
        heroDescription.textContent = 'Error al cargar la descripción.';
    }
}

// Función para cargar películas en tendencia
async function loadTrendingMovies() {
    try {
        const data = await fetchFromAPI('/trending/movie/day');
        if (!data || !data.results) return;

        // Limpiar el contenedor
        trendingMovies.innerHTML = '';

        // Añadir las primeras 6 películas
        data.results.slice(0, 6).forEach(movie => {
            const card = createMediaCard(movie);
            trendingMovies.appendChild(card);
        });
    } catch (error) {
        console.error('Error al cargar películas en tendencia:', error);
        trendingMovies.innerHTML = '<p class="text-red-500">Error al cargar películas. Intenta de nuevo más tarde.</p>';
    }
}

// Función para cargar series en tendencia
async function loadTrendingTV() {
    try {
        const data = await fetchFromAPI('/trending/tv/day');
        if (!data || !data.results) return;

        // Limpiar el contenedor
        trendingTv.innerHTML = '';

        // Añadir las primeras 6 series
        data.results.slice(0, 6).forEach(show => {
            const card = createMediaCard(show);
            trendingTv.appendChild(card);
        });
    } catch (error) {
        console.error('Error al cargar series en tendencia:', error);
        trendingTv.innerHTML = '<p class="text-red-500">Error al cargar series. Intenta de nuevo más tarde.</p>';
    }
}

// Función para realizar una búsqueda
async function performSearch(query) {
    if (!query.trim()) return;

    try {
        const data = await fetchFromAPI(`/search/multi?query=${encodeURIComponent(query)}`);
        if (!data || !data.results) return;

        // Filtrar solo películas y series con imagen
        const filteredResults = data.results.filter(
            item => (item.media_type === 'movie' || item.media_type === 'tv') && item.poster_path
        );

        if (filteredResults.length === 0) {
            // Mostrar mensaje de no resultados en la interfaz
            trendingMovies.innerHTML = '<p class="text-white text-center col-span-6">No se encontraron resultados para tu búsqueda.</p>';
            trendingTv.innerHTML = '';
            return;
        }

        // Separar películas y series
        const movies = filteredResults.filter(item => item.media_type === 'movie');
        const tvShows = filteredResults.filter(item => item.media_type === 'tv');

        // Actualizar secciones con resultados
        if (movies.length > 0) {
            trendingMovies.innerHTML = '';
            movies.slice(0, 6).forEach(movie => {
                const card = createMediaCard(movie);
                trendingMovies.appendChild(card);
            });
        } else {
            trendingMovies.innerHTML = '<p class="text-white text-center col-span-6">No se encontraron películas.</p>';
        }

        if (tvShows.length > 0) {
            trendingTv.innerHTML = '';
            tvShows.slice(0, 6).forEach(show => {
                const card = createMediaCard(show);
                trendingTv.appendChild(card);
            });
        } else {
            trendingTv.innerHTML = '<p class="text-white text-center col-span-6">No se encontraron series.</p>';
        }
    } catch (error) {
        console.error('Error al realizar la búsqueda:', error);
        trendingMovies.innerHTML = '<p class="text-red-500 text-center col-span-6">Error al realizar la búsqueda. Intenta de nuevo más tarde.</p>';
        trendingTv.innerHTML = '';
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Cargar contenido al iniciar la página
    loadHeroBanner();
    loadTrendingMovies();
    loadTrendingTV();

    // Configurar la búsqueda
    searchBtn.addEventListener('click', () => {
        performSearch(searchInput.value);
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch(searchInput.value);
        }
    });
});
