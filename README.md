# Kanban Board
A simple Kanban board made with HTML, CSS, and vanilla JavaScript. You can create tasks, move them across columns, edit them inline, and everything stays saved in the browser when you refresh.

## What it does
- Add tasks with a title, priority (High, Medium, Low), and starting column
- Move cards between To Do, In Progress, and Done using the arrow buttons or by dragging them
- Reorder cards inside a column with drag and drop
- Double-click any task title to edit it (Enter to save, Escape to cancel)
- Click a card's priority badge to cycle between Low, Medium, and High
- Delete tasks with a confirmation popup
- Keeps column counts updated automatically
- Saves all changes to `localStorage` so nothing is lost on refresh

## How it works
All tasks are kept in a `tasks` array in `kanban.js` with an `id`, `title`, `priority`, `status`, and `date`. Anytime you add, edit, move, or delete a task, the array updates, gets saved to `localStorage`, and `render()` redraws the board and counts from that data.

## Files
- `index.html` - board layout and the add-task form
- `kanban.css` - card styling, layout, and mobile responsiveness
- `kanban.js` - task state, rendering, event handling, drag and drop, and storage
