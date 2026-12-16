# Guion simple para explicar Git y GitHub (demostrar dominio)

> Objetivo: explicar con palabras sencillas qué es Git/GitHub, qué es una rama,
> un commit, un merge, y demostrar el flujo completo usando el ejemplo real del
> cambio de color del proyecto TECHNO STORE.

---

## 1. Git vs GitHub (dilo primero, en 20 segundos)

**Qué decir:**
> "**Git** es un programa que guarda el historial de cambios de un proyecto en mi
> computadora. **GitHub** es una página web donde subo ese proyecto para
> tenerlo respaldado en la nube y compartirlo con otros. O sea: Git es la
> herramienta, GitHub es donde lo publico."

Analogía:
- **Git** = el cuaderno donde anoto cada cambio.
- **GitHub** = la nube donde guardo ese cuaderno para no perderlo.

---

## 2. Los 4 conceptos clave (con analogías)

**Qué decir:**

1. **Repositorio**
   > "Es la carpeta del proyecto que Git vigila. Ahí está todo el código y su
   > historial."

2. **Commit**
   > "Es como una 'foto' del proyecto en un momento. Cada commit guarda qué
   > cambió, cuándo y con un mensaje que explica el cambio. Así puedo volver
   > atrás si algo sale mal."

3. **Rama (branch)**
   > "Es una copia paralela del proyecto para trabajar un cambio sin tocar la
   > versión principal. La principal se llama `main`. Uso una rama para probar
   > cosas sin romper lo que ya funciona."

4. **Merge**
   > "Es unir la rama con la versión principal cuando el cambio ya está listo y
   > probado."

Extras rápidos:
- **Push** = subir mis cambios a GitHub.
- **Pull** = bajar cambios que están en GitHub.
- **Pull Request** = proponer un cambio para que otro lo revise antes de unirlo.

---

## 3. El flujo que hice (explicado paso a paso)

**Qué decir, en orden:**

**Paso 1 — Revisar la rama principal**
> "Primero me aseguro de estar en `main`, la versión oficial, y que esté
> actualizada."
```bash
git checkout main
git pull
```

**Paso 2 — Crear una rama para el cambio**
> "Para un cambio de color, creo una rama aparte llamada `feature/cambio-color`.
> Así trabajo sin afectar `main`."
```bash
git checkout -b feature/cambio-color
```

**Paso 3 — Hacer el cambio**
> "Edito el archivo del color, en este caso `css/estilos.css`, y cambio el azul
> por verde."

**Paso 4 — Guardar el cambio (commit)**
> "Reviso lo que cambié y lo guardo en un commit con un mensaje claro."
```bash
git diff
git add css/estilos.css
git commit -m "feat(ui): cambiar color principal de azul a verde"
```

**Paso 5 — Subir la rama a GitHub**
> "Subo la rama a GitHub para tener respaldo y poder compartirla."
```bash
git push -u origin feature/cambio-color
```

**Paso 6 — Unir la rama a la principal (merge)**
> "Como el cambio ya está listo, vuelvo a `main` y fusiono la rama."
```bash
git checkout main
git merge feature/cambio-color --no-ff -m "merge: integrar cambio de color en main"
```

**Paso 7 — Subir la versión principal actualizada**
> "Por último subo `main` ya con el cambio integrado."
```bash
git push origin main
```

---

## 4. Cómo demostrarlo en GitHub (lo que muestras en pantalla)

**Qué decir:**
> "Aquí en GitHub pueden ver el **historial de commits** del proyecto. Cada
> commit muestra qué cambió mediante el **diff**: las líneas en verde son lo que
> se agregó y en rojo lo que se quitó."

Mostrar:
- Pestaña **Commits**: `https://github.com/brandonzapanaxjk07/technoStore/commits/main`
- La **rama**: `https://github.com/brandonzapanaxjk07/technoStore/tree/feature/cambio-color`
- El commit del color `901aaff` (se ve el cambio azul → verde)
- El commit de merge `a8fd3af` (se ve la rama unida a main)

Frase para cerrar la demo:
> "En el historial se ve claramente: creé la rama, hice el cambio en un commit,
> y luego el merge que lo integró a la versión principal."

---

## 5. Por qué hacer ramas (justificación, esto da puntos)

**Qué decir:**
> "Trabajar con ramas es una buena práctica porque:
> 1. `main` siempre queda estable y funcionando.
> 2. Cada cambio se prueba aislado.
> 3. Si algo falla, se descarta la rama y `main` no se daña.
> 4. El historial queda ordenado y fácil de revisar."

---

## 6. Preguntas que te podrían hacer (y respuestas simples)

**"¿Qué pasa si me equivoco en un commit?"**
> "Puedo revertirlo con `git revert` o volver a un commit anterior sin perder
> todo el historial."

**"¿Cuál es la diferencia entre commit y push?"**
> "El **commit** guarda el cambio en mi computadora; el **push** lo sube a
> GitHub."

**"¿Qué es main?"**
> "Es la rama principal, la versión oficial del proyecto."

**"¿Por qué no trabajar todo en main?"**
> "Porque si algo se rompe, afectaría la versión oficial. Con ramas trabajo
> seguro y solo integro lo que ya funciona."

**"¿Qué es un merge conflict?"**
> "Es cuando dos ramas cambian la misma línea y Git no sabe cuál elegir; entonces
> me pide decidir manualmente cuál dejar."

---

## 7. Cierre (frase final)

> "En resumen: Git guarda el historial de cambios y GitHub lo publica. Yo
> trabajo en una rama, hago commits de cada avance, y cuando está listo lo
> fusiono a main con un merge. Así mantengo el proyecto ordenado, respaldado y
> sin romper la versión principal."

---

## Tabla de referencia rápida (para tener a mano)

| Acción | Comando |
|--------|---------|
| Ver estado | `git status` |
| Ver historial | `git log --oneline` |
| Crear/cambiar rama | `git checkout -b nombre-rama` |
| Cambiar a una rama | `git checkout nombre-rama` |
| Guardar cambio | `git add .` + `git commit -m "mensaje"` |
| Subir rama | `git push -u origin nombre-rama` |
| Fusionar rama | `git merge nombre-rama` |
| Ver ramas | `git branch -a` |

---

*Documento de apoyo para la exposición. Enfoque: explicar Git/GitHub, ramas,
commits y merge de forma simple, usando el ejemplo real del cambio de color.*
