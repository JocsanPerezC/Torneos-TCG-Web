---
name: captura
description: Toma capturas de una ruta de la app (normalmente una sección de /muestrario) en computadora y celular, en español e inglés, con Chrome headless y Vite en un puerto libre. Úsala para verificar un cambio visual o cuando pidan ver cómo queda una pantalla.
---

<!-- Skill del proyecto. La misma copia vive en .claude/skills/ (Claude Code) y .agents/skills/ (Codex): si cambias una, cambia la otra. -->

# Captura

Todo el trabajo lo hace `scripts/captura.mjs`: levanta Vite en un puerto libre, abre Chrome headless (`C:/Program Files/Google/Chrome/Application/chrome.exe`, o `CHROME_PATH`), fija el idioma en `localStorage`, toma las capturas y cierra todo al terminar. No uses `--window-size`: en Windows no baja de 500 px; el script emula el tamaño con el protocolo de DevTools.

## Pasos

1. Elige qué capturar:
   - Componentes y pantallas que exigen sesión (estadísticas, contador, admin): `/muestrario`, con datos de `src/features/showcase/fixtures.ts`. Las secciones tienen id (`foundations`, `buttons`, `fields`, `badges`, `feedback`, `containers`, `identity`, `navigation`, `metrics`, `tournament`, `house-rules`, `statistics`, `counter`, `admin`, `landing`; la lista está en `ComponentShowcasePage.tsx`).
   - Pantallas públicas: su ruta directa (`about`, `trial`, `login`…). Sin variables de Supabase la app corre en modo demo.
   - Si el cambio no aparece en el muestrario y la pantalla necesita sesión, agrégalo antes al muestrario.
2. Corre el script. Escribe la ruta **sin la barra inicial** (Git Bash convierte `/muestrario` en una ruta de Windows) y guarda en el directorio temporal de la sesión, no en el repo:

   ```bash
   node scripts/captura.mjs muestrario#counter --out <carpeta-temporal>
   node scripts/captura.mjs muestrario --selector "#badges" --view mobile --lang en --out <carpeta-temporal>
   node scripts/captura.mjs about --full --reduce-motion --out <carpeta-temporal>
   ```

   Opciones: `--view desktop,tablet,mobile` (1440, 768 y 390 px; por defecto `desktop,mobile`), `--lang es,en` (por defecto ambos), `--selector <css>` recorta a un elemento, `--full` toma la página completa, `--reduce-motion` quita animaciones (útil en el landing por GSAP), `--dark` captura en modo oscuro (el landing y las páginas legales siempre salen en claro), `--wait-for <css>` espera a que aparezca un elemento (útil para fotografiar una animación con distintos `--wait`), `--wait <ms>` espera más tras cargar (por defecto 1200), `--url http://localhost:5173` usa un servidor ya levantado. El script imprime la ruta absoluta de cada PNG.

3. Abre cada PNG y revisa, según `docs/design-system.md`: textos sin cortar ni desbordar en los dos idiomas (el inglés suele ser más corto, el español más largo), 390 px sin scroll horizontal, contraste, foco y jerarquía. Si algo se ve mal, corrígelo y vuelve a capturar solo esa vista.
4. Informa qué revisaste (rutas, tamaños e idiomas), qué encontraste y las rutas absolutas de las capturas.

Si Chrome o Vite no arrancan, el script termina con un mensaje; no dejes procesos abiertos ni reintentes en bucle.
