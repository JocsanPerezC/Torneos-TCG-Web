// Modo oscuro antes del primer dibujo, para que la página no se vea clara un instante.
// Es un archivo aparte porque la CSP de vercel.json no permite scripts dentro del HTML.
// La misma lógica está en src/lib/appearance/theme.ts: si cambias la clave o las rutas, cámbialas en ambos.
(function () {
  try {
    var lightOnly = ['/', '/about', '/privacy', '/terms'];
    if (
      localStorage.getItem('torneos-tcg.theme') === 'dark' &&
      lightOnly.indexOf(location.pathname) === -1
    ) {
      document.documentElement.classList.add('dark');
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', '#1a1813');
    }
  } catch {
    // Sin almacenamiento, la app arranca en claro.
  }
})();
