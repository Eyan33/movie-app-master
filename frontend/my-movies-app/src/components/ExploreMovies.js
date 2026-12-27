import "./ExploreMovies.css";
import Dashboard from "./Dashboard";
import { useEffect, useState } from "react";
import SearchNav from "./SearchNav";
import MovieCard from "./MovieCard";
import CardsContainer from "./CardsContainer";
import { useParams } from "react-router-dom";
import api from "../api";

const PAGE_SIZE = 8;

export default function ExploreMovies() {
    const { category } = useParams();
    const [page, setPage] = useState(0);
    const [movies, setMovies] = useState([]);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Reset pagination and displayed movies whenever the selected category changes.
    useEffect(() => {
        setPage(0);
        setMovies([]);
        setHasMore(true);
        setError("");
    }, [category]);

    useEffect(() => {
        const controller = new AbortController();

        const getMovies = async () => {
            setLoading(true);
            setError("");

            try {
                const { data } = await api.get(
                    `/api/movies/category/${encodeURIComponent(category || "")}`,
                    {
                        params: {
                            offset: page * PAGE_SIZE,
                            limit: PAGE_SIZE
                        },
                        signal: controller.signal
                    }
                );

                if (data?.success && Array.isArray(data.data)) {
                    setMovies((currentMovies) => (
                        page === 0
                            ? data.data
                            : [...currentMovies, ...data.data]
                    ));
                    setHasMore(data.data.length === PAGE_SIZE);
                } else {
                    if (page === 0) {
                        setMovies([]);
                    }
                    setHasMore(false);
                }
            } catch (requestError) {
                if (
                    requestError.name !== "CanceledError" &&
                    requestError.name !== "AbortError"
                ) {
                    setError("Could not load movies. Check your connection and try again.");
                    console.error("Unable to load movies:", requestError);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        if (category) {
            getMovies();
        }

        return () => {
            controller.abort();
        };
    }, [category, page]);

    return (
        <div className="Home">
            <SearchNav />
            <Dashboard index={1} />

            <div className="MoviesCont">
                <CardsContainer>
                    {movies.map((movie) => (
                        <MovieCard
                            key={movie._id || movie.id || movie.title}
                            name={movie.title}
                            rating={movie.rating}
                            category={movie.category}
                            src={movie.img}
                            description={movie.description}
                        />
                    ))}
                </CardsContainer>

                {error && <p role="alert">{error}</p>}

                {hasMore && (
                    <div className="btnShowContainer">
                        <button
                            className="ShowMoreMovies"
                            type="button"
                            onClick={() => setPage((currentPage) => currentPage + 1)}
                            disabled={loading}
                        >
                            {loading ? "Loading..." : "Show More"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
