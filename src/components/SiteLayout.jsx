import { Link, Outlet } from "react-router-dom";
import Navigation from "./Navigation.jsx";

export default function SiteLayout() {
  return (
    <div className="site">
      <header className="site-header">
        <Link className="brand" to="/">
          Nexus
        </Link>
        <Navigation />
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">Nexus Space-Tech Club · MUJ</footer>
    </div>
  );
}
