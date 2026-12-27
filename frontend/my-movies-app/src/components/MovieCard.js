import "./MovieCard.css";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

// Cache poster lookups so the same title is not searched repeatedly across pages.
const posterCache = new Map();

function normalizeTitle(value = "") {
    return value
        .toLowerCase()
        .replace(/\b(19|20)\d{2}\b/g, "")
        .replace(/[^a-z0-9]/g, "");
}

function getMovieYear(value = "") {
    return value.match(/\b(19|20)\d{2}\b/)?.[0] || "";
}

function getPosterLookup(title = "") {
    if (posterCache.has(title)) {
        return posterCache.get(title);
    }

    const lookup = (async () => {
        const year = getMovieYear(title);
        const searchTitle = title.replace(/\s*\b(19|20)\d{2}\b\s*$/, "").trim();

        if (!searchTitle) return "";

        try {
            const { data } = await api.get("/api/tmdb/search", {
                params: { query: searchTitle }
            });

            const results = data?.data?.results || [];
            const exactTitleMatches = results.filter((movie) =>
                normalizeTitle(movie.title) === normalizeTitle(searchTitle) &&
                movie.poster_path
            );

            const matchingMovie = (
                year
                    ? exactTitleMatches.find((movie) => movie.release_date?.startsWith(year))
                    : null
            ) || exactTitleMatches[0];

            return matchingMovie?.poster_path
                ? `https://image.tmdb.org/t/p/w500${matchingMovie.poster_path}`
                : "";
        } catch (error) {
            console.error(`Unable to load poster for "${title}":`, error);
            return "";
        }
    })();

    posterCache.set(title, lookup);
    return lookup;
}

export default function MovieCard(props) {
    const cardRef = useRef(null);
    const [descriptionDirection, setDescriptionDirection] = useState("goLeft");
    const [caretClass, setCaretClass] = useState("fa-solid fa-caret-left");
    const [poster, setPoster] = useState(props.src || "");
    const [posterFailed, setPosterFailed] = useState(false);

    const moviePath = encodeURIComponent(props.name || "");

    useEffect(() => {
        let active = true;
        setPoster(props.src || "");
        setPosterFailed(false);

        if (props.name) {
            getPosterLookup(props.name).then((imageUrl) => {
                if (active && imageUrl) {
                    setPoster(imageUrl);
                }
            });
        }

        return () => {
            active = false;
        };
    }, [props.name, props.src]);

    useEffect(() => {
        const card = cardRef.current;
        if (!card) return undefined;

        const handleMouseEnter = () => {
            const cardPosition = card.getBoundingClientRect();

            if (cardPosition.left > window.innerWidth / 2) {
                setDescriptionDirection("goLeft");
                setCaretClass("fa-solid fa-caret-right");
            } else {
                setDescriptionDirection("goRight");
                setCaretClass("fa-solid fa-caret-left");
            }
        };

        card.addEventListener("mouseenter", handleMouseEnter);
        return () => card.removeEventListener("mouseenter", handleMouseEnter);
    }, []);

    const handlePosterError = () => {
        if (poster && props.src && poster !== props.src) {
            setPoster(props.src);
            return;
        }
        setPosterFailed(true);
    };

    return (
        <article className="Card" ref={cardRef}>
            <Link to={`/Watch/${moviePath}`} className="cardPosterLink" aria-label={`View ${props.name}`}>
                {poster && !posterFailed ? (
                    <img
                        className="cardImg"
                        src={poster}
                        alt={props.name ? `${props.name} poster` : "Movie poster"}
                        loading="lazy"
                        onError={handlePosterError}
                    />
                ) : (
                    <div className="cardPosterFallback" role="img" aria-label={`Poster unavailable for ${props.name}`}>
                        <span className="posterFallbackMark">W</span>
                        <span>{props.name}</span>
                    </div>
                )}
            </Link>

            <div className="CardsInfo">
                <h5 title={props.name}>{props.name}</h5>
                <h6 className="category">{props.category}</h6>
            </div>

            {props.rating && <span className="rating">{props.rating}</span>}

            <Link to={`/Watch/${moviePath}`} className="Play" aria-label={`Open ${props.name}`}>
                <i className="fa-solid fa-circle-play" aria-hidden="true" />
            </Link>

            <div className={`description ${descriptionDirection}`}>
                <div className="desc">
                    <i className={caretClass} aria-hidden="true" />
                    <div className="CardsInfo">
                        <h5 className="des">{props.name}</h5>
                        <h6 className="category">{props.category}</h6>
                    </div>
                    {props.rating && <span className="ratingdes">{props.rating}</span>}
                    <p className="descriptionPara desc">
                        {props.description || "No description is available for this movie."}
                    </p>
                    <Link to={`/Watch/${moviePath}`} className="Watch desc">
                        VIEW DETAILS
                    </Link>
                </div>
            </div>
        </article>
    );
}
