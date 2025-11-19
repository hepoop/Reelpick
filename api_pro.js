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
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const aiRecommendations = document.getElementById('ai-recommendations');
const moodBased = document.getElementById('mood-based');
const trending = document.getElementById('trending');
const newReleases = document.getElementById('new-releases');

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

// Función para generar recomendaciones basadas en el estado de ánimo
async function generateMoodRecommendations(mood) {
    try {
        const prompt = `Recomienda 6 películas o series populares para alguien que se siente ${mood}. Devuelve solo los títulos, sin explicaciones adicionales.`;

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
                        content: "Eres un experto en cine y televisión que recomienda contenido basado en el estado de ánimo de las personas."
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                max_tokens: 200,
                temperature: 0.8
            })
        });

        if (!response.ok) throw new Error('Error en la petición a la API de Groq');

        const data = await response.json();
        return data.choices[0].message.content.trim().split('
').filter(title => title.trim());
    } catch (error) {
        console.error('Error al generar recomendaciones de estado de ánimo:', error);
        return [];
    }
}

// Función para crear una tarjeta de película/serie mejorada
function createMediaCard(media, tag = null, tagClass = '') {
    const { id, title, name, poster_path, vote_average, media_type, overview } = media;
    const displayTitle = title || name;
    const type = media_type || (media.title ? 'movie' : 'tv');

    const card = document.createElement('div');
    card.className = 'media-card relative h-64 w-full overflow-hidden rounded-lg bg-gray-800 cursor-pointer';

    card.innerHTML = `
        <div class="relative h-full">
            ${poster_path ?
                `<img src="${IMAGE_BASE_URL}${poster_path}" alt="${displayTitle}" class="media-poster">` :
                `<div class="flex h-full items-center justify-center">
                    <div class="text-center">
                        <div class="mb-2 text-4xl text-gray-600">🎬</div>
                        <p class="px-2 text-xs text-gray-400">Imagen no disponible</p>
                    </div>
                </div>`
            }
            ${vote_average ?
                `<div class="media-rating">
                    ${vote_average.toFixed(1)}
                </div>` : ''
            }
            ${tag ?
                `<div class="media-tag ${tagClass}">${tag}</div>` : ''
            }
            <!-- Información adicional al hover -->
            <div class="media-hover-info">
                <div class="media-description">${overview || 'No hay descripción disponible.'}</div>
                <div class="media-actions">
                    <button class="media-action-btn">Ver detalles</button>
                </div>
            </div>
        </div>
        <div class="media-info">
            <h3 class="media-title">${displayTitle}</h3>
            <p class="media-meta">${type === 'movie' ? 'Película' : 'Serie'}</p>
        </div>
    `;

    // Añadir evento de clic para navegar a la página de detalles
    card.addEventListener('click', () => {
        window.location.href = `details.html?id=${id}&type=${type}`;
    });

    return card;
}

// Función para cargar recomendaciones de IA
async function loadAIRecommendations() {
    try {
        // Obtener películas populares
        const data = await fetchFromAPI('/movie/popular');
        if (!data || !data.results) return;

        // Limpiar el contenedor
        aiRecommendations.innerHTML = '';

        // Añadir las primeras 6 películas con etiqueta de recomendación IA
        data.results.slice(0, 6).forEach(movie => {
            const card = createMediaCard(movie, '🔮 IA', 'ai-recommendation');
            aiRecommendations.appendChild(card);
        });
    } catch (error) {
        console.error('Error al cargar recomendaciones de IA:', error);
        aiRecommendations.innerHTML = '<p class="text-red-500 col-span-6">Error al cargar recomendaciones. Intenta de nuevo más tarde.</p>';
    }
}

// Función para cargar recomendaciones basadas en el estado de ánimo
async function loadMoodBasedRecommendations() {
    try {
        // Lista de estados de ánimo posibles
        const moods = ['feliz', 'triste', 'emocionado', 'relajado', 'curioso', 'aventurero'];
        const randomMood = moods[Math.floor(Math.random() * moods.length)];

        // Obtener títulos recomendados
        const recommendedTitles = await generateMoodRecommendations(randomMood);
        if (!recommendedTitles || recommendedTitles.length === 0) return;

        // Buscar cada título en la API
        const promises = recommendedTitles.map(async title => {
            const searchResults = await fetchFromAPI(`/search/multi?query=${encodeURIComponent(title)}`);
            if (searchResults && searchResults.results && searchResults.results.length > 0) {
                return searchResults.results[0];
            }
            return null;
        });

        const results = await Promise.all(promises);
        const validResults = results.filter(result => result !== null && result.poster_path);

        // Limpiar el contenedor
        moodBased.innerHTML = '';

        // Añadir las primeras 6 películas/series
        validResults.slice(0, 6).forEach(item => {
            const card = createMediaCard(item, `😊 ${randomMood}`, 'mood-based');
            moodBased.appendChild(card);
        });

        // Actualizar el título de la sección
        const sectionTitle = document.querySelector('#mood-based').closest('.content-section').querySelector('.section-title');
        sectionTitle.innerHTML = `<i class="fas fa-smile text-yellow-500"></i> Para cuando te sientes ${randomMood}`;
    } catch (error) {
        console.error('Error al cargar recomendaciones basadas en el estado de ánimo:', error);
        moodBased.innerHTML = '<p class="text-red-500 col-span-6">Error al cargar recomendaciones. Intenta de nuevo más tarde.</p>';
    }
}

