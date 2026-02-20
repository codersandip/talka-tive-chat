// Central API configuration
// All backend URLs are derived from the single VITE_API_URL env variable.

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default API_URL;
