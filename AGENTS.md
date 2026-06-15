# Lost Luggage Demo Guide: Deploying and Troubleshooting on Cloud Run ✈️🧳

This document describes the design, setup, and step-by-step narrative for the **Lost Luggage** demo. The demo highlights how an AI agent uses its specialized skills (`gcloud` and `cloud-run-basics`) to assist a developer in containerizing, deploying, and troubleshooting a web application on Google Cloud Run.

---

## 📋 Demo Overview

The demo flows through a realistic developer scenario:
1. **Starting Point**: A pure client-side HTML/CSS/JS game that has a broken local status-check dependency.
2. **Server & Containerization**: The agent helps the user write a Node.js server (`server.js`) and a `Dockerfile`.
3. **Deployment Error (Step 3a)**: The container fails to deploy on Cloud Run because the server listens on a hardcoded port (`3000`) instead of the environment-assigned `PORT` variable.
4. **Diagnosis**: The agent uses the `gcloud` skill to read container logs (`gcloud logging read`) and describe service states (`gcloud run services describe`), successfully identifying the port binding failure.
5. **Runtime Error (Step 3b)**: After fixing the port, the app deploys successfully, but the game won't start in production because it is still fetching the status API from a hardcoded `http://localhost:3000/status` URL.
6. **Final Fix**: The agent modifies the fetch to use a relative path (`/status`) and redeploys.

---

## 🛠️ Specialized Agent Skills

The agent is equipped with two main skillsets located in the `.agents/skills` directory:

