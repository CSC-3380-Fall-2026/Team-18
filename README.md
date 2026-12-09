# ShopFlow : Team 18

# Members
Project Manager: Kobe Nunnery (kobe0435)\
Communications Lead: Bryce Sloan (bsloan04)\
Git Master: Trevor Ceaser (tcease4)\
Design Lead: Calvin Akpunku (calakpunku27-ops)\
Quality Assurance Tester: N/A

# About Our Software

ShopFlow is a peer-to-peer marketplace just for LSU students. Only people with an @lsu.edu email can create an account, so everyone buying and selling is a verified student.

Features:
- **LSU-only accounts** – sign up and log in with an @lsu.edu email and a password.
- **Explore** – browse listings with photos, prices, pickup spots, and sellers. Filter by LSU seasonal tags (Tailgate Ready, Move-Out Day, Mardi Gras, and more) or by campus pickup spot. The arrow keys move between items.
- **Sell** – post an item with a title, price, photo, category, condition, pickup spot, and tag.
- **Campus Map** – an interactive map of LSU with a pin for each pickup spot showing how many items are there. Switch between satellite and map views and use "Find me" to see where you are.
- **Messaging** – message a seller about an item. Chats update live, with an unread badge, new-message pop-ups, "Seen" receipts, and quick replies.
- **Wishlist** – save items with ♡ and set alerts (for example "jersey") to get notified when a matching item is posted.
- **Notifications** – a 🔔 notification center that lists new items matching your alerts.
- **Profile menu** – a dropdown with profile information, My Listings, and logout.

Live site: https://shopflow-team18.vercel.app

## Platforms Tested on
- Windows (Chrome, Edge)
- iOS (Safari, through the live site)

# Important Links
Kanban Board: https://kobe35.atlassian.net/jira/software/projects/KAN/boards \
Designs: https://github.com/CSC-3380-Fall-2026/Team-18/tree/main/docs/designs \
Styles Guide(s): https://github.com/CSC-3380-Fall-2026/Team-18/blob/main/docs/STYLE_GUIDE.md

# How to Run Dev and Test Environment

## Dependencies
Install these first:
- **Node.js 22 LTS** (version 20.19 or newer, or 22.12 or newer is required) – includes **npm**
- **Git**
- **Visual Studio Code** (free) – recommended editor. No extensions are required.
- A web browser (Chrome, Edge, Firefox, or Safari)

Project packages (installed automatically by `npm install`):

| Package | Version |
|---|---|
| react / react-dom | 19.3.0 |
| @supabase/supabase-js | 2.117.3 |
| leaflet | 1.9.4 |
| react-leaflet | 5.0.0 |
| tailwindcss / @tailwindcss/vite | 4.3.3 |
| vite | 8.3.4 |
| @vitejs/plugin-react | 6.1.2 |
| typescript | 6.0.3 |
| eslint | 10.12.0 |
| typescript-eslint | 8.71.1 |
| eslint-plugin-react-hooks | 7.1.1 |
| eslint-plugin-react-refresh | 0.5.7 |
| @types/react / @types/react-dom | 19.3.0 |
| @types/leaflet | 1.9.22 |
| @types/node | 24.19.1 |

The backend (database, login, photo storage, and live updates) runs on **Supabase**, which is already set up and hosted. You do not need to install or run a server.

### Downloading Dependencies
1. Download and install **Node.js 22 LTS** from https://nodejs.org (the installer includes npm).
2. Download and install **Git** from https://git-scm.com/downloads.
3. Download and install **Visual Studio Code** from https://code.visualstudio.com.
4. Check that both work by opening a terminal and running:
```sh
node -v
npm -v
git --version
```
`node -v` should print v20.19 or newer, or v22.12 or newer.

## Commands
1. Clone the repository and open the folder:
```sh
git clone https://github.com/CSC-3380-Fall-2026/Team-18.git
cd Team-18
```

2. Install the packages:
```sh
npm install
```

3. Create the environment file by copying the example file, which already has the correct values.

On Windows (PowerShell or Command Prompt):
```sh
copy .env.example .env.local
```
On macOS or Linux:
```sh
cp .env.example .env.local
```
`.env.local` should now contain these two lines:
```sh
VITE_SUPABASE_URL=https://hqzpvuawrcrqudtzciyo.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ZvZZSJ_BIDbOVXRwcA6zYA_h6r_3mcN
```
This is Supabase's public (publishable) key, which is safe to use in the browser; the database's security rules protect all data. Without this file the page will be blank.

4. Start the app:
```sh
npm run dev
```
Open the link it prints (usually http://localhost:5173) in your browser.

5. Log in. On the login page, click **Create an account** and sign up with your **@lsu.edu** email and any password with at least 6 characters. You'll go straight into the marketplace. Non-LSU emails are blocked.

To stop the app, press **Ctrl + C** in the terminal.

**Troubleshooting:** If the page is blank, `.env.local` is missing or has a typo. Press **F12** and open the **Console** tab: an error saying the Supabase environment variables are missing means step 3 needs to be redone. After fixing `.env.local`, stop the app with **Ctrl + C** and run `npm run dev` again.

### Other commands
Check for code errors:
```sh
npm run lint
```

Build a production version and preview it:
```sh
npm run build
npm run preview
```

# Branching Workflow
- `main` – stable, always runs without errors. Only `dev` is merged into `main`.
- `dev` – where finished features are combined and tested together.
- Feature branches – every task gets its own branch off `dev`, named `feat/<name>`, `fix/<name>`, or `docs/<name>`.

To work on a task:
1. `git checkout dev` and `git pull`
2. `git checkout -b feat/<name>`
3. Commit with clear messages (for example `feat: add seller reviews`) and push.
4. Open a pull request **into `dev`** with a description of what changed and how it was tested.
5. After testing on `dev`, open a pull request from `dev` into `main`.

Branches are not deleted after merging. See the [Style Guide](docs/STYLE_GUIDE.md) for naming and commit conventions.
