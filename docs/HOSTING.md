# Team preview on GitHub Pages

React runs on GitHub Pages. FastAPI runs on [Render Free](https://render.com/docs/free) and connects to [Neon Free](https://neon.com/pricing) over TLS. Check both dashboards for usage limits. The API can take about a minute to wake after 15 minutes of inactivity. Use sample data for review. Individual accounts and an audit trail are still required for production.

## Set up once after merging

1. Create a dedicated free PostgreSQL project in [Neon](https://console.neon.tech/). Choose **Connect** and copy the direct PostgreSQL URL with SSL enabled. Keep it private.
2. In [Render](https://dashboard.render.com/), choose **New → Blueprint** and connect this repository on main. Review the free plan in [render.yaml](../render.yaml), supply the URL as `DATABASE_URL` and deploy. The startup command migrates the database and seeds the six pages. Local demonstration entries stay local.
3. Check `/api/health` on the new HTTPS service. Copy only the public origin, such as `https://your-service.onrender.com`. Keep the generated `ADMIN_TOKEN` in a password manager and grant access only to trusted editors. Rotate it in Render when membership changes. Anyone with this shared token can publish to every page.
4. A repository admin selects **GitHub Actions** in [Pages settings](https://github.com/Nexus-Web-Development/nexus-web/settings/pages). Add the public origin as the repository **variable** `VITE_API_URL` in [Actions variables](https://github.com/Nexus-Web-Development/nexus-web/settings/variables/actions). Never put database credentials or tokens in the frontend.
5. Run [CI](https://github.com/Nexus-Web-Development/nexus-web/actions/workflows/ci.yml) manually on main. Future pushes to main publish after tests pass. If the Pages domain changes, update Render's `FRONTEND_ORIGIN` to the new HTTPS origin without any path or trailing slash.

## Verify publishing

Open [Events](https://nexus-web-development.github.io/nexus-web/#/events) and [the editor](https://nexus-web-development.github.io/nexus-web/#/admin). Add a temporary entry, publish and switch back to Events. Visible pages check every 30 seconds and refresh when their tab becomes visible. Remove the test entry and clear the token.

If the API fails, visitors retain the last loaded content or see starter copy on first load. A missing API URL disables editing. To restore the static preview, remove the variable and rerun CI on main. To disable writes immediately, rotate the token on Render and keep its replacement private.
