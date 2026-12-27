
const express = require("express");
const path = require("path");
const { readFile } = require("fs").promises;
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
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

// Unknown API routes.
app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
});

// Central error handler.
app.use((error, req, res, next) => {
    console.error(error);

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// Start server after registering routes.
app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}.`);
});
