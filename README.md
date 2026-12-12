# Parkdale Animation

**Parkdale Animation** is a **React-based animation** application that visualizes live plant equipment on TV screens and dashboards. Built with the React framework, it animates RGV, robot, pallet station, accumulator, stacker, turntable, and YCP movement and status in real time.

A Python Flask backend feeds the animation with live PLC data (via MySQL and Socket.IO) so the React UI stays in sync with the shop floor.

---

## Use Case

This project is an **interactive plant-layout animation** (React) shown on production TVs and operator screens. It helps teams see equipment position, run status, and alarms without standing at the machine.

| Audience | What they see |
|---|---|
| Production / control room TVs | Full plant layout animation (`/total-layout`), loop conveyors (`/loop-tv`), pallet/cone views |
| Maintenance | Dashboard (`/maintenance_TV`), live and historical alarms |
| Operations | Slideshow screens, station status, process/run indicators |

**Flow:** PLC tags → Python PLC collectors → MySQL (`parkdale_animation`) → Flask API + Socket.IO → **React animation UI**

---

## Technology Stack

| Layer | Technology |
|---|---|
| Animation UI (frontend) | **React 18** (Create React App), React Router, Framer Motion, Tailwind CSS, MUI |
| Backend API | Python, Flask, Flask-CORS, Flask-SocketIO |
| Realtime | Socket.IO (server ↔ React client) |
| Database | MySQL / MariaDB |
| PLC / industrial | pylogix, pymodbus, pycomm3 (Allen-Bradley / Modbus) |
| Auth | JWT (PyJWT), bcrypt |
| Other | Axios, Formik + Yup, Chart.js, react-pdf |

---

## Libraries

### Frontend (`frontend/package.json`)

- **UI:** `@mui/material`, `@mui/icons-material`, `@mui/x-date-pickers`, `@emotion/react`, `@emotion/styled`, Tailwind CSS
- **Data / forms:** `axios`, `formik`, `yup`, `dayjs`, `lodash.debounce`, `material-react-table`
- **Realtime / motion / charts:** `socket.io-client`, `framer-motion`, `react-chartjs-2`
- **Docs / routing:** `react-pdf`, `pdfjs-dist`, `react-router-dom`, `react-toastify`

### Backend (`server/requirements.txt`)

- **Web:** `flask`, `Flask-Cors`, `Flask-SocketIO`, `python-socketio`, `python-engineio`
- **DB / security:** `PyMySQL`, `PyJWT`, `bcrypt`, `python-dotenv`
- **PLC:** `pylogix`, `pymodbus` (also `pycomm3` for `masterPLC.py` — install separately if needed)
- **Utils:** `pytz`, `Werkzeug`

---

## Project Structure

```
parkdale_animation/
├── frontend/                      # React TV / dashboard UI
│   ├── package.json
│   ├── tailwind.config.js
│   └── src/
│       ├── App.js                 # Routes
│       ├── Comman.js              # API base URL (port 3405)
│       ├── Components/            # Shared UI (PDF viewer, protected route, etc.)
│       ├── SignIn/                # Login screens / API
│       ├── ErrorPage/             # 404 / 500
│       ├── Styles/                # Theme helpers
│       ├── testing/               # AGV controller test UI
│       └── tv_platform/           # Main shop-floor screens
│           ├── total_layout/      # Full plant animation (RGV, robot, YCP, …)
│           ├── loop1_loop2/       # Loop conveyor TV
│           ├── pallet__cone_view/ # Pallet / cone filling views
│           ├── Dashboard/         # Maintenance TV
│           ├── AlarmPage.jsx
│           ├── LiveAlarmPage.jsx
│           └── SlideShow*.jsx
│
├── server/                        # Flask API + PLC services
│   ├── parkdale_animation_index.py  # Main API entry (port 3405)
│   ├── masterPLC.py                 # PLC tag reader (pycomm3)
│   ├── animation_data.py
│   ├── config.json                  # DB + company folder paths
│   ├── requirements.txt
│   └── src/
│       ├── connection.py          # MySQL helper
│       ├── route/                 # Flask blueprints (auth, live data, PDF)
│       ├── controller/            # Business logic for live feeds
│       ├── middleware/
│       ├── extra/                 # Security helpers
│       ├── automail/              # Email utilities
│       └── PLCserver/             # PLC polling / animation writers
│
├── parkdale_animation.sql         # Database schema + seed data
├── .gitignore
└── README.md
```

### Main frontend routes

| Path | Screen |
|---|---|
| `/total-layout` | Full plant layout (default) |
| `/loop-tv` | Loop conveyor TV |
| `/maintenance_TV` | Maintenance dashboard |
| `/alarm-page` / `/live-alarm-page` | Alarms |
| `/pallet-cone-view` | Pallet / cone view |
| `/slideshow-screen`, `/sl` | Slideshow |
| `/screen1`, `/agv-controller` | Extra / test screens |

