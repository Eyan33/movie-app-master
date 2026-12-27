import "./CategoryMovies.css";
import MoviesHeaderContainer from "./MoviesHeaderContainer";
import CardsContainer from "./CardsContainer";
import MovieCard from "./MovieCard";
import { useEffect, useState } from "react";
import api from "../api";

export default function CategoryMovies(props) {
    const [movies, setMovies] = useState([]);

    useEffect(() => {
        const controller = new AbortController();

        const getMovies = async () => {
            try {
                const isNewReleases = props.type === "New Releases";
                const offset = isNewReleases
                    ? Math.floor(Math.random() * 652)
                    : 0;

                const endpoint = isNewReleases
                    ? "/api/movies"
                    : `/api/movies/category/${encodeURIComponent(props.type)}`;

                const { data } = await api.get(endpoint, {
                    params: { offset, limit: 4 },
                    signal: controller.signal
                });

                if (data?.success && Array.isArray(data.data)) {
                    setMovies(data.data);
                } else {
                    setMovies([]);
                }
            } catch (error) {
                if (error.name !== "CanceledError" && error.name !== "AbortError") {
                    setMovies([]);
                    console.error("Unable to load category movies:", error);
                }
            }
        };

        getMovies();

        return () => {
            controller.abort();
        };
    }, [props.type]);

    return (
        <div id="newMoviesContainer">
            <MoviesHeaderContainer type={props.type} />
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
        </div>
    );
}
