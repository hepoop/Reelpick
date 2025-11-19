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
const posterContainer = document.getElementById('poster-container');
const title = document.getElementById('title');
const metaInfo = document.getElementById('meta-info');
const genres = document.getElementById('genres');
const rating = document.getElementById('rating');
const description = document.getElementById('description');
const playBtn = document.getElementById('play-btn');
const trailerBtn = document.getElementById('trailer-btn');
const favoriteBtn = document.getElementById('favorite-btn');
const trailerSection = document.getElementById('trailer-section');
const trailerContainer = document.getElementById('trailer-container');
const castContainer = document.getElementById('cast-container');
const similarTitle = document.getElementById('similar-title');
const similarContainer = document.getElementById('similar-container');

// Obtener parámetros de la URL
const urlParams = new URLSearchParams(window.location.search);
const mediaId = urlParams.get('id');
const mediaType = urlParams.get('type'); // 'movie' o 'tv'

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

// Función para cargar los detalles de la película/serie
async function loadMediaDetails() {
    if (!mediaId || !mediaType) {
        window.location.href = 'index_final.html';
        return;
    }

    try {
        // Obtener detalles básicos
        const data = await fetchFromAPI(`/${mediaType}/${mediaId}`);
        if (!data) throw new Error('No se pudieron cargar los detalles');

        // Actualizar título de la página
        document.title = `${data.title || data.name} - CineApp`;

        // Actualizar imagen de fondo
        heroBackground.innerHTML = `
            <img src="${BACKDROP_BASE_URL}${data.backdrop_path}" alt="${data.title || data.name}" class="h-full w-full object-cover">
        `;

        // Actualizar póster
        posterContainer.innerHTML = `
            <img src="${IMAGE_BASE_URL}${data.poster_path}" alt="${data.title || data.name}" class="h-96 w-64 rounded-lg object-cover">
        `;

        // Actualizar título
        title.textContent = data.title || data.name;

        // Actualizar información adicional
        const releaseDate = mediaType === 'movie' ? data.release_date : data.first_air_date;
        const year = releaseDate ? new Date(releaseDate).getFullYear() : '';
        const duration = mediaType === 'movie' ? `${data.runtime} min` : `${data.number_of_seasons} temporadas`;

        metaInfo.innerHTML = `
            <span>${year}</span>
            <span>•</span>
            <span>${duration}</span>
            <span>•</span>
            <span>${mediaType === 'movie' ? 'Película' : 'Serie'}</span>
        `;

        // Actualizar géneros
        if (data.genres && data.genres.length > 0) {
            genres.innerHTML = data.genres.map(genre => 
                `<span class="rounded-full bg-gray-700 px-3 py-1 text-sm">${genre.name}</span>`
            ).join('');
        }

        // Actualizar calificación
        if (data.vote_average) {
            rating.innerHTML = `
                <div class="flex items-center gap-1">
                    <i class="fas fa-star text-yellow-500"></i>
                    <span>${data.vote_average.toFixed(1)}</span>
                    <span class="text-gray-400">(${data.vote_count})</span>
                </div>
            `;
        }

        // Mostrar indicador de carga mientras se genera la descripción
        description.innerHTML = `<span class="inline-block animate-pulse">Generando descripción con IA...</span>`;

        // Generar descripción mejorada con IA
        const enhancedDescription = await generateAIDescription(
            data.title || data.name,
            mediaType,
            data.overview
        );

        // Actualizar la descripción con la versión mejorada
        description.textContent = enhancedDescription;

        // Configurar botones
        playBtn.addEventListener('click', () => {
            alert(`Reproducir: ${data.title || data.name}`);
        });

        favoriteBtn.addEventListener('click', () => {
            // Cambiar icono de corazón
            const icon = favoriteBtn.querySelector('i');
            if (icon.classList.contains('far')) {
                icon.classList.remove('far');
                icon.classList.add('fas', 'text-red-500');
                favoriteBtn.innerHTML = '<i class="fas fa-heart text-red-500 mr-2"></i> Eliminar de favoritos';
            } else {
                icon.classList.remove('fas', 'text-red-500');
                icon.classList.add('far');
                favoriteBtn.innerHTML = '<i class="far fa-heart mr-2"></i> Añadir a favoritos';
            }
        });

        // Cargar elenco
        loadCast();

        // Cargar tráiler
        loadTrailer();

        // Cargar películas/series similares
        loadSimilar();

        // Actualizar título de sección de similares
        similarTitle.textContent = mediaType === 'movie' ? 'Películas similares' : 'Series similares';

    } catch (error) {
        console.error('Error al cargar los detalles:', error);
        title.textContent = 'Error al cargar los detalles';
        description.textContent = 'No se pudo cargar la información. Por favor, intenta de nuevo más tarde.';
    }
}

