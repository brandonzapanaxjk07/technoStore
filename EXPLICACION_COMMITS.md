# Guía para explicar los commits del proyecto TECHNO STORE

Este documento explica, uno por uno, cada commit del repositorio
**https://github.com/brandonzapanaxjk07/technoStore** para poder presentarlo
de forma clara.

---

## 0. Conceptos básicos (por si preguntan)

- **Repositorio:** carpeta del proyecto controlada por Git, con su historial.
- **Commit:** una "foto" o punto de guardado del proyecto en un momento
  concreto. Cada commit guarda tres cosas: qué cambió, cuándo y quién.
- **Diff:** la diferencia exacta entre el estado anterior y el nuevo
  (líneas agregadas en verde, eliminadas en rojo).
- **Mensaje de commit:** texto que describe el cambio. Usamos prefijos:
  - `chore:` tareas de mantenimiento/estructura
  - `fix:` corrección de un error
  - `docs:` documentación
- **Rama `main`:** la rama principal donde vive la versión oficial.
- **`push`:** subir los commits locales a GitHub.

Idea clave para explicar:
> "No hice un solo guardado gigante, sino un commit por cada tarea.
> Así el historial cuenta la historia del proyecto y cada cambio se puede
> revisar por separado."

---

## 1. Commit `7f87a46` — Estructura base del proyecto

**Mensaje:**
`chore: estructura base del proyecto TECHNO STORE (HTML, CSS, JS, servidor y base de datos)`

**Qué contiene:**
- Páginas HTML: `index.html`, `productos.html`, `admin.html`, `login.html`,
  `perfil.html`, `carrito.html`, `checkout.html`, `contacto.html`,
  `detalle-producto.html`.
- Estilos: `css/estilos.css`, `css/paginas.css`.
- JavaScript: `js/api.js`, `js/productos.js`, `js/carrito.js`, `js/admin.js`.
- Servidor: `server/index.js`, `server/db.js`.
- Base de datos: `database/technostore.sql`.
- Configuración: `package.json`, `package-lock.json`, `.env.example`, `.gitignore`.
- Documentación de BD: `README-BD.md`.

**Por qué es un commit separado:**
Es el punto de partida del proyecto. Agrupa toda la aplicación tal como estaba
al comenzar el trabajo, sin las correcciones ni los informes posteriores.

**Cómo explicarlo a la ingeniera:**
> "Este es el commit inicial: subí el proyecto completo tal como estaba
> (interfaz, lógica, servidor y base de datos). Es la base sobre la que
> trabajé después."

**Comando para mostrarlo en GitHub:**
`git show 7f87a46`

---

## 2. Commit `96f8497` — Corrección del botón de administrador

**Mensaje:**
`fix(admin): mostrar el boton de administrador cuando el usuario inicia sesion con rol admin`

**Qué contiene:**
- Un cambio en `js/admin.js` de **8 líneas** que agrega:
  ```javascript
  // Mostrar botón de administrador si el usuario es admin
  if (esAdministrador) {
      const btnAdmin = document.querySelector(".btn-admin");
      if (btnAdmin) {
          btnAdmin.classList.remove("oculto");
      }
  }
  ```

**Problema que resuelve:**
El botón "Administrador" del menú tenía siempre la clase CSS `oculto`
(`display: none`), así que nunca aparecía, incluso al iniciar sesión como
administrador. Con este cambio, al detectar que el usuario es admin, se le
quita la clase y el botón se hace visible.

**Por qué es un commit separado:**
Es una **corrección puntual (bug fix)**. Debe ir aparte para que en el historial
se vea exactamente qué se arregló y no se mezcle con el resto del código.

**Cómo explicarlo a la ingeniera:**
> "Aquí corrijo un error: el botón de administrador estaba oculto con CSS y no
> aparecía nunca. Agregué una validación para que, si el usuario tiene rol
> admin, se le muestre el botón. Es un cambio aislado de 8 líneas."

**Comando para mostrarlo:**
`git show 96f8497`

---

## 3. Commit `e0a98c2` — Informe técnico inicial

**Mensaje:**
`docs: agregar informe tecnico inicial del panel de administracion`

**Qué contiene:**
- Archivo `INFORME_PANEL_ADM.md` (262 líneas): descripción del problema,
  la solución y la estructura del panel.

**Por qué es un commit separado:**
Es **documentación**. Mantenerla separada del código permite ver que el trabajo
también incluyó análisis y redacción, no solo programación.

