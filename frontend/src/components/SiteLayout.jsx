import { Link, Outlet, useMatch } from "react-router-dom";
import HomeHeader from "../pages/home/components/HomeHeader.jsx";
import Starfield from "../pages/home/components/Starfield.jsx";
import Navigation from "./Navigation.jsx";

export default function SiteLayout() {
  const isTeam = useMatch("/team");
  return (
    <div className={isTeam ? "site team-site" : "site"}>
      {isTeam ? (
        <>
          <div className="team-space">
            <Starfield showSatellite={false} />
          </div>
          <div className="nx-home team-menu">
            <HomeHeader showWordmark />
          </div>
        </>
      ) : (
        <header className="site-header">
          <Link className="brand" to="/">
            Nexus
          </Link>
          <Navigation />
        </header>
      )}
      <main id="nx-main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">Nexus Space-Tech Club · MUJ</footer>
    </div>
  );
}
