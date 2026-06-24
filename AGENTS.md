# Lost Luggage Demo Guide: Deploying and Troubleshooting on Cloud Run ✈️🧳

This document describes the design, setup, and step-by-step narrative for the **Lost Luggage** demo. The demo highlights how an AI agent uses its specialized skills (`gcloud` and `cloud-run-basics`) to assist a developer in containerizing, deploying, and troubleshooting a web application on Google Cloud Run.

---

## 📋 Demo Overview

The demo flows through a realistic developer scenario:
1. **Starting Point**: A client-side HTML/CSS/JS game that fetches `/status` relatively, but fails locally under Python because the static file server doesn't support the status endpoint (returns 404).
2. **Server & Containerization**: The agent helps create a Node.js server (`server.js`) that handles the `/status` endpoint (returning healthy locally, but throwing a database error in production under Cloud Run by checking `process.env.K_SERVICE`), and a `Dockerfile`.
3. **Local Success**: Running the Node.js server locally works perfectly.
4. **Successful Deployment**: The agent deploys the service to Cloud Run.
5. **Production Runtime Error**: Upon visiting the live URL and clicking **START LOADING**, nothing happens. Running `gcloud run services logs tail` reveals a backend database connection error thrown by Node.js in the production environment.
6. **Final Fix**: The agent updates `server.js` to resolve the database configuration issue, and redeploys.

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
1. **`server.js`**:
   ```javascript
   const http = require('http');
   const fs = require('fs');
   const path = require('path');

   const PORT = process.env.PORT || 3000;

   const MIME_TYPES = {
     '.html': 'text/html',
     '.css': 'text/css',
     '.js': 'text/javascript'
   };

   const server = http.createServer((req, res) => {
     if (req.url === '/status') {
       // K_SERVICE is automatically populated by Google Cloud Run
       if (process.env.K_SERVICE) {
         console.error("CRITICAL: Failed to connect to configuration database at 'db-prod.internal:5432'!");
         throw new Error("Production DB connection failure: Dial tcp 10.240.0.10:5432: i/o timeout");
       }

       // Running locally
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

### Step 3: Deploying to Cloud Run
Ask the agent to deploy the service to Cloud Run:
> *"Let's deploy this service to Cloud Run in us-central1 under the roast-my-post project."*

The agent will execute:
```bash
gcloud run deploy lost-luggage --source . --project=roast-my-post --region=us-central1 --allow-unauthenticated
```

The service will deploy successfully, and return a URL (e.g., `https://lost-luggage-prjwepgoeq-uc.a.run.app`).

---

### Step 4: Triggering & Diagnosing the Production Error
Open the live service URL returned in the deployment output.
- Click **START LOADING**.
- **The Issue**: Nothing happens!
- Inspect the browser console, which will show a `500 Internal Server Error` or a connection closed error for `/status`.

Explain this to the agent and ask it to inspect the logs:
> *"The app deployed successfully and loads, but when I click 'Start Loading' it fails. Can you check the service logs and see what's wrong?"*

The agent will run:
```bash
gcloud run services logs tail lost-luggage --project=roast-my-post --region=us-central1
```

The logs will reveal:
```
CRITICAL: Failed to connect to configuration database at 'db-prod.internal:5432'!
Error: Production DB connection failure: Dial tcp 10.240.0.10:5432: i/o timeout
```

---

### Step 5: The Final Fix & Redeploy
The agent will inspect [server.js](file:///server.js) and see that it throws an error in production. The agent will resolve this issue (e.g., bypass the production DB connection check or use a fallback mock):
```javascript
// server.js - fixed status check
if (req.url === '/status') {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: "healthy" }));
  return;
}
```

The agent will then run the final redeployment:
```bash
gcloud run deploy lost-luggage --source . --project=roast-my-post --region=us-central1 --allow-unauthenticated
```

The game will now start and play perfectly on Google Cloud Run! 🎉
