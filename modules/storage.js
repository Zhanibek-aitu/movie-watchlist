import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, '..', 'data', 'movies.json');

export async function getAll() {
  try {
    const raw = await readFile(DATA_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await mkdir(path.dirname(DATA_PATH), { recursive: true });
      await writeFile(DATA_PATH, '[]', 'utf8');
      return [];
    }
    throw error;
  }
}

export async function getById(id) {
  const movies = await getAll();
  return movies.find((movie) => String(movie.id) === String(id)) ?? null;
}

export async function create(movieData) {
  const movies = await getAll();
  const newMovie = {
    id: randomUUID(),
    title: movieData.title,
    year: movieData.year,
    genre: movieData.genre,
    myRating: movieData.myRating,
    watched: movieData.watched
  };
  movies.push(newMovie);
  await writeFile(DATA_PATH, JSON.stringify(movies, null, 2), 'utf8');
  return newMovie;
}