import "./MovieCard.css";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

export default function MovieCard(props) {
    const cardRef = useRef(null);
    const [descriptionDirection, setDescriptionDirection] = useState("goLeft");
    const [caretClass, setCaretClass] = useState("fa-solid fa-caret-left");

    const moviePath = encodeURIComponent(props.name || "");

    useEffect(() => {
        const card = cardRef.current;

        if (!card) {
            return undefined;
        }

        const handleMouseEnter = () => {
            const cardPosition = card.getBoundingClientRect();

            if (cardPosition.left > 500) {
                setDescriptionDirection("goLeft");
                setCaretClass("fa-solid fa-caret-right");
            } else {
                setDescriptionDirection("goRight");
                setCaretClass("fa-solid fa-caret-left");
            }
        };

        card.addEventListener("mouseenter", handleMouseEnter);

        return () => {
            card.removeEventListener("mouseenter", handleMouseEnter);
        };
    }, []);

    return (
        <div className="Card" ref={cardRef}>
            <Link to={`/Watch/${moviePath}`} style={{ textDecoration: "none" }}>
                <img
                    className="cardImg"
                    src={props.src}
                    alt={props.name ? `${props.name} poster` : "Movie poster"}
                />
            </Link>

            <div className="CardsInfo">
                <h5>{props.name}</h5>
                <h6 className="category">{props.category}</h6>
            </div>

            <span className="rating">{props.rating}</span>

            <Link to={`/Watch/${moviePath}`} style={{ textDecoration: "none" }}>
                <div className="Play">
                    <i className="fa-solid fa-circle-play" aria-hidden="true" />
                </div>
            </Link>

            <div className={`description ${descriptionDirection}`}>
                <div className="desc">
                    <i className={caretClass} aria-hidden="true" />
                    <div className="CardsInfo">
                        <h5 className="des">{props.name}</h5>
                        <h6 className="category">{props.category}</h6>
                    </div>
                    <span className="ratingdes">{props.rating}</span>
                    <p className="descriptionPara desc">
                        {props.description || "No description is available for this movie."}
                    </p>
                    <Link to={`/Watch/${moviePath}`} style={{ textDecoration: "none" }}>
                        <button className="Watch desc" type="button">
                            WATCH NOW
                        </button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
