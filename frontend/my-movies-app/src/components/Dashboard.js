import "./Dashboard.css";
import { useRef } from "react";
import { Link } from "react-router-dom";

export default function Dashboard({ index }) {
    const smallAside = useRef(null);

    const closeMobileMenu = () => {
        if (smallAside.current) {
            smallAside.current.style.display = "none";
        }
    };

    const openMobileMenu = () => {
        if (smallAside.current) {
            smallAside.current.style.display = "block";
        }
    };

    const navigation = (
        <>
            <Link
                to="/"
                className={index === 0 ? "dashboardLink active" : "dashboardLink"}
                style={{ textDecoration: "none" }}
                onClick={closeMobileMenu}
            >
                <li>
                    <span>Home</span>
                    <i className="fa-solid fa-arrow-right-long" aria-hidden="true" />
                </li>
            </Link>
            <Link
                to="/Explore"
                className={index === 1 ? "dashboardLink active" : "dashboardLink"}
                style={{ textDecoration: "none" }}
                onClick={closeMobileMenu}
            >
                <li>
                    <span>Explore</span>
                    <i className="fa-solid fa-arrow-right-long" aria-hidden="true" />
                </li>
            </Link>
        </>
    );

    return (
        <>
            <aside id="big_aside" aria-label="Main navigation">
                <ul>{navigation}</ul>
            </aside>

            <aside id="small_aside" ref={smallAside} aria-label="Mobile navigation">
                <div className="mobileSidebarHeader">
                    <h4>WeedyMovies</h4>
                    <button
                        type="button"
                        className="closeSidebar"
                        aria-label="Close navigation menu"
                        onClick={closeMobileMenu}
                    >
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <ul>{navigation}</ul>
            </aside>
        </>
    );
}
