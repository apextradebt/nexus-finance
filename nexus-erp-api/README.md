# `nexus-erp-api`

Passerelle REST modulaire en **NestJS (TypeScript)** entre le front-end React **Nexus Finance** (module `roadmap`) et une instance **Nextcloud** locale (**Nextcloud Deck API v1.0** & **WebDAV**).

## Prérequis & Configuration

1. Copier `.env.example` vers `.env` et renseigner vos identifiants Nextcloud :
   ```bash
   cp .env.example .env
   ```
2. Installer les dépendances et lancer le serveur :
   ```bash
   npm install
   npm run start:dev
   ```
3. Documentation interactive Swagger disponible sur :
   - `http://localhost:3001/api/docs`

## Endpoints principaux

- **Projects (`ProjectsModule`)** : `GET /api/projects`, `POST /api/projects`, `PATCH /api/projects/:projectId`, `DELETE /api/projects/:projectId`
- **Tasks & Tags (`TasksModule`)** : `GET /api/projects/:projectId/board`, `POST/PATCH/DELETE .../tasks`, `PATCH .../tasks/:taskId/move`, `POST .../tags`, `POST/DELETE .../tasks/:taskId/tags/:tagId`
- **Files WebDAV (`FilesModule`)** : `GET /api/projects/:projectId/files`, `POST .../files/upload`, `GET .../files/:filename/download`, `DELETE .../files/:filename`
- **Notes Markdown (`NotesModule`)** : `GET /api/projects/:projectId/notes`, `POST .../notes`, `PUT .../notes/:noteId`, `DELETE .../notes/:noteId`

## SDK React

Le client TypeScript prêt à l'emploi est disponible dans `frontend-sdk/roadmapApi.ts`.