// Función para cargar el elenco
async function loadCast() {
    try {
        const data = await fetchFromAPI(`/${mediaType}/${mediaId}/credits`);
        if (!data || !data.cast || data.cast.length === 0) return;

        // Limpiar el contenedor
        castContainer.innerHTML = '';

        // Añadir los primeros 8 actores
        data.cast.slice(0, 8).forEach(actor => {
            const actorCard = document.createElement('div');
            actorCard.className = 'cast-card relative h-64 w-full overflow-hidden rounded-lg bg-gray-800 cursor-pointer text-center';

            actorCard.innerHTML = `
                <div class="h-48 flex items-center justify-center">
                    ${actor.profile_path ? 
                        `<img src="${IMAGE_BASE_URL}${actor.profile_path}" alt="${actor.name}" class="h-full w-full object-cover">` :
                        `<div class="text-center">
                            <div class="mb-2 text-4xl text-gray-600">👤</div>
                            <p class="px-2 text-xs text-gray-400">Foto no disponible</p>
                        </div>`
                    }
                </div>
                <div class="p-2">
                    <h3 class="text-sm font-medium text-white truncate">${actor.name}</h3>
                    <p class="text-xs text-gray-400 truncate">${actor.character}</p>
                </div>
            `;

            castContainer.appendChild(actorCard);
        });
    } catch (error) {
        console.error('Error al cargar el elenco:', error);
        castContainer.innerHTML = '<p class="text-red-500 col-span-6">Error al cargar el elenco. Intenta de nuevo más tarde.</p>';
    }
}

// Función para cargar el tráiler
async function loadTrailer() {
    try {
        const data = await fetchFromAPI(`/${mediaType}/${mediaId}/videos`);
        if (!data || !data.results || data.results.length === 0) return;

        // Buscar tráiler en español o inglés
        const trailer = data.results.find(video => 
            (video.type === 'Trailer' || video.type === 'Teaser') && 
            (video.iso_639_1 === 'es' || video.iso_639_1 === 'en')
        );

        if (!trailer) return;

        // Mostrar sección de tráiler
        trailerSection.classList.remove('hidden');

        // Configurar botón de tráiler
        trailerBtn.addEventListener('click', () => {
            // Hacer scroll a la sección del tráiler
            trailerSection.scrollIntoView({ behavior: 'smooth' });
        });

        // Insertar iframe de YouTube
        trailerContainer.innerHTML = `
            <iframe 
                class="absolute inset-0 w-full h-full" 
                src="https://www.youtube.com/embed/${trailer.key}" 
                title="YouTube video player" 
                frameborder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowfullscreen>
            </iframe>
        `;
    } catch (error) {
        console.error('Error al cargar el tráiler:', error);
    }
}

// Función para cargar películas/series similares
async function loadSimilar() {
    try {
        const data = await fetchFromAPI(`/${mediaType}/${mediaId}/similar`);
        if (!data || !data.results || data.results.length === 0) return;

        // Limpiar el contenedor
        similarContainer.innerHTML = '';

        // Añadir las primeras 6 películas/series similares
        data.results.slice(0, 6).forEach(item => {
            const card = document.createElement('div');
            card.className = 'media-card relative h-64 w-full overflow-hidden rounded-lg bg-gray-800 cursor-pointer';

            card.innerHTML = `
                <div class="relative h-full">
                    ${item.poster_path ? 
                        `<img src="${IMAGE_BASE_URL}${item.poster_path}" alt="${item.title || item.name}" class="h-full w-full object-cover">` :
                        `<div class="flex h-full items-center justify-center">
                            <div class="text-center">
                                <div class="mb-2 text-4xl text-gray-600">🎬</div>
                                <p class="px-2 text-xs text-gray-400">Imagen no disponible</p>
                            </div>
                        </div>`
                    }
                    ${item.vote_average ? 
                        `<div class="rating-badge absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white">
                            ${item.vote_average.toFixed(1)}
                        </div>` : ''
                    }
                </div>
                <div class="mt-2">
                    <h3 class="truncate text-sm font-medium text-white">${item.title || item.name}</h3>
                    <p class="text-xs text-gray-400">${mediaType === 'movie' ? 'Película' : 'Serie'}</p>
                </div>
            `;

            // Añadir evento de clic para navegar a la página de detalles
            card.addEventListener('click', () => {
                window.location.href = `details.html?id=${item.id}&type=${mediaType}`;
            });

            similarContainer.appendChild(card);
        });
    } catch (error) {
        console.error('Error al cargar elementos similares:', error);
        similarContainer.innerHTML = '<p class="text-red-500 col-span-6">Error al cargar elementos similares. Intenta de nuevo más tarde.</p>';
    }
}

// Cargar los detalles al iniciar la página
document.addEventListener('DOMContentLoaded', loadMediaDetails);
