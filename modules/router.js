import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAll, getById, create } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function sendJson(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function sendHtml(res, statusCode, html) {
  res.writeHead(statusCode, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function sendMethodNotAllowed(res, method, pathname, allowedMethods) {
  sendJson(
    res,
    405,
    { error: `Method ${method} not allowed on ${pathname}` },
    { Allow: allowedMethods.join(', ') }
  );
}

async function serveStatic(res, fileName, contentType) {
  const filePath = path.join(PUBLIC_DIR, fileName);
  const content = await readFile(filePath);
  res.writeHead(200, { 'Content-Type': contentType });
  res.end(content);
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const rawBody = Buffer.concat(chunks).toString('utf8').trim();

  if (!rawBody) {
    throw new Error('Request body is empty');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    throw new Error('Invalid JSON format in request body');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Request body must be a JSON object');
  }

  return parsed;
}

function validateMovie(data) {
  if (typeof data.title !== 'string' || data.title.trim().length === 0) {
    return 'Field "title" is required and must be a non-empty string';
  }

  if (typeof data.genre !== 'string' || data.genre.trim().length === 0) {
    return 'Field "genre" is required and must be a non-empty string';
  }

  const maxYear = new Date().getFullYear() + 5;
  if (
    typeof data.year !== 'number' ||
    !Number.isInteger(data.year) ||
    data.year < 1888 ||
    data.year > maxYear
  ) {
    return `Field "year" must be an integer between 1888 and ${maxYear}`;
  }

  if (
    typeof data.myRating !== 'number' ||
    !Number.isFinite(data.myRating) ||
    data.myRating < 1 ||
    data.myRating > 10
  ) {
    return 'Field "myRating" must be a number between 1 and 10';
  }

  if (typeof data.watched !== 'boolean') {
    return 'Field "watched" must be a boolean (true or false)';
  }

  return null;
}

export async function handleRequest(req, res) {
  const { pathname, searchParams } = new URL(req.url || '/', 'http://localhost');

  if (pathname === '/') {
    if (req.method !== 'GET') return sendMethodNotAllowed(res, req.method, pathname, ['GET']);
    return await serveStatic(res, 'index.html', 'text/html; charset=utf-8');
  }

  if (pathname === '/style.css') {
    if (req.method !== 'GET') return sendMethodNotAllowed(res, req.method, pathname, ['GET']);
    return await serveStatic(res, 'style.css', 'text/css; charset=utf-8');
  }

  if (pathname === '/app.js') {
    if (req.method !== 'GET') return sendMethodNotAllowed(res, req.method, pathname, ['GET']);
    return await serveStatic(res, 'app.js', 'application/javascript; charset=utf-8');
  }

  if (pathname === '/api/movies') {
    if (req.method === 'GET') {
      const movies = await getAll();
      const genreFilter = searchParams.get('genre');

      if (genreFilter && genreFilter.trim() !== '') {
        const target = genreFilter.trim().toLowerCase();
        const filtered = movies.filter((m) => m.genre.toLowerCase() === target);
        return sendJson(res, 200, filtered);
      }

      return sendJson(res, 200, movies);
    }

    if (req.method === 'POST') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (error) {
        return sendJson(res, 400, { error: error.message });
      }

      const validationError = validateMovie(body);
      if (validationError) {
        return sendJson(res, 400, { error: validationError });
      }

      const newMovie = await create({
        title: body.title.trim(),
        genre: body.genre.trim(),
        year: body.year,
        myRating: body.myRating,
        watched: body.watched
      });

      return sendJson(res, 201, newMovie);
    }

    return sendMethodNotAllowed(res, req.method, pathname, ['GET', 'POST']);
  }

  if (pathname.startsWith('/api/movies/')) {
    const rawId = pathname.slice('/api/movies/'.length);

    if (rawId.length > 0 && !rawId.includes('/')) {
      if (req.method !== 'GET') {
        return sendMethodNotAllowed(res, req.method, pathname, ['GET']);
      }

      const movieId = decodeURIComponent(rawId);
      const movie = await getById(movieId);

      if (!movie) {
        return sendJson(res, 404, { error: `Movie with id ${movieId} not found` });
      }

      return sendJson(res, 200, movie);
    }
  }

  if (pathname.startsWith('/api')) {
    return sendJson(res, 404, { error: `Route ${pathname} not found` });
  }

  return sendHtml(
    res,
    404,
    `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>404 Not Found</title></head>
<body style="font-family: sans-serif; padding: 40px;">
  <h1>404 - Page Not Found</h1>
  <p>The page <strong>${pathname}</strong> does not exist.</p>
  <a href="/">Go back home</a>
</body>
</html>`
  );
}