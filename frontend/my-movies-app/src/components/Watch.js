import "./Watch.css";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import SearchNav from "./SearchNav";
import Dashboard from "./Dashboard";
import api from "../api";

function normalizeTitle(value = "") {
    return value
        .toLowerCase()
        .replace(/\b(19|20)\d{2}\b/g, "")
        .replace(/[^a-z0-9]/g, "");
}

function getMovieYear(value = "") {
    return value.match(/\b(19|20)\d{2}\b/)?.[0] || "";
}

export default function Watch() {
    const { movieName } = useParams();
    const [movie, setMovie] = useState(null);
    const [tmdbMovie, setTmdbMovie] = useState(null);
    const [trailers, setTrailers] = useState([]);
    const [selectedTrailer, setSelectedTrailer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [trailerMessage, setTrailerMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const getMovieAndTrailers = async () => {
            setLoading(true);
            setError("");
            setTrailerMessage("");
            setMovie(null);
            setTmdbMovie(null);
            setTrailers([]);
            setSelectedTrailer(null);

            try {
                const { data: localResponse } = await api.get(
                    `/api/movies/${encodeURIComponent(movieName || "")}`,
                    { signal: controller.signal }
                );

                if (!localResponse?.success || !localResponse.data) {
                    setError(localResponse?.message || "Movie could not be found.");
                    return;
                }

                const localMovie = localResponse.data;
                setMovie(localMovie);

                // The local catalogue often includes the release year in its title.
                // Remove it for TMDB search, then use it to improve the match.
                const searchTitle = localMovie.title.replace(/\s*\b(19|20)\d{2}\b\s*$/, "").trim();
                const localYear = getMovieYear(localMovie.title);

                const { data: searchResponse } = await api.get("/api/tmdb/search", {
                    params: { query: searchTitle },
                    signal: controller.signal
                });

                const results = searchResponse?.data?.results || [];
                const matchingMovie = results.find((result) => {
                    const sameTitle = normalizeTitle(result.title) === normalizeTitle(searchTitle);
                    const sameYear = !localYear || result.release_date?.startsWith(localYear);
                    return sameTitle && sameYear;
                }) || results.find((result) =>
                    normalizeTitle(result.title) === normalizeTitle(searchTitle)
                ) || results[0];

                if (!matchingMovie?.id) {
                    setTrailerMessage("No matching TMDB record was found, so a trailer is not available.");
                    return;
                }

                const { data: detailsResponse } = await api.get(
                    `/api/tmdb/movies/${matchingMovie.id}`,
                    { signal: controller.signal }
                );

                const details = detailsResponse?.data;

                if (details) {
                    setTmdbMovie(details);
                    const availableTrailers = Array.isArray(details.trailers)
                        ? details.trailers
                        : [];

                    setTrailers(availableTrailers);
                    setSelectedTrailer(availableTrailers[0] || null);

                    if (availableTrailers.length === 0) {
                        setTrailerMessage("TMDB does not currently list an official YouTube trailer or teaser for this movie.");
                    }
                } else {
                    setTrailerMessage("Movie details could not be retrieved from TMDB.");
                }
            } catch (requestError) {
                if (
                    requestError.name !== "CanceledError" &&
                    requestError.name !== "AbortError"
                ) {
                    setTrailerMessage("Trailer information is temporarily unavailable.");
                    console.error("Unable to load movie or trailer:", requestError);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        if (movieName) {
            getMovieAndTrailers();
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
            <main id="watchMovieContainer">
                {loading && <p className="watchStatus">Loading movie and trailer...</p>}
                {!loading && error && <p className="watchStatus" role="alert">{error}</p>}

                {!loading && movie && (
                    <section className="watchContent">
                        <div className="watchMovieHeader">
                            {tmdbMovie?.poster_path && (
                                <img
                                    className="watchPoster"
                                    src={`https://image.tmdb.org/t/p/w342${tmdbMovie.poster_path}`}
                                    alt={`${tmdbMovie.title} poster`}
                                />
                            )}
                            <div className="watchMovieInfo">
                                <p className="watchEyebrow">NOW PLAYING · MOVIE DETAILS</p>
                                <h1>{tmdbMovie?.title || movie.title}</h1>
                                {tmdbMovie?.release_date && (
                                    <p className="watchReleaseYear">
                                        {tmdbMovie.release_date.slice(0, 4)}
                                    </p>
                                )}
                                <p className="watchOverview">
                                    {tmdbMovie?.overview || movie.description || "No description is available for this movie."}
                                </p>
                            </div>
                        </div>

                        <section className="watchTrailerSection" aria-labelledby="trailerHeading">
                            <div className="watchSectionHeading">
                                <div>
                                    <p className="watchEyebrow">OFFICIAL VIDEO</p>
                                    <h2 id="trailerHeading">Trailers &amp; Teasers</h2>
                                </div>
                                {trailers.length > 0 && (
                                    <span className="watchVideoCount">{trailers.length} available</span>
                                )}
                            </div>

                            {selectedTrailer ? (
                                <>
                                    <div className="watchVideoFrame">
                                        <iframe
                                            src={`https://www.youtube-nocookie.com/embed/${selectedTrailer.key}`}
                                            title={selectedTrailer.name || `${movie.title} trailer`}
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                            referrerPolicy="strict-origin-when-cross-origin"
                                            allowFullScreen
                                        />
                                    </div>
                                    <div className="watchSelectedVideo">
                                        <h3>{selectedTrailer.name}</h3>
                                        <span>
                                            {selectedTrailer.type}
                                            {selectedTrailer.official ? " · Official" : ""}
                                        </span>
                                    </div>
                                    {trailers.length > 1 && (
                                        <div className="watchTrailerList" aria-label="Choose a trailer">
                                            {trailers.map((trailer) => (
                                                <button
                                                    key={trailer.id || trailer.key}
                                                    type="button"
                                                    className={selectedTrailer.key === trailer.key ? "active" : ""}
                                                    onClick={() => setSelectedTrailer(trailer)}
                                                >
                                                    {trailer.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p className="watchStatus">{trailerMessage || "No trailer is available for this movie."}</p>
                            )}
                        </section>

                        <section className="watchFullMovieNotice">
                            <h2>Full Movie</h2>
                            <p>
                                Full-length playback is not configured for this title. It can be enabled
                                when an authorized streaming source is supplied by the rights holder.
                            </p>
                        </section>
                    </section>
                )}
            </main>
        </>
    );
}
