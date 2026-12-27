import "./Watch.css";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import SearchNav from "./SearchNav";
import Dashboard from "./Dashboard";
import api from "../api";

export default function Watch() {
    const { movieName } = useParams();
    const [movie, setMovie] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const getMovie = async () => {
            setLoading(true);
            setError("");
            setMovie(null);

            try {
                const { data } = await api.get(
                    `/api/movies/${encodeURIComponent(movieName || "")}`,
                    { signal: controller.signal }
                );

                if (data?.success && data.data) {
                    setMovie(data.data);
                } else {
                    setError(data?.message || "Movie could not be found.");
                }
            } catch (requestError) {
                if (
                    requestError.name !== "CanceledError" &&
                    requestError.name !== "AbortError"
                ) {
                    setError("Unable to load this movie. Check your connection and try again.");
                    console.error("Unable to load movie:", requestError);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        if (movieName) {
            getMovie();
        } else {
            setError("No movie was selected.");
            setLoading(false);
        }

        return () => {
            controller.abort();
        };
    }, [movieName]);

    return (
        <>
            <SearchNav />
            <Dashboard />
            <div id="watchMovieContainer">
                {loading && <p>Loading movie...</p>}
                {!loading && error && <p role="alert">{error}</p>}
                {!loading && movie?.streaming && (
                    <iframe
                        scrolling="no"
                        src={movie.streaming}
                        title={movie.title ? `Watch ${movie.title}` : "Movie player"}
                        sandbox="allow-scripts"
                    />
                )}
                {!loading && movie && !movie.streaming && (
                    <p role="alert">A player is not available for this movie.</p>
                )}
            </div>
        </>
    );
}
