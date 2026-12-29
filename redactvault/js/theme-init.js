(function () {
  try {
    var stored = localStorage.getItem('redactvault_color_scheme');
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (stored === 'dark' || stored === 'light') {
      document.documentElement.dataset.theme = stored;
      if (meta) meta.content = stored;
    }
  } catch (e) {
    // ignore
  }
})();
