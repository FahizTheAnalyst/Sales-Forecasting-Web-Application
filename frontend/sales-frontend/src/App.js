import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
 
import Login           from "./pages/Login";
import Register        from "./pages/Register";
import Dashboard       from "./pages/Dashboard";
import Forecast        from "./pages/Forecast";
import UploadDataset   from "./pages/UploadDataset";
import Datasets        from "./pages/Datasets";
import AdminPanel      from "./pages/AdminPanel";
import ProductForecast from "./pages/ProductForecast";
 
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/"         element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard"        element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/upload"           element={<ProtectedRoute><UploadDataset /></ProtectedRoute>} />
            <Route path="/datasets"         element={<ProtectedRoute><Datasets /></ProtectedRoute>} />
            <Route path="/forecast"         element={<ProtectedRoute><Forecast /></ProtectedRoute>} />
            <Route path="/product-forecast" element={<ProtectedRoute><ProductForecast /></ProtectedRoute>} />
            <Route path="/admin"            element={<ProtectedRoute adminOnly={true}><AdminPanel /></ProtectedRoute>} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}