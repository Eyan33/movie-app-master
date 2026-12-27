
const express = require("express");
const path = require("path");
const { readFile } = require("fs").promises;
const cors = require("cors");

// Load backend/.env during local development; production hosts provide env vars.
try {
    require("node:process").loadEnvFile(path.join(__dirname, ".env"));
} catch (error) {
    if (error.code !== "ENOENT") {
        throw error;
    }
}

const app = express();
const PORT = process.env.PORT || 5000;

// Render runs the application behind one trusted reverse proxy.
// This lets Express identify client IPs correctly for rate limiting.
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// In-memory rate limit for TMDB-backed endpoints.
// This is a per-instance safeguard; use a shared store if the app is scaled
// to multiple backend instances.
const tmdbRequestCounts = new Map();
const TMDB_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const TMDB_RATE_LIMIT_MAX_REQUESTS = 120;

function limitTmdbRequests(req, res, next) {
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    let clientLimit = tmdbRequestCounts.get(clientIp);

    if (!clientLimit || now >= clientLimit.resetAt) {
        clientLimit = {
            count: 0,
            resetAt: now + TMDB_RATE_LIMIT_WINDOW_MS
        };
        tmdbRequestCounts.set(clientIp, clientLimit);
    }

    clientLimit.count += 1;

    // Remove expired entries periodically when the map grows.
    if (tmdbRequestCounts.size > 1000) {
        for (const [ip, limit] of tmdbRequestCounts.entries()) {
            if (now >= limit.resetAt) {
                tmdbRequestCounts.delete(ip);
            }
        }
    }

    if (clientLimit.count > TMDB_RATE_LIMIT_MAX_REQUESTS) {
        const retryAfterSeconds = Math.max(
            1,
            Math.ceil((clientLimit.resetAt - now) / 1000)
        );

        res.set("Retry-After", String(retryAfterSeconds));
        return res.status(429).json({
            success: false,
            message: "Too many TMDB requests. Please try again later."
        });
    }

    return next();
}

const allowedOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        // Allow server-to-server and command-line requests without an Origin header.
        if (!origin) {
            return callback(null, true);
        }

        // Allow configured frontend origins in every environment.
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        // Allow localhost only during local development.
        const isLocalDevelopment =
            process.env.NODE_ENV !== "production" &&
            /^http:\/\/localhost(:\d+)?$/.test(origin);

        if (isLocalDevelopment) {
            return callback(null, true);
        }

        return callback(new Error("Origin is not allowed by CORS."));
    }
}));
app.use(express.json());

// Load movies from the correct location regardless of the terminal directory.
const moviesFile = path.join(__dirname, "data", "movies.json");

let moviesCache = null;

async function getMovies() {
    if (!moviesCache) {
        const file = await readFile(moviesFile, "utf8");
        moviesCache = JSON.parse(file);
    }

    return moviesCache;
}

// Validate pagination parameters.
function getPagination(req) {
    const offset = Number.parseInt(req.query.offset ?? "0", 10);
    const limit = Number.parseInt(req.query.limit ?? "20", 10);

    if (
        !Number.isInteger(offset) ||
        !Number.isInteger(limit) ||
        offset < 0 ||
        limit < 1 ||
        limit > 100
    ) {
        return null;
    }

    return { offset, limit };
}

// Health check.
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "WeedyMovies API is running."
    });
});

// Get available categories.
app.get("/api/movies/category", (req, res) => {
    const categories = [
        "Excitement", "Action", "Animation", "Historical",
        "Biography", "Drama", "Adventure", "Comedia",
        "Musical", "Fantasy", "Crime", "War", "Family",
        "Sci-Fi", "Horror", "Romance", "Sports",
        "Documentary", "Western", "Mystery"
    ];

    if ("categoryList" in req.query) {
        return res.status(200).json({
            success: true,
            data: categories
        });
    }

    return res.status(400).json({
        success: false,
        message: "Please request the categoryList query parameter."
    });
});

// Get movies by category.
app.get("/api/movies/category/:category", async (req, res, next) => {
    try {
        const pagination = getPagination(req);

        if (!pagination) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters."
            });
        }

        const movies = await getMovies();

        const data = movies
            .filter(movie =>
                movie.category?.toLowerCase() ===
                req.params.category.toLowerCase()
            )
            .slice(
                pagination.offset,
                pagination.offset + pagination.limit
            );

        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        next(error);
    }
});

