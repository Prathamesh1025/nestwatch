import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Home from "./pages/Home";
import Sitters from "./pages/Sitters";
import SitterDetail from "./pages/SitterDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import SitterProfileEdit from "./pages/SitterProfileEdit";
import Favorites from "./pages/Favorites";
import FamilyProfiles from "./pages/FamilyProfiles";
import Settings from "./pages/Settings";

function Private({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="full-center">
        <div className="spinner" aria-label="Loading workspace" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/sitters" element={<Sitters />} />
      <Route path="/sitters/:id" element={<SitterDetail />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/dashboard"
        element={
          <Private>
            <Dashboard />
          </Private>
        }
      />
      <Route
        path="/favorites"
        element={
          <Private role="parent">
            <Favorites />
          </Private>
        }
      />
      <Route
        path="/family"
        element={
          <Private role="parent">
            <FamilyProfiles />
          </Private>
        }
      />
      <Route
        path="/profile"
        element={
          <Private role="sitter">
            <SitterProfileEdit />
          </Private>
        }
      />
      <Route
        path="/settings"
        element={
          <Private>
            <Settings />
          </Private>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
