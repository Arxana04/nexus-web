import { editingEnabled } from "./lib/api.js";
import Admin from "./pages/Admin.jsx";
import { Navigate, Route, Routes } from "react-router-dom";
import SiteLayout from "./components/SiteLayout.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import Events from "./pages/Events.jsx";
import Home from "./pages/Home.jsx";
import Projects from "./pages/Projects.jsx";
import Team from "./pages/Team.jsx";

export default function App() {
  return (
    <Routes>
      {editingEnabled && <Route path="/admin" element={<Admin />} />}
      <Route path="/missions" element={<Navigate to="/projects" replace />} />
      {/* The home and projects pages bring their own header and footer. */}
      <Route path="/" element={<Home />} />
      <Route path="/projects" element={<Projects />} />
      <Route element={<SiteLayout />}>
        <Route path="/about" element={<About />} />
        <Route path="/events" element={<Events />} />
        <Route path="/team" element={<Team />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
