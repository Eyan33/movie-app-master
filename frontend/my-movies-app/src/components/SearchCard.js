import "./SearchCard.css";
import { Link } from "react-router-dom";

export default function SearchCard(props) {
    const moviePath = encodeURIComponent(props.name || "");

    return (
        <Link
            style={{ textDecoration: "none" }}
            to={`/Watch/${moviePath}`}
        >
            <div className="SearchCardContainer">
                <img
                    src={props.src}
                    className="searchImg"
                    alt={props.name ? `${props.name} poster` : "Movie poster"}
                />
                <div>
                    <h5>{props.name}</h5>
                    <h6 className="searchCat">{props.category}</h6>
                </div>
            </div>
        </Link>
    );
}