// Función para cargar películas en tendencia
async function loadTrending() {
    try {
        const data = await fetchFromAPI('/trending/movie/day');
        if (!data || !data.results) return;

        // Limpiar el contenedor
        trending.innerHTML = '';

        // Añadir las primeras 6 películas con etiqueta de tendencia
        data.results.slice(0, 6).forEach(movie => {
            const card = createMediaCard(movie, '🔥 Trending', 'trending');
            trending.appendChild(card);
        });
    } catch (error) {
        console.error('Error al cargar películas en tendencia:', error);
        trending.innerHTML = '<p class="text-red-500 col-span-6">Error al cargar películas. Intenta de nuevo más tarde.</p>';
    }
}

// Función para cargar nuevos estrenos
async function loadNewReleases() {
    try {
        const data = await fetchFromAPI('/movie/now_playing');
        if (!data || !data.results) return;

        // Limpiar el contenedor
        newReleases.innerHTML = '';

        // Añadir las primeras 6 películas con etiqueta de nuevo
        data.results.slice(0, 6).forEach(movie => {
            const card = createMediaCard(movie, '🆕 Nuevo', 'new-release');
            newReleases.appendChild(card);
        });
    } catch (error) {
        console.error('Error al cargar nuevos estrenos:', error);
        newReleases.innerHTML = '<p class="text-red-500 col-span-6">Error al cargar películas. Intenta de nuevo más tarde.</p>';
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
            aiRecommendations.innerHTML = '<p class="text-white text-center col-span-6">No se encontraron resultados para tu búsqueda.</p>';
            moodBased.innerHTML = '';
            trending.innerHTML = '';
            newReleases.innerHTML = '';
            return;
        }

        // Separar películas y series
        const movies = filteredResults.filter(item => item.media_type === 'movie');
        const tvShows = filteredResults.filter(item => item.media_type === 'tv');

        // Actualizar secciones con resultados
        if (movies.length > 0) {
            aiRecommendations.innerHTML = '';
            movies.slice(0, 6).forEach(movie => {
                const card = createMediaCard(movie);
                aiRecommendations.appendChild(card);
            });
        } else {
            aiRecommendations.innerHTML = '<p class="text-white text-center col-span-6">No se encontraron películas.</p>';
        }

        if (tvShows.length > 0) {
            moodBased.innerHTML = '';
            tvShows.slice(0, 6).forEach(show => {
                const card = createMediaCard(show);
                moodBased.appendChild(card);
            });
        } else {
            moodBased.innerHTML = '<p class="text-white text-center col-span-6">No se encontraron series.</p>';
        }

        // Actualizar títulos de las secciones
        document.querySelector('#ai-recommendations').closest('.content-section').querySelector('.section-title').innerHTML = 
            '<i class="fas fa-search text-blue-500"></i> Resultados de búsqueda';
        document.querySelector('#mood-based').closest('.content-section').querySelector('.section-title').innerHTML = 
            '<i class="fas fa-tv text-blue-500"></i> Series';

        // Ocultar las otras secciones
        trending.closest('.content-section').style.display = 'none';
        newReleases.closest('.content-section').style.display = 'none';
    } catch (error) {
        console.error('Error al realizar la búsqueda:', error);
        aiRecommendations.innerHTML = '<p class="text-red-500 text-center col-span-6">Error al realizar la búsqueda. Intenta de nuevo más tarde.</p>';
        moodBased.innerHTML = '';
        trending.innerHTML = '';
        newReleases.innerHTML = '';
    }
}

// Función para resetear la vista después de una búsqueda
function resetView() {
    // Mostrar todas las secciones
    document.querySelectorAll('.content-section').forEach(section => {
        section.style.display = 'block';
    });

    // Restaurar títulos originales
    document.querySelector('#ai-recommendations').closest('.content-section').querySelector('.section-title').innerHTML = 
        '<i class="fas fa-magic text-purple-500"></i> Recomendado por IA para ti';
    document.querySelector('#mood-based').closest('.content-section').querySelector('.section-title').innerHTML = 
        '<i class="fas fa-smile text-yellow-500"></i> Basado en tu estado de ánimo';

    // Recargar contenido
    loadAIRecommendations();
    loadMoodBasedRecommendations();
    loadTrending();
    loadNewReleases();
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Cargar contenido al iniciar la página
    loadAIRecommendations();
    loadMoodBasedRecommendations();
    loadTrending();
    loadNewReleases();

    // Configurar la búsqueda
    searchBtn.addEventListener('click', () => {
        if (searchInput.value.trim()) {
            performSearch(searchInput.value);
        } else {
            resetView();
        }
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            if (searchInput.value.trim()) {
                performSearch(searchInput.value);
            } else {
                resetView();
            }
        }
    });

    // Resetear vista al hacer clic en el logo
    document.querySelector('.fa-film').parentElement.addEventListener('click', () => {
        searchInput.value = '';
        resetView();
    });
});
