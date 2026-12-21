import { Suspense, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "../pages/home/home.css";
import "./page.css";
import HomeFooter from "../pages/home/components/HomeFooter.jsx";
import HomeHeader from "../pages/home/components/HomeHeader.jsx";
import { useReveal } from "../pages/home/components/fx.jsx";
import { pages } from "../pages/home/data.js";

/** The header, footer and look of Home around every other public page. */
export default function SiteLayout() {
  const root = useRef(null);
  const { pathname } = useLocation();
  useReveal(root);
  useEffect(() => {
    const page = pages.find(({ to }) => to === pathname);
    document.title = page ? page.label + " · NEXUS MUJ" : "NEXUS MUJ";
  }, [pathname]);
  return (
    <div className="nx-home" ref={root}>
      <HomeHeader showWordmark />
      <main id="nx-main" tabIndex={-1}>
        <Suspense fallback={<div className="nx-page-wait" />}>
          <Outlet />
        </Suspense>
      </main>
      <HomeFooter />
    </div>
  );
}
