# Registration Directory

A small web application for managing student and faculty records. The browser
page loads and edits records through two Express APIs, which store data in a
MySQL database.

## Project files

| File | Purpose |
| --- | --- |
| `registrationFront.html` | Page structure, forms, tables, and search controls. |
| `registration.css` | Layout, colors, typography, and responsive styling. |
| `registrationJS.js` | Loads records and handles add, search, update, and delete actions. |
| `studentServer.js` | Student REST API on port `3200`. |
| `facultyServer.js` | Faculty REST API on port `3201`. |

## Requirements

- Node.js 18 or later
- MySQL
- The npm dependencies declared in `Mod. 5/package.json`
- A static web server for the page (for example, VS Code Live Server)

## Database setup

Both APIs use a database named `registration-system`. Create it and the tables
before starting the APIs if they do not already exist:

```sql
CREATE DATABASE IF NOT EXISTS `registration-system`;
USE `registration-system`;

CREATE TABLE IF NOT EXISTS students (
    `ID` INT AUTO_INCREMENT PRIMARY KEY,
    `first-name` VARCHAR(255) NOT NULL,
    `last-name` VARCHAR(255) NOT NULL,
    email VARCHAR(255) NULL
);

CREATE TABLE IF NOT EXISTS faculty (
    `ID` INT AUTO_INCREMENT PRIMARY KEY,
    `first-name` VARCHAR(255) NOT NULL,
    `last-name` VARCHAR(255) NOT NULL,
    email VARCHAR(255) NULL
);
```

The server reads `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_PORT` from its
environment. Set them in each server terminal before launching it. For example,
in PowerShell:

```powershell
$env:DB_HOST = "localhost"
$env:DB_USER = "root"
$env:DB_PASSWORD = "<your local MySQL password>"
$env:DB_PORT = "3306"
```

Use your own local database credentials. Do not commit passwords or other
secrets to source control.

## Run locally

From the `Mod. 5` directory, install dependencies once:

```powershell
npm install
```

Open two terminals in the `Mod. 5` directory. Set the database environment
variables in both terminals, then start each API:

```powershell
node ".\Capstone Project\studentServer.js"
```

```powershell
node ".\Capstone Project\facultyServer.js"
```

The student API listens on `http://localhost:3200`; the faculty API listens on
`http://localhost:3201`. Both use the `registration-system` database.

Serve `registrationFront.html` with a static web server. The default CORS
allowlist accepts `http://localhost:5500` and `http://127.0.0.1:5500`. If the
page is served from a different origin, set `CORS_ORIGINS` for both APIs to a
comma-separated list of allowed origins. The API addresses in
`registrationJS.js` and the page's Content Security Policy must also match any
custom API ports.

In VS Code, open `registrationFront.html` with Live Server (or another static
server) and use the served page URL. Do not open the file directly from disk
when testing browser-to-API requests.

## How the page works

When the page finishes loading, `registrationJS.js` requests all students and
faculty in parallel and creates a table row for each record. The add and
search forms share a `data-person-type` value to choose the correct API.

- `retrieveData` fetches a collection and reports HTTP failures.
- `populateTable` loads one collection into its table.
- `createPersonRow` builds cells and action buttons using DOM methods and
  `textContent`.
- `addItem` sends a `POST` request and adds the saved record to the table.
- `searchItem` sends a `GET` request for the entered ID and displays the result.
- `updateItem` switches a row into edit mode, then sends a `PUT` request to
  save it. It receives the table ID so matching IDs in the two tables stay
  separate.
- `deleteItem` asks for confirmation, sends a `DELETE` request, and removes the
  row after the API confirms success.
- `updateRecordCount` keeps the record count beside each table current.

## API reference

Both APIs return JSON for successful record requests. A person has an `ID`,
`first-name`, `last-name`, and optional `email`.

| Method | Student path | Faculty path | Description |
| --- | --- | --- | --- |
| `GET` | `/api/students` | `/api/faculty` | List records. |
| `GET` | `/api/students/:id` | `/api/faculty/:id` | Get one record by positive integer ID. |
| `POST` | `/api/students` | `/api/faculty` | Create a record; returns `201`. |
| `PUT` | `/api/students/:id` | `/api/faculty/:id` | Update a record. |
| `DELETE` | `/api/students/:id` | `/api/faculty/:id` | Delete a record. |

Create and update requests use JSON with `first-name` and `last-name` strings
(1–255 characters) and, when provided, a valid `email` string (up to 255
characters). The APIs reject unknown fields and JSON request bodies larger than
10 KB. Invalid input returns `400`; a missing record returns `404`.

## Security notes

- SQL statements bind user-supplied values as parameters; do not build SQL by
  concatenating request data.
- The browser writes record values with `textContent`, not HTML parsing APIs.
- The page's Content Security Policy allows its own scripts and styles and
  connections only to the two local APIs.
- The APIs allow browser requests only from the configured CORS origins.
