import { useState, useEffect } from "react";
import api from "../api/client";
export default function Rating({ company }) {
  const [value, set] = useState(null);
  useEffect(() => {
    let active = true;
    function load() {
      if (company)
        api
          .get("/api/reviews", { params: { companyName: company } })
          .then(({ data }) => {
            if (active)
              set(
                data.reviews.length
                  ? "★ " + data.overall.toFixed(1) + " (" + data.reviews.length + ")"
                  : "No reviews",
              );
          })
          .catch(() => {});
    }
    function reload(e) {
      if (e.detail === company) load();
    }
    load();
    window.addEventListener("review-change", reload);
    return () => {
      active = false;
      window.removeEventListener("review-change", reload);
    };
  }, [company]);
  return <small className="text-emerald-700 font-medium">{value}</small>;
}