**Cómo explicarlo a la ingeniera:**
> "Este commit es el primer informe: documento el diagnóstico del problema y la
> solución aplicada, para dejar registro escrito de lo que se hizo."

**Comando para mostrarlo:**
`git show e0a98c2`

---

## 4. Commit `40afffe` — Informe final detallado

**Mensaje:**
`docs: agregar informe final detallado del panel de administracion`

**Qué contiene:**
- Archivo `INFORME_PANEL_ADM_FINAL.md` (362 líneas): versión completa con las
  6 secciones del panel, flujo de autenticación, datos de la base de usuarios,
  seguridad y conclusiones.

**Por qué es un commit separado:**
Es la versión ampliada y definitiva del informe, separada del primero para
diferenciar el borrador inicial del documento final.

**Cómo explicarlo a la ingeniera:**
> "Aquí subo la versión final y completa del informe, con el detalle de cada
> sección del panel, el flujo de login y la información de la base de datos."

**Comando para mostrarlo:**
`git show 40afffe`

---

## 5. Commit `16172e0` — Guía para subir a GitHub

**Mensaje:**
`docs: agregar guia paso a paso para subir el proyecto a GitHub`

**Qué contiene:**
- Archivo `SUBIR_A_GITHUB.md` (124 líneas): instrucciones paso a paso para
  publicar el proyecto en GitHub.

**Por qué es un commit separado:**
Es documentación de **procedimiento**, útil para que otra persona (o yo en el
futuro) pueda replicar la publicación del proyecto.

**Cómo explicarlo a la ingeniera:**
> "Este commit contiene una guía para que cualquiera pueda publicar el proyecto
> en GitHub paso a paso; sirve como manual de proceso."

**Comando para mostrarlo:**
`git show 16172e0`

---

## 6. Commit `01777fd` — Dependencias node_modules

**Mensaje:**
`chore: agregar dependencias node_modules para ejecutar sin npm install`

**Qué contiene:**
- Carpeta `node_modules/` (953 archivos): las librerías instaladas
  (Express, MySQL, bcrypt, etc.).

**Por qué es un commit separado:**
Es un cambio **masivo pero mecánico** (instalar/guardar dependencias). Va aparte
para no "contaminar" los commits de código propio con miles de archivos de
terceros. (Nota: lo habitual es NO subir `node_modules` y usar `npm install`;
aquí se subió a pedido, para que el proyecto corra sin instalar nada.)

**Cómo explicarlo a la ingeniera:**
> "Este commit agrega las dependencias del proyecto (las librerías de Node) para
> que funcione sin tener que instalarlas. Lo puse aparte porque son archivos de
> terceros, no código que yo escribí."

**Comando para mostrarlo:**
`git show 01777fd --stat`

---

## Tabla resumen

| # | Commit | Tipo | Proceso | Archivos |
|---|--------|------|---------|----------|
| 1 | `7f87a46` | chore | Estructura base del proyecto | 23 |
| 2 | `96f8497` | fix | Corrección del botón admin | 1 |
| 3 | `e0a98c2` | docs | Informe técnico inicial | 1 |
| 4 | `40afffe` | docs | Informe final detallado | 1 |
| 5 | `16172e0` | docs | Guía para subir a GitHub | 1 |
| 6 | `01777fd` | chore | Dependencias `node_modules` | 953 |

---

## Orden recomendado para explicar (si es en voz alta)

1. "Primero subí la **base del proyecto** (commit 1)."
2. "Luego corregí el **bug del botón de administrador** (commit 2), que era el
   problema principal: un cambio de 8 líneas."
3. "Después agregué la **documentación**: un informe inicial (3), el informe
   final (4) y una guía de publicación (5)."
4. "Por último, agregué las **dependencias** para que el proyecto funcione sin
   instalar nada (6)."

## Cómo mostrar cada commit en GitHub (lo más convincente)

1. Entrar a **https://github.com/brandonzapanaxjk07/technoStore/commits/main**
2. Hacer clic en cualquier commit → se ve el **diff** exacto (líneas verdes/rojas).
3. El commit `96f8497` es el más importante para mostrar, porque allí se ve
   claramente la corrección del botón.

## Comandos útiles para demostrar

```bash
# Ver el historial resumido
git log --oneline

# Ver qué cambió un commit concreto
git show 96f8497

# Ver solo el resumen de archivos de un commit
git show 01777fd --stat
```

---

*Documento de apoyo para la presentación del proyecto.*
