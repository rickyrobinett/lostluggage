# Lost Luggage: Cargo Stack ✈️🧳

A highly polished, responsive, travel-themed arcade puzzle game based on Tetris rules but with a custom mechanical twist. Built from scratch using vanilla HTML5, CSS3, JavaScript, and the Web Audio API.

**Live URL**: [https://lost-luggage-524190065349.us-central1.run.app](https://lost-luggage-524190065349.us-central1.run.app)

---

## 🕹️ Game Rules & Custom Mechanics

### The "One Missing Slot" Clearing Rule
Unlike standard Tetris where you clear a row by filling it completely, **Lost Luggage** requires you to stack bags while leaving **exactly one empty space (9 blocks filled, 1 hole)**. 
- A row clears and awards points *only* when it has exactly 1 missing slot.
- Completely filled rows (10 blocks) do **not** clear and remain on the board as obstacles.
- This encourages strategic packing, building columns with single-wide wells, and managing "lost luggage" gaps.

### The Controls
- **Move**: `A` / `D` or `←` / `→`
- **Rotate**: `W` or `↑` (Includes simple wall-kick tests to rotate against boundaries)
- **Soft Drop**: `S` or `↓`
- **Hard Drop**: `SPACE` (Triggers camera screen shake and heavy landing sound)
- **Carry-on Hold**: `C` / `Shift` / `E` (Swaps out active bags)
- **Pause**: `P`

---

## 📁 Technical Architecture & Components

The codebase consists of three core files:

```
├── index.html       # Boarding ticket layouts, metadata, and canvas frames
├── styles.css       # Glassmorphism, ticket notches, airport FIDS flip, sky glider
└── game.js         # Stacking loop, radar draws, suitcase scales, audio synths
```

### 1. The Structure (`index.html`)
- **Boarding Pass Stubs**: The UI columns are structured like a two-part airline ticket stub. The left is the Passenger details/controls, the center is the cargo hold (Main Board), and the right is the tear-off receipt with conveyor previews and stats.
- **Destination Flip-Board (FIDS)**: Integrates a dedicated Flight Path screen showing the airport code (e.g. `BER`, `NRT`, `JFK`) and city name.

### 2. The Style System (`styles.css`)
- **Ticket Stub Notches**: Uses `::before` and `::after` circles colored matching the background to construct the cutout punch holes on panel edges, completing the airline coupon aesthetic.
- **Barcode & Passport Stamps**: Leverages `repeating-linear-gradient` to render an glowing barcode block, along with a tilted double-border red passport stamp.
- **Gliding Plane**: A CSS keyframe animation (`flightGlide`) that drives a silhouette airplane slowly climbing across the background sky.
- **FIDS Flipping Transition**: Animates elements rotating on the X-axis (`rotateX(90deg)`) to simulate physical airport display tiles rolling over.

### 3. The Stacking Engine (`game.js`)
- **Suitcase Drawing Engine**: Instead of drawing simple flat squares, `drawBlock()` uses canvas strokes to draw U-shaped metal handles, dual leather straps, corner roundings, and linear color-gradients to make every block look like a real suitcase. It automatically scales down for the 18px conveyor belt previews.
- **Background Aviation Radar**: Draws concentric radar coordinates and crosshairs directly on the game board canvas. A rotating line sweeps at `0.007` radians per frame to make the grid feel active.
- **7-Bag Randomizer**: Utilizes a shuffle bag generator to distribute all 7 luggage shapes fairly, preventing long streaks of identical suitcases.
- **Web Audio API Tone Synthesizer**: All audio is synthesized in real-time.
  - *Roll Sound*: High-frequency triangle wave slides simulating roller wheels.
  - *Buckle Click*: Sine wave pops mimicking zip locks.
  - *Heavy Landing*: Triangle wave low-pass sweep for hard drops.
  - *Airport Boarding Chime*: Dual-tone perfect sine-wave chime (F5 then C5) on clearances.
  - *Seatbelt Warning*: Double-chime C6 sine ping on level-ups.
  - *Failed Flight*: Descending warning chimes for game overs.

---

## 🚀 Local Development & Serving

This application is built with vanilla HTML, CSS, and JS, meaning it does not need compilation. However, to support local asset loading and storage API contexts, it must be served through an HTTP server.

### 🐍 Active Python Server
A background HTTP server has been initialized for you using your local Python 3 environment:
- **Active URL**: `http://localhost:3000`
- **Command running in background**:
  ```bash
  python3 -m http.server 3000
  ```

### 🛠️ How to Manually Start the Python Server
If the background task is terminated, or if you want to run it manually in a shell window, follow these steps:

1. Open your terminal.
2. Change directory (`cd`) to the project folder:
   ```bash
   cd "/Users/rickyrobinett/Documents/hacks/berlindemo"
   ```
3. Launch Python's built-in HTTP server module on port `3000`:
   ```bash
   python3 -m http.server 3000
   ```
4. Open your browser and navigate to `http://localhost:3000`.

### 📦 Alternative Node.js Serve
If you ever want to run the project using Node.js instead:
```bash
npx serve -l 3000
```
No compilation, package installs, or bundling are required to run this game.
