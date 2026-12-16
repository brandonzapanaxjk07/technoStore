# Instrucciones para subir el informe a GitHub

## Paso 1: Crear el repositorio en GitHub.com

1. Ve a https://github.com/new
2. **Nombre del repositorio:** `brandonzapanaxjk07-techstore` (o el nombre que prefieras)
3. **Descripción (opcional):** "Panel de administración TECHNO STORE - Informe técnico"
4. **Visibility:** Elige "Public" o "Private" según prefieras
5. **No inicializar con:** `.gitignore`, `LICENSE` o `README` (los haremos después)
6. Haz clic en "Create repository"

## Paso 2: Ejecutar los siguientes comandos en PowerShell o CMD

### En tu terminal (PowerShell o CMD):

```powershell
# Navegar al directorio del proyecto
cd E:\Tienda_Online

# Inicializar repositorio Git
git init

# Agregar los archivos del informe
git add INFORME_PANEL_ADM_FINAL.md

# Crear el primer commit
git commit -m "Informe panel administración TECHNO STORE"

# Agregar el repositorio remoto (reemplaza TU-USUARIO con tu username de GitHub)
git remote add origin git@github.com:brandonzapanaxjk07/brandonzapanaxjk07-techstore.git

# Si usas HTTPS en lugar de SSH, usa esta línea en su lugar:
# git remote add origin https://github.com/brandonzapanaxjk07/brandonzapanaxjk07-techstore.git

# Subir los archivos al repositorio principal
git push -u origin main
```

### O si prefieres usar HTTPS:

```powershell
cd E:\Tienda_Online
git init
git add INFORME_PANEL_ADM_FINAL.md
git commit -m "Informe panel administración TECHNO STORE"
git remote add origin https://github.com/brandonzapanaxjk07/brandonzapanaxjk07-techstore.git
git push -u origin main
```

## Paso 3: Verificar la subida

1. Ve a https://github.com/brandonzapanaxjk07/brandonzapanaxjk07-techstore
2. Deberías ver el archivo `INFORME_PANEL_ADM_FINAL.md`
3. Haz clic para ver el contenido formateado

## Archivos que se subirán

El repositorio contendrá:
- `INFORME_PANEL_ADM_FINAL.md` - El informe completo (12,343 caracteres)
- `.gitignore` (se creará automáticamente después del primer commit)
- `README.md` (se puede crear después)

## Personalización Opcional

### Agregar un README.md

Después de subir, puedes agregar un README creando el archivo y fazendo push:

```powershell
# En tu terminal
echo "# TECHNO STORE - Panel de Administración" > README.md
git add README.md
git commit -m "Agregar README con descripción del proyecto"
git push -u origin main
```

### Agregar otros archivos del proyecto

Si quieres subir también otros archivos (código fuente, CSS, JS, etc.):

```powershell
# Agregar todos los archivos
git add .
# O agregar archivos específicos
git add js/ css/ server/ database/ *.html
git commit -m "Agregar estructura del proyecto TECHNO STORE"
git push -u origin main
```

## Solución de problemas

### Error: "remote origin already exists"
Si ya intentaste agregar el repositorio antes:
```powershell
git remote remove origin
git remote add origin git@github.com:brandonzapanaxjk07/brandonzapanaxjk07-techstore.git
```

### Error: "fatal: refusing to merge unrelated histories"
Si ocurre este error al hacer push:
```powershell
git push -u origin main --allow-unrelated-histories
```

### Error de autenticación
Si GitHub pide credenciales:
- Usa tu token de acceso personal (PAT) en lugar de tu contraseña
- Genera uno en: Configuración de GitHub → Developer settings → Personal access tokens → Tokens (classic)
- O configura credenciales en el Gestor de credenciales de Windows

## Confirmación exitosa

Cuando termines, deberías ver en tu terminal algo como:

```
Enumerating objects: 1, done.
Writing objects: 100% (1/1), 12.3 KB | 0 bytes/s, done.
Total 1 (delta 0), reused 0 (delta 0)
To git@github.com:brandonzapanaxjk07/brandonzapanaxjk07-techstore.git
 * [new branch]      main -> main
 * [branch main] set up to track remote branch main.
```

¡Listo! Tu informe del panel de administración ya está en GitHub bajo tu usuario `brandonzapanaxjk07`.