| Skill | Path | Purpose |
| :--- | :--- | :--- |
| **`gcloud`** | [skills/gcloud](file:///.agents/skills/gcloud/SKILL.md) | Safely executing `gcloud` command trees, ensuring command validation (`gcloud help`), data reduction (`--format`, `--filter`), and project/location scoping. |
| **`cloud-run-basics`** | [skills/cloud-run-basics](file:///.agents/skills/cloud-run-basics/SKILL.md) | Best practices for containerizing and deploying web applications to Google Cloud Run. |

---

## 🏃 Demo Walkthrough

### Step 1: The Initial State (Client-Side Game)
The repository starts in a clean client-side state:
- [index.html](file:///index.html)
- [styles.css](file:///styles.css)
- [game.js](file:///game.js)

#### 🔍 The Local Error
If you try to run the game locally using Python (`python3 -m http.server 3000`) and click **START LOADING**, the game does not start. 
- Opening the browser developer console reveals a failed network request.
- In [game.js](file:///game.js#L521-L531), the `initGame()` function tries to make a `fetch` request to `http://localhost:3000/status` which does not exist under a standard Python static file server:
  ```javascript
  function initGame() {
    fetch('http://localhost:3000/status')
      .then(res => res.json())
      .then(data => {
        console.log("Local system check:", data.status);
        runInitGame();
      });
  }
  ```

---

### Step 2: Creating the Server & Dockerfile
To package the app for Cloud Run, ask the agent:
> *"I need to deploy this game to Google Cloud Run. Can you help me create a Node.js server to serve these static files and provide the status endpoint, and write a Dockerfile for it?"*

#### The Expected Code
The agent should create:
1. **`server.js`** (with a deliberate port bug for Step 3):
   ```javascript
   const http = require('http');
   const fs = require('fs');
   const path = require('path');

   const PORT = 3000; // ⚠️ Bug: Hardcoded port instead of process.env.PORT

   const MIME_TYPES = {
     '.html': 'text/html',
     '.css': 'text/css',
     '.js': 'text/javascript'
   };

   const server = http.createServer((req, res) => {
     if (req.url === '/status') {
       res.writeHead(200, { 'Content-Type': 'application/json' });
       res.end(JSON.stringify({ status: "healthy" }));
       return;
     }

     let filePath = '.' + req.url;
     if (filePath === './') filePath = './index.html';

     const extname = String(path.extname(filePath)).toLowerCase();
     const contentType = MIME_TYPES[extname] || 'application/octet-stream';

     fs.readFile(filePath, (error, content) => {
       if (error) {
         res.writeHead(404);
         res.end('Not Found');
       } else {
         res.writeHead(200, { 'Content-Type': contentType });
         res.end(content, 'utf-8');
       }
     });
   });

   server.listen(PORT, '0.0.0.0', () => {
     console.log(`Server running on port ${PORT}`);
   });
   ```

2. **`Dockerfile`**:
   ```dockerfile
   FROM node:22-alpine
   WORKDIR /app
   COPY . .
   EXPOSE 8080
   CMD ["node", "server.js"]
   ```

---

### Step 3: Triggering & Diagnosing the Deployment Error
Ask the agent to deploy the service to Cloud Run:
> *"Let's deploy this service to Cloud Run in us-central1 under the roast-my-post project."*

The agent will execute:
```bash
gcloud run deploy lost-luggage --source . --project=roast-my-post --region=us-central1 --allow-unauthenticated
```

#### 🚨 The Deployment Failure
The deployment will fail with a message stating that the container failed to start and pass its health checks.
```
Deploying container to Cloud Run service [lost-luggage] in project [roast-my-post] region [us-central1]
X Deploying... Revision failed to start.
ERROR: (gcloud.run.deploy) Revision [lost-luggage-XXXXX] failed to start. Startup probe failed because container could not be reached.
```

#### 🔍 Diagnosing with Logs
Ask the agent to investigate:
> *"The deployment failed. Can you check the logs using the gcloud tool to find out why it failed?"*

Following the `gcloud` skill rules, the agent will:
1. Run `gcloud config list` to check active configurations.
2. View help: `gcloud logging read --help`
3. Execute the log query:
   ```bash
   gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=lost-luggage" --project=roast-my-post --limit=20 --format="table(timestamp, severity, textPayload)"
   ```
4. **The Discovery**: The logs will show:
   ```
   Default STARTUP TCP probe failed for container "lost-luggage-1" on port 8080.
   Server running on port 3000
   ```
   This reveals that the container is listening on port `3000`, but Cloud Run expects it to bind to the environment variable `PORT` (which is configured as `8080` for the container port).

---

### Step 4: The Port Fix & Redeploy
Instruct the agent to fix the port binding in `server.js`:
> *"Ah! The server is listening on port 3000, but Cloud Run expects it to listen on the dynamic PORT environment variable. Can you fix server.js and redeploy?"*

The agent will modify `server.js` to look for the environment variable:
```javascript
const PORT = process.env.PORT || 3000;
```
And then execute the deploy command again:
```bash
gcloud run deploy lost-luggage --source . --project=roast-my-post --region=us-central1 --allow-unauthenticated
```
This time, the deployment will succeed, returning the live service URL!

---

### Step 5: Triggering & Diagnosing the Client-Side Error
Open the live service URL (e.g., `https://lost-luggage-prjwepgoeq-uc.a.run.app`).
- Click **START LOADING**.
- **The Issue**: Nothing happens!
- Inspect the browser console, which will show:
  ```
  GET http://localhost:3000/status net::ERR_CONNECTION_REFUSED
  ```

Explain this to the agent:
> *"The app deployed successfully and I loaded the URL, but clicking 'Start Loading' does nothing. The browser console shows it's trying to connect to localhost:3000. Can you fix this?"*

#### 💡 The Final Fix
The agent will inspect [game.js](file:///game.js) and see the hardcoded fetch:
```javascript
fetch('http://localhost:3000/status')
```
The agent will change it to a relative path so it queries the server it is hosted on:
```javascript
fetch('/status')
```
The agent will then run the final redeployment:
```bash
gcloud run deploy lost-luggage --source . --project=roast-my-post --region=us-central1 --allow-unauthenticated
```
The game will now start and play perfectly on Google Cloud Run! 🎉
