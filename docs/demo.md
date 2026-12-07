# Demo: run the notes app locally (Windows, PowerShell)

These steps start MongoDB, the backend and the web client on your PC. They change no code.
Every command runs in **Windows PowerShell** from the repository root:

```powershell
cd <path-to-your-clone>
```

## Before you start

- Docker Desktop is running.
- Dependencies are installed. If `node_modules` is missing, run `npm install` once.
- **Port 3000 is free.** The backend must listen on port 3000, because the web dev server sends every `/api` call to
  `http://localhost:3000` (set in `web/vite.config.ts`). Check what is using the port:

  ```powershell
  Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
  docker ps --format "{{.Names}}  {{.Ports}}"
  ```

  If a container publishes `0.0.0.0:3000` (for example `focusflow-frontend-1` from another project), stop it for the demo
  with `docker stop <name>` and start it again afterwards with `docker start <name>`.

## 1. Start MongoDB

```powershell
docker compose up -d
docker compose ps
```

The `mongo` service should show `Up`, with port `27017` published.

## 2. Create `.env` (only if it does not exist yet)

```powershell
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
    (Get-Content .env) -replace '<database-name>', 'agents-sandbox' | Set-Content .env
}
Get-Content .env
```

Expected content:

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/agents-sandbox
```

`.env` is git-ignored. Never commit it.

## 3. Start the backend (terminal 1)

The backend reads `PORT` and `MONGODB_URI` from environment variables. It does not load `.env` by itself, so the
first command copies `.env` into this PowerShell session:

```powershell
Get-Content .env | Where-Object { $_ -match '^\s*[^#\s][^=]*=' } | ForEach-Object {
    $name, $value = $_ -split '=', 2
    Set-Item -Path "Env:$($name.Trim())" -Value $value.Trim()
}
npm run dev -w backend
```

Wait for: `API listening on http://localhost:3000`. Leave this terminal open.

## 4. Start the web client (terminal 2)

Open a second PowerShell window:

```powershell
cd <path-to-your-clone>
npm run dev -w web
```

Wait for: `Local:   http://localhost:5173/`. Leave this terminal open.

## 5. Try the API yourself (terminal 3)

Open a third PowerShell window. The first line sets the API address, and the 4 commands after it call the API.

```powershell
$base = "http://localhost:3000/api/v1"

# 1. Health: expected  status = ok
Invoke-RestMethod "$base/health"

# 2. Add a note: returns the new note (id, text, createdAt, deletable = False)
$note = Invoke-RestMethod -Method Post "$base/notes" -ContentType "application/json" -Body '{"text":"Demo note"}'; $note

# 3. List notes, newest first: the new note is at the top
Invoke-RestMethod "$base/notes"

# 4. Delete the new note: expected 409, because the note is not 7 days old yet
try { Invoke-RestMethod -Method Delete "$base/notes/$($note.id)"; "204 deleted" } catch { $_.Exception.Response.StatusCode.value__ }
```

Command 4 prints `409`. The note stays in the list. Only notes at least 7 days old can be deleted (204).
An unknown id returns `404`.

## 6. See it in the browser

| Screen | URL |
|--------|-----|
| Notes (placeholder: heading **Notes** only; the web client has no list, add form or Delete button yet) | http://localhost:5173/ |
| Health | http://localhost:5173/health |

**Health screen:**

- **Backend up:** the page shows the heading **Health** and the text **OK**.
- **Backend stopped:** press `Ctrl+C` in terminal 1, then reload the page (`F5`). The page shows **Not OK**.
  The status is read only when the screen opens. There is no automatic refresh, so you must reload the page or go
  Notes → Health again.
- **Backend up but MongoDB stopped** (`docker compose stop`): also **Not OK**, because the health check also checks the
  database (503).

Start the backend again (step 3) and reload: it shows **OK** again.

## 7. Stop everything

1. `Ctrl+C` in terminal 2 (web) and in terminal 1 (backend).
2. Stop MongoDB and keep the data: `docker compose stop`.
   To remove the container as well, run `docker compose down`. The notes stay in the `mongo-data` volume.
3. If you stopped another project's container for port 3000, start it again: `docker start <name>`.
