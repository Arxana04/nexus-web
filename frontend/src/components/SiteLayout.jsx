import { useRef } from "react";
import HomeFooter from "../pages/home/components/HomeFooter.jsx";
import { useReveal } from "../pages/home/components/fx.jsx";
import { Link, Outlet, useMatch } from "react-router-dom";
import HomeHeader from "../pages/home/components/HomeHeader.jsx";
import Starfield from "../pages/home/components/Starfield.jsx";
import Navigation from "./Navigation.jsx";

function TeamFooter() {
  const root = useRef(null);
  useReveal(root);
  return (
    <div className="nx-home team-footer" ref={root}>
      <HomeFooter />
    </div>
  );
}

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
      {isTeam ? (
        <TeamFooter />
      ) : (
        <footer className="site-footer">Nexus Space-Tech Club · MUJ</footer>
      )}
    </div>
  );
}
