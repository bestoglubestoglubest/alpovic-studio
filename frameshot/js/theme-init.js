(function () {
  try {
    var stored = localStorage.getItem('frameshot_color_scheme');
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta && (stored === 'dark' || stored === 'light')) {
      meta.content = stored;
    }
  } catch (e) {
    // ignore storage restriction
  }
})();
