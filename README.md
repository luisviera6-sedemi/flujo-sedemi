# Flujo-Sedemi · Trimble Connect Document Workflow Extension

![License MIT · Trimble Connect · Web Component · CSV Export](./assets/badges.svg)

**[GitHub Pages](https://luisviera6-bt.github.io/flujo-sedemi/)** · [Quick start](#quick-start) · [En español](#en-español)

Flujo-Sedemi is a lightweight, Spanish-language panel for document reviews in Trimble Connect / Tekla. `manifest.json` points to `main.bundle.js`, which defines the `<flujo-sedemi-panel>` web component. The panel tracks documents from Pending to In Review and then Approved or Rejected, with fields for an assignee, a due date and a change comment. It also includes CSV export.

> [!IMPORTANT]
> An extra quote after `FlujoSedemiPanel` in the [panel registration call](./main.bundle.js#L164) prevents the entire script from loading. You can inspect the files locally, but the panel cannot run as checked in.

## Quick start

From the repository root, serve the files with Python 3. No build step is required.

```sh
python3 -m http.server 8000
```

Open the [local manifest](http://localhost:8000/manifest.json) and follow its `main` path to the [JavaScript bundle](http://localhost:8000/main.bundle.js). The panel needs a host that provides the `trimbleConnect` API. There is no standalone HTML page.

To try registration after fixing the syntax error in a test deployment, follow [Trimble’s extension guide](https://developer.trimble.com/docs/connect/guides/extend).

1. Host the files together over HTTPS. The [GitHub Pages manifest](https://luisviera6-bt.github.io/flujo-sedemi/manifest.json) shows the expected URL path.
2. As a project administrator, open your project in Trimble Connect for Browser and choose **Settings → Apps & Capabilities → + Add Custom**.
3. Paste your deployment’s `manifest.json` URL into **Capability Manifest URL** and select **Add**.

Compatibility with the host has not been verified. The [Spanish manual](./Manual-Flujo-Sedemi.pdf) lists the support contact.

## Features

- Search by document name, ignoring case, and narrow the results by status.
- Select a document to see its allowed next states. Documents without a status default to **Pendiente**.
- Choose an assignee and due date in **Cambiar estado**. The dialog accepts a comment, but the update omits it.
- After saving, the panel reloads the documents and requests a Trimble Connect notification with the document name and new status.
- **Exportar CSV** downloads all loaded documents, even when filters are active. The file `flujo-sedemi.csv` uses semicolons to separate name, status, assignee and due date.
- **Ayuda** points to a PDF on `sedemi.github.io`. The [local copy](./Manual-Flujo-Sedemi.pdf) is available directly here.

## Architecture

The panel reads users and documents from Trimble Connect. Each save sends the updated document attributes back to the host. Approval ends the review. Only a rejected document can return to Pending.

```mermaid
flowchart TD
  M["manifest.json"] --> B["main.bundle.js"]
  B --> P["flujo-sedemi-panel"]
  T["Trimble Connect API"] -->|users.getAll / documents.getAll| P
  P -->|documents.update / notification.show| T
  P -->|Exportar CSV| C["flujo-sedemi.csv"]
  P -->|Default status| D[Pendiente]
  D --> R[En revisión]
  R --> A[Aprobado]
  R --> X[Rechazado]
  X --> D
```

## Project structure

| Path | Purpose |
| --- | --- |
| [manifest.json](./manifest.json) | Tekla schema reference, panel identity, permissions and script entry point. |
| [main.bundle.js](./main.bundle.js) | Web component, review rules, Trimble Connect calls and CSV export. |
| [tipo.json](./tipo.json) | Additional extension metadata with homepage, script and manifest paths. |
| [leaf-256.png.png](./leaf-256.png.png) | Panel icon. Both JSON files reference `leaf-256.png`, which lacks the second extension. |
| [Manual-Flujo-Sedemi.pdf](./Manual-Flujo-Sedemi.pdf) | One-page Spanish support reference. |
| [assets/badges.svg](./assets/badges.svg) | Badge strip for this README. |
| [README.md](./README.md) | English and Spanish project guide. |
| [.gitignore](./.gitignore) | Local files and directories excluded from Git. |
| [LICENSE](./LICENSE) | MIT license terms. |

## Contributing

Run `node --check main.bundle.js` to check the syntax. For workflow changes, test both review outcomes in a test project and check the CSV with a filter active. Include the steps and results in your pull request.

## En español

Flujo-Sedemi es un panel ligero para gestionar la revisión de documentos en Trimble Connect / Tekla. El archivo `manifest.json` indica qué script cargar. En `main.bundle.js` se define el componente web `<flujo-sedemi-panel>`, que permite consultar el estado de cada documento, asignar responsables, fijar fechas límite y exportar la lista a CSV.

> [!IMPORTANT]
> En la [línea 164](./main.bundle.js#L164) sobra una comilla después de `FlujoSedemiPanel`. Este error de sintaxis impide que se ejecute el archivo completo. Puedes consultar los archivos en local, pero el panel aún no se puede abrir.

### Instalación y consulta local

Desde la raíz del repositorio, inicia un servidor con Python 3. No hace falta compilar el proyecto.

```sh
python3 -m http.server 8000
```

Abre el [manifiesto local](http://localhost:8000/manifest.json) y comprueba que puedes consultar el [archivo JavaScript](http://localhost:8000/main.bundle.js). El panel depende de la API `trimbleConnect` y no tiene una página HTML independiente.

Para probar el registro tras corregir el error de sintaxis en un entorno de pruebas, sigue la [guía de Trimble](https://developer.trimble.com/docs/connect/guides/extend).

1. Publica los archivos juntos mediante HTTPS. Toma como referencia la ruta del [manifiesto en GitHub Pages](https://luisviera6-bt.github.io/flujo-sedemi/manifest.json).
2. Con permisos de administración del proyecto, entra en Trimble Connect for Browser y abre **Settings → Apps & Capabilities → + Add Custom**.
3. Pega la URL de tu `manifest.json` en **Capability Manifest URL** y pulsa **Add**.

Aún no se ha verificado la compatibilidad con Trimble Connect. El [manual de Flujo-Sedemi](./Manual-Flujo-Sedemi.pdf) incluye el correo de soporte.

### Revisión de documentos

- Busca por nombre y filtra por estado. La búsqueda no distingue entre mayúsculas y minúsculas.
- Los documentos sin estado aparecen como **Pendiente**. Solo pueden pasar a **En revisión**. Desde ahí puedes elegir **Aprobado** o **Rechazado**.
- **Aprobado** cierra la revisión. Si el documento queda **Rechazado**, puedes devolverlo a **Pendiente** para iniciar otra revisión.
- En **Cambiar estado**, elige al responsable y la fecha límite. Puedes escribir un comentario, pero el panel no lo guarda.
- Al pulsar **Guardar cambio**, el panel envía los atributos a Trimble Connect, vuelve a cargar la lista y solicita una notificación con el nombre del documento y su nuevo estado.
- **Exportar CSV** descarga todos los documentos cargados, incluso si hay filtros activos. El archivo `flujo-sedemi.csv` contiene nombre, estado, responsable y fecha límite, separados por punto y coma.
- **Ayuda** apunta a un PDF en `sedemi.github.io`. También puedes [abrir el manual del repositorio](./Manual-Flujo-Sedemi.pdf).

### Cómo contribuir

Ejecuta `node --check main.bundle.js` para revisar la sintaxis. Si modificas el flujo, prueba la aprobación y el rechazo en un proyecto de prueba. Comprueba la exportación con un filtro activo e incluye los pasos y resultados en tu solicitud de cambios.

## License

[MIT](./LICENSE) © 2026 [Luis Viera](https://github.com/luisviera6-BT)