// Search movies by title.
app.get("/api/movies/search/:title", async (req, res, next) => {
    try {
        const movies = await getMovies();
        const searchTerm = req.params.title.trim().toLowerCase();

        const data = movies.filter(movie =>
            movie.title.trim().toLowerCase().includes(searchTerm)
        );

        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        next(error);
    }
});

// Get one movie by title.
app.get("/api/movies/:title", async (req, res, next) => {
    try {
        const movies = await getMovies();

        const movie = movies.find(
            item =>
                item.title.trim().toLowerCase() ===
                req.params.title.trim().toLowerCase()
        );

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: `No movie found with title: ${req.params.title}`
            });
        }

        return res.status(200).json({
            success: true,
            data: movie
        });
    } catch (error) {
        next(error);
    }
});

// Get all movies with pagination.
app.get("/api/movies", async (req, res, next) => {
    try {
        const pagination = getPagination(req);

        if (!pagination) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters."
            });
        }

        const movies = await getMovies();

        const data = movies.slice(
            pagination.offset,
            pagination.offset + pagination.limit
        );

        return res.status(200).json({
            success: true,
            total: movies.length,
            offset: pagination.offset,
            limit: pagination.limit,
            data
        });
    } catch (error) {
        next(error);
    }
});

// TMDB v3 API access. Keep the API key on the server, never in frontend code.
async function tmdbRequest(endpoint, params = {}) {
    const apiKey = process.env.TMDB_API_KEY;

    if (!apiKey) {
        const error = new Error("TMDB is not configured. Add TMDB_API_KEY to backend/.env.");
        error.status = 503;
        throw error;
    }

    const url = new URL(`https://api.themoviedb.org/3${endpoint}`);
    url.searchParams.set("api_key", apiKey);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    const response = await fetch(url, {
        method: "GET",
        headers: {
            accept: "application/json"
        },
        signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
        const error = new Error("TMDB request failed.");
        error.status = response.status === 404 ? 404 : 502;
        throw error;
    }

    return response.json();
}

// Search TMDB for movies. Adult results are excluded.
app.get("/api/tmdb/search", limitTmdbRequests, async (req, res, next) => {
    try {
        const query = String(req.query.query || "").trim();

        if (query.length < 2 || query.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Search query must be between 2 and 100 characters."
            });
        }

        const data = await tmdbRequest("/search/movie", {
            query,
            include_adult: "false",
            language: "en-US",
            page: "1"
        });

        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        next(error);
    }
});

// Get TMDB movie details and its available video metadata in one request.
app.get("/api/tmdb/movies/:id", limitTmdbRequests, async (req, res, next) => {
    try {
        const movieId = String(req.params.id);

        if (!/^\d+$/.test(movieId)) {
            return res.status(400).json({
                success: false,
                message: "A valid TMDB movie ID is required."
            });
        }

        const data = await tmdbRequest(`/movie/${movieId}`, {
            language: "en-US",
            append_to_response: "videos"
        });

        const videos = Array.isArray(data.videos?.results)
            ? data.videos.results
            : [];

        const trailers = videos
            .filter(video =>
                video.site === "YouTube" &&
                ["Trailer", "Teaser"].includes(video.type) &&
                video.key
            )
            .sort((a, b) => Number(Boolean(b.official)) - Number(Boolean(a.official)));

        return res.status(200).json({
            success: true,
            data: {
                ...data,
                trailers
            }
        });
    } catch (error) {
        next(error);
    }
});

// Unknown API routes.
app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
});

// Central error handler.
app.use((error, req, res, next) => {
    if (error.name === "TimeoutError") {
        return res.status(504).json({
            success: false,
            message: "TMDB request timed out. Please try again."
        });
    }

    const status = Number.isInteger(error.status) ? error.status : 500;
    console.error(error.message);

    res.status(status).json({
        success: false,
        message: status === 503
            ? error.message
            : status === 404
                ? "Movie not found on TMDB."
                : status === 400
                    ? error.message
                    : "Unable to retrieve movie data right now."
    });
});

// Start server after registering routes.
app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}.`);
});
