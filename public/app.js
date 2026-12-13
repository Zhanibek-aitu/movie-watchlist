const moviesList = document.getElementById('movies-list');
const genreFilter = document.getElementById('genre-filter');
const movieForm = document.getElementById('movie-form');
const errorBox = document.getElementById('error-box');

const titleInput = document.getElementById('title');
const genreInput = document.getElementById('genre');
const yearInput = document.getElementById('year');
const ratingInput = document.getElementById('myRating');
const watchedInput = document.getElementById('watched');

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
}

function hideError() {
  errorBox.textContent = '';
  errorBox.classList.add('hidden');
}

function renderMovies(movies) {
  moviesList.innerHTML = '';

  if (movies.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.textContent = 'No movies found.';
    moviesList.appendChild(emptyMsg);
    return;
  }

  for (const movie of movies) {
    const card = document.createElement('div');
    card.className = 'movie-item';

    const title = document.createElement('div');
    title.className = 'movie-title';
    title.textContent = movie.title;

    const meta = document.createElement('div');
    meta.className = 'movie-meta';
    meta.textContent = `${movie.genre} · ${movie.year}`;

    const footer = document.createElement('div');
    footer.className = 'movie-footer';

    const badge = document.createElement('span');
    badge.className = `badge ${movie.watched ? 'badge-watched' : 'badge-planned'}`;
    badge.textContent = movie.watched ? 'Watched' : 'To watch';

    const rating = document.createElement('span');
    rating.className = 'rating';
    rating.textContent = `${movie.myRating}/10`;

    footer.append(badge, rating);
    card.append(title, meta, footer);
    moviesList.appendChild(card);
  }
}

function updateGenreOptions(movies) {
  const currentSelection = genreFilter.value;
  const genres = [...new Set(movies.map((m) => m.genre))].sort();

  genreFilter.innerHTML = '<option value="">All genres</option>';
  for (const genre of genres) {
    const option = document.createElement('option');
    option.value = genre;
    option.textContent = genre;
    genreFilter.appendChild(option);
  }

  genreFilter.value = genres.includes(currentSelection) ? currentSelection : '';
}

async function loadMovies(genre = '', refreshGenres = false) {
  try {
    const url = genre
      ? `/api/movies?genre=${encodeURIComponent(genre)}`
      : '/api/movies';

    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      showError(data.error || 'Failed to load movies');
      return;
    }

    if (refreshGenres) {
      updateGenreOptions(data);
    }

    renderMovies(data);
  } catch {
    showError('Could not connect to the server.');
  }
}

genreFilter.addEventListener('change', () => {
  loadMovies(genreFilter.value);
});

movieForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideError();

  const payload = {
    title: titleInput.value,
    genre: genreInput.value,
    year: yearInput.value === '' ? null : Number(yearInput.value),
    myRating: ratingInput.value === '' ? null : Number(ratingInput.value),
    watched: watchedInput.checked
  };

  try {
    const res = await fetch('/api/movies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (!res.ok) {
      showError(data.error || 'Failed to add movie');
      return;
    }

    movieForm.reset();
    genreFilter.value = '';
    await loadMovies('', true);
  } catch {
    showError('Network error while adding movie.');
  }
});

loadMovies('', true);