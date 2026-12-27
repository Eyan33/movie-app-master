import "./MoviesDisplayer.css";
import CategoryMovies from "./CategoryMovies";
import { useEffect, useState } from "react";
import api from "../api";

export default function MoviesDisplayer() {
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const controller = new AbortController();

        const getCategories = async () => {
            try {
                const { data } = await api.get("/api/movies/category?categoryList", {
                    signal: controller.signal
                });

                if (data?.success && Array.isArray(data.data)) {
                    setCategories(data.data);
                } else {
                    setCategories([]);
                }
            } catch (error) {
                if (error.name !== "CanceledError" && error.name !== "AbortError") {
                    setCategories([]);
                    console.error("Unable to load movie categories:", error);
                }
            }
        };

        getCategories();

        return () => {
            controller.abort();
        };
    }, []);

    return (
        <div className="MoviesCont">
            <CategoryMovies type="New Releases" />
            {categories.map((category) => (
                <CategoryMovies key={category} type={category} />
            ))}
        </div>
    );
}