### Main backend API (prefix `/api`)

Live equipment endpoints under `rgvLiveRoute` (examples):

- `/api/connect-with-rgv1`
- `/api/connect-with-robo`
- `/api/connect-with-pallet-station`
- `/api/connect-with-accumulator`
- `/api/connect-with-stacker`
- `/api/connect-with-turn-table`
- `/api/connect-with-ycp`
- `/api/connect-with-live-alarm-data`
- `/api/history-alarm-data`

Also: user/auth routes and PDF routes. Socket.IO runs on the same Flask process.

---

## Prerequisites

- **Node.js** 16+ (npm)
- **Python** 3.9+ (recommended)
- **MySQL / MariaDB**
- Network access to plant PLCs (for live data; optional for UI-only testing against DB)

---

## Setup & Run (local)

### 1. Database

```bash
mysql -u root -p < parkdale_animation.sql
```

Edit `server/config.json`:

```json
{
  "host": "localhost",
  "port": 3306,
  "user": "root",
  "password": "YOUR_PASSWORD",
  "database": "parkdale_animation",
  "CompanyFolder": "D:\\path\\to\\company\\files"
}
```

### 2. Backend

```bash
cd server
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
# source venv/bin/activate

pip install -r requirements.txt
# If you run masterPLC.py:
# pip install pycomm3

python parkdale_animation_index.py
```

API listens on **`http://0.0.0.0:3405`**.

Optional PLC collectors (run from `server` or `server/src/PLCserver` as designed for each script):

```bash
python masterPLC.py
# or individual PLCserver animation scripts, e.g.
# python src/PLCserver/plc_rgv_robo_animation.py
```

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

Dev server runs on **port `3696`**. The UI calls the API at `hostname:3405/api` (see `frontend/src/Comman.js`).

Open: `http://localhost:3696/total-layout`

### Ports summary

| Service | Port |
|---|---|
| React (dev) | 3696 |
| Flask API + Socket.IO | 3405 |
| MySQL | 3306 (default) |
| Modbus TCP (PLC) | 502 (default) |

---

## On-Site Deployment

Typical plant-floor install: one Windows (or Linux) server on the OT/IT network, MySQL local or shared, TVs pointing at the frontend URL.

### 1. Database on site

- Install MySQL/MariaDB.
- Import `parkdale_animation.sql`.
- Point `server/config.json` at the on-site DB host, credentials, and `CompanyFolder` path for company/static files.

### 2. Backend service

1. Deploy the `server/` folder to the site machine.
2. Create a venv and install `requirements.txt`.
3. Run `parkdale_animation_index.py` as a persistent service (Windows Service / NSSM / Task Scheduler, or `systemd` on Linux).
4. Keep PLC collector scripts (`masterPLC.py`, `src/PLCserver/*`) running if live tags must be written to MySQL.
5. Ensure firewall allows **TCP 3405** from TV clients / frontend host.
6. Confirm PLC IPs and Modbus/EtherNet/IP reachability from this host.

Example Windows NSSM-style idea:

- Application: `...\server\venv\Scripts\python.exe`
- Arguments: `parkdale_animation_index.py`
- Startup directory: `...\server`

### 3. Frontend build

```bash
cd frontend
npm install
npm run build
```

Serve the `frontend/build` folder with IIS, nginx, or any static host on the plant network.

**IIS (common on site):**

1. Create a site (e.g. port 80 or 3696).
2. Physical path → `frontend/build`.
3. Install **URL Rewrite** + `web.config` for SPA fallback to `index.html`.
4. Open the site from TVs: `http://<server-ip>/total-layout`.

**nginx example:**

```nginx
server {
  listen 80;
  root /var/www/parkdale/frontend/build;
  index index.html;

  location / {
    try_files $uri /index.html;
  }
}
```

### 4. Network notes

- Frontend API base is `protocol://hostname:3405/api`. Host TVs and API so that hostname resolves to the API machine (same host or DNS/hosts entry).
- Socket.IO must reach port **3405** (do not block WebSocket upgrades on reverse proxies).
- For HTTPS at the edge, terminate TLS on IIS/nginx and proxy `/api` (and Socket.IO) to `127.0.0.1:3405`.

### 5. Smoke check on site

1. MySQL has live rows updating when PLC scripts run.
2. `http://<api-host>:3405/api/...` returns data.
3. Browser/TV opens the UI and layout/alarms update without console network errors.

---

## Environment Tips

- Optional API env: `PORT` (defaults to 3405) via `.env` next to the Flask app.
- Do not commit secrets (`config.json` passwords, SMTP credentials, tokens). Prefer site-local config outside git where possible.
- `.gitignore` already excludes `node_modules`, `build`, `venv`, logs, and env-like files.
