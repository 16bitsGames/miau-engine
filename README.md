# Miau Engine

**Build 2D and 3D games in your browser, for free.** Start with an empty scene or open a playable example and see how it works. Draw a world, model a character, connect the game logic and invite a friend to play.

**[Launch Miau Engine ↗](https://miauengine.site/)** · [Start in 2D](https://miauengine.site/?novo=2d) · [Start in 3D](https://miauengine.site/?novo=1) · [Learn from the demos](https://miauengine.site/?aprender=1) · [Manual](https://miauengine.site/manual.html)

[![Lumina — explore Dawn Village in the Miau Engine editor](public/examples/lumina.png)](https://miauengine.site/?exemplo=lumina)

## Try it on miauengine.site

Open a game in the editor, press **Play**, then stop the game and change something. Try changing a platform’s movement or an enemy’s behavior. The hosted editor needs no installation.

| Game | What you can learn | Walkthrough |
| --- | --- | --- |
| [Lumina](https://miauengine.site/?exemplo=lumina) | Build a village, connect quests and move between scenes. | [Adventure tutorial](https://miauengine.site/lumina.html) |
| [Kiko and the Three Moons](https://miauengine.site/?exemplo=kiko) | Draw and animate a 2D platform game. | [2D tutorial](https://miauengine.site/kiko.html) |
| [Coastal Rush](https://miauengine.site/?exemplo=costa) | Tune vehicles and race against CPU drivers. | [Racing tutorial](https://miauengine.site/costa.html) |
| [Port 07](https://miauengine.site/?exemplo=porto) | Build a first-person game with JavaScript and multiplayer. | [Shooter tutorial](https://miauengine.site/porto.html) |

## How it works

1. **Create a scene.** Drag objects from the catalog, sculpt terrain or draw vector shapes in the 2D editor. Use the built-in 3D modeler to create your own props.
2. **Add components.** Give an object health, a light, particles or a path to follow. Combine components to create new behaviors.
3. **Define the rules.** Use Events for triggers and actions, connect blocks in Graph for branching logic or write JavaScript components. You can mix all three in one project.
4. **Play and inspect.** Press **F8** during a test to inspect the running scene with a second camera. Check character states and console output while you play.
5. **Save and share.** Sign in to save projects to your account. Publish a link or export a standalone build. For online play, open the game’s three-dot menu, create a multiplayer room and share the invitation.

## Pricing and console publishing

Miau Engine is free to use. Creating games, publishing on [miauengine.site](https://miauengine.site/) and exporting for the web and desktop are free. **The only paid service we offer is optional console porting.**

For Xbox Series X, Nintendo Switch 2 or PlayStation 5, open **Publish** and select the platform to contact our publishing partner. These options provide guidance on developer registration and porting. Console builds and approvals go through the platform’s developer program.

## Run the engine from source

Use **Node.js 22 or newer** with npm. Run these commands from the repository root after cloning. Create the environment file only on first setup. Keep your existing file when updating.

**Windows PowerShell**

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd start
```

**Linux or macOS**

```sh
test -f .env || cp .env.example .env
npm ci
npm start
```

Open [localhost:7777](http://localhost:7777). The Node.js server serves the editor directly. There is no separate frontend build command. The first run initializes PostgreSQL and creates the tables. Run as an ordinary user when using the embedded database.

| Setting | Purpose |
| --- | --- |
| `PORT`, `HOST` | HTTP server, defaulting to `127.0.0.1:7777`. |
| `PGPORT` | Embedded PostgreSQL port, defaulting to `55477`. |
| `DATABASE_URL` | Optional connection string for an existing PostgreSQL database. Use an empty database with permission to create tables. This skips the embedded server. |
| `GROQ_API_KEY` | Optional server-side key for the Miau help assistant. Leave blank to run without the assistant. Provider usage may incur charges. |

Embedded data and the generated database password are stored under `%LOCALAPPDATA%\MundoLab\postgres` on Windows or `MundoLab/postgres` in the project when `LOCALAPPDATA` is unset. Keep these files, environment files and database backups private.

## Build and export a game

Open a project, sign in and choose **Publish**.

| Target | Output |
| --- | --- |
| Publish here | A playable link on the instance running the editor. |
| HTML5 | Extract the ZIP and serve the entire folder over HTTP or HTTPS. Keep the folder structure intact. |
| Windows, Linux, macOS | Extract the ZIP and launch the executable or app named after your game. The server downloads a prebuilt Electron runtime on the first export for each target. |

Standalone exports do not include the Miau multiplayer server. Use a hosted room for online multiplayer. To transfer an **editable** project instead, use **Menu → Export project**, then **Import project** on the other instance.

## Build and self-host with Docker Compose

The included stack runs the application, PostgreSQL 17 and Caddy. Keep one application instance because WebSocket rooms live in memory.

1. Copy `.env.deploy.example` to `.env.deploy`. Set `MUNDO_DOMAIN` to the hostname without a protocol. Set `POSTGRES_PASSWORD` to a new random hexadecimal password, for example with `openssl rand -hex 32`.
2. For public hosting, point the domain at the server and allow ports 80 and 443. For local testing use `localhost` and Caddy’s local certificate authority.
3. Build and start the stack from the repository root.

```sh
docker compose --env-file .env.deploy up -d --build
docker compose --env-file .env.deploy ps
docker compose --env-file .env.deploy logs app proxy
```

Only the proxy exposes host ports. The app expects the configured HTTPS origin and uses the database service. Self-hosting costs depend on your provider.

### Backups and moderation

Back up the database from a Linux shell and store the dump securely. It includes accounts, sessions, permissions, drafts, games and uploaded assets.

```sh
docker compose --env-file .env.deploy exec -T database pg_dump -U mundo_lab -d mundo_lab -Fc > miau-engine.dump
```

Restore with `pg_restore` into an empty database before starting the app. To migrate the embedded database, dump the local `postgres` database and restore into `mundo_lab`.

Players can report published games. A database administrator can grant moderation access to a trusted account by replacing the placeholder below with the account UUID.

```sql
UPDATE accounts SET moderator = true WHERE id = '<account-uuid>';
```

Set `moderator` to `false` to revoke access. Hiding a publication closes its rooms and hides all versions. Decisions are recorded in `moderation_actions`.

## Third-party software

Miau Engine uses Three.js, QuickJS, Monaco Editor and other third-party packages. Desktop builds use Electron. Their respective licenses and notices apply. See [third-party notices](THIRD_PARTY_NOTICES.md) for the game runtime included in this repository.

**[Create your first game at miauengine.site →](https://miauengine.site/)**
