# Kouravas Control Center

Build "Kouravas Control Center", a dark-mode feature-flag management console built on top of Flagsmith for Team Kouravas.

Include left-sidebar navigation with 6 views:

1. Overview: KPI cards (Total Projects, Active Flags, Environments, Live Sync Status) + quick flag toggle table.

2. Projects: Project cards showing active environments (Development, Production) and flag counts.

3. Feature Flags: Search bar, Environment selector (Development / Production), "Create New Flag" modal (ID, description, initial state), and instant ON/OFF toggle switches.

4. Environments: Side-by-side comparison table showing flag states across Development vs Production.

5. Release Monitoring: Rollout health gauge, active vs inactive flag ratio bar, and recent rollout velocity chart.

6. Activity History: Real-time audit feed showing who toggled or created flags and when.

Include a "Connection Settings" modal in the top-right where the user can enter:

- API Base URL (default: http://localhost:5000/api)

- Flagsmith Organisation API Token

- A "Test Connection" button

Route all API calls through a clean service file (`src/services/flagsmithApi.ts`) with mock fallback data when the backend is offline.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c02b7e15-1464-4194-86f5-244f58daae59).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
