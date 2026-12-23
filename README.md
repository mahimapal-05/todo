# Taskflow — To-Do Application

A fast, responsive, zero-dependency to-do application ready for instant deployment on Vercel.

## Features

- **Smart views**: All Tasks, Today, Upcoming, High Priority, and Completed
- **Categories**: Personal, Work, Study, Health, and Shopping with live counters
- **Task details**: Notes, priority levels (`Low`, `Medium`, `High`), due dates, and inline **subtasks**
- **Drag-and-drop ordering**: Reorder tasks manually (plus sorting by Due Date, Priority, or Newest)
- **Live search & keyboard shortcuts**: `/` or `Ctrl+K` to search, `N` to add a task, `Esc` to close modals
- **Undo toast**: Restore accidentally deleted or cleared completed tasks
- **Light & dark themes**: Automatically matches system preference with a manual toggle
- **Offline persistence & backups**: Saved in `localStorage` with JSON Export and Import

## Files

- `index.html` — Semantic app layout and accessible modal/composer markup
- `styles.css` — Modern light/dark theme tokens, responsive grid, and smooth interactions
- `app.js` — Client-side state management, filtering, sorting, drag-and-drop, and storage
- `favicon.svg` — App icon
- `vercel.json` — Clean URL configuration for Vercel static hosting

## Run Locally

Open `index.html` directly in any browser — no build step or dependencies required.

## Publish to GitHub & Deploy on Vercel

```powershell
git init
git add .
git commit -m "Initial commit: Taskflow to-do app"
git branch -M main
git remote add origin https://github.com/mahimapal-05/todo.git
git push -u origin main
```

Then in Vercel:
1. Click **Add New → Project**.
2. Import **`mahimapal-05/todo`**.
3. Leave the Framework Preset as **Other** and Build Command empty.
4. Click **Deploy**.
