import "./SearchNav.css";
import { useEffect, useRef, useState } from "react";
import logo from "../pics/EL MAHDI BOUZKOURA.jpg";
import { Link } from "react-router-dom";
import api from "../api";
import SearchCard from "./SearchCard";

export default function SearchNav() {
    const nav = useRef(null);
    const lastScrollY = useRef(0);

    const [searchTerm, setSearchTerm] = useState("");
    const [moviesSearch, setMoviesSearch] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Hide the navigation bar while scrolling down and restore it while scrolling up.
    useEffect(() => {
        const handleScroll = () => {
            const currentScroll = window.scrollY;

            if (nav.current) {
                if (currentScroll > lastScrollY.current && currentScroll > 80) {
                    nav.current.style.transform = "translateY(-100%)";
                    setShowSuggestions(false);
                } else {
                    nav.current.style.transform = "translateY(0)";
                }
            }

            lastScrollY.current = Math.max(currentScroll, 0);
        };

        window.addEventListener("scroll", handleScroll, { passive: true });

        return () => {
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    // Search after the user pauses typing instead of sending a request on every key press.
    useEffect(() => {
        const term = searchTerm.trim();

        if (term.length < 2) {
            setMoviesSearch([]);
            return undefined;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const { data } = await api.get(
                    `/api/movies/search/${encodeURIComponent(term)}`,
                    { signal: controller.signal }
                );

                if (data?.success && Array.isArray(data.data)) {
                    setMoviesSearch(data.data.slice(0, 20));
                } else {
                    setMoviesSearch([]);
                }
            } catch (error) {
                if (error.name !== "CanceledError" && error.name !== "AbortError") {
                    setMoviesSearch([]);
                }
            }
        }, 300);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [searchTerm]);

    const openSmallMenu = () => {
        const sidebar = document.getElementById("small_aside");
        if (sidebar) {
            sidebar.style.display = "block";
        }
    };

    return (
        <nav id="searchNav" ref={nav}>
            <ul id="navContainer">
                <i
                    className="fa-solid fa-bars"
                    role="button"
                    tabIndex={0}
                    aria-label="Open navigation menu"
                    onClick={openSmallMenu}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openSmallMenu();
                        }
                    }}
                />

                <li id="logoContainer">
                    <Link to="/" style={{ textDecoration: "none" }}>
                        <h3 id="logo">WeedyMovies</h3>
                    </Link>
                </li>

                <li id="searchContainer">
                    <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                    <input
                        type="search"
                        id="searchInput"
                        placeholder="Search Movies"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => {
                            window.setTimeout(() => setShowSuggestions(false), 150);
                        }}
                        aria-label="Search movies"
                        autoComplete="off"
                    />

                    <div
                        className="searchSuggestions"
                        style={{ display: showSuggestions ? "block" : "none" }}
                    >
                        {moviesSearch.map((movie) => (
                            <SearchCard
                                key={movie._id || movie.id || movie.title}
                                src={movie.img}
                                name={movie.title}
                                category={movie.category}
                            />
                        ))}
                    </div>
                </li>

                <li id="picContainer">
                    <img src={logo} id="profileImg" alt="Profile" />
                </li>
            </ul>
        </nav>
    );
}
