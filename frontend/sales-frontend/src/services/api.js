import axios from "axios";
 
const API = axios.create({
  baseURL: "http://127.0.0.1:5000",
});
 
// FIX: Automatically attach token to every request
// No more manual Authorization headers in every component
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
 
// FIX: Global response interceptor — auto logout on 401
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);
 
export default API