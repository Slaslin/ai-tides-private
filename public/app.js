(function () {
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // 左侧分类侧栏：可收缩，状态记在 localStorage
  var KEY = 'aitides-sidebar-collapsed';
  var toggle = document.getElementById('catCollapse');
  if (toggle) {
    var apply = function (collapsed) {
      document.body.classList.toggle('sidebar-collapsed', collapsed);
      toggle.setAttribute('aria-expanded', String(!collapsed));
    };
    try {
      apply(localStorage.getItem(KEY) === '1');
    } catch (e) {
      apply(false);
    }
    toggle.addEventListener('click', function () {
      var next = !document.body.classList.contains('sidebar-collapsed');
      apply(next);
      try {
        localStorage.setItem(KEY, next ? '1' : '0');
      } catch (e) {}
    });
  }

  document.querySelectorAll('.copy-link').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = btn.getAttribute('data-url') || window.location.href;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () {
          var old = btn.innerHTML;
          btn.innerHTML = '已复制';
          setTimeout(function () {
            btn.innerHTML = old;
            if (window.lucide) window.lucide.createIcons();
          }, 1400);
        });
      }
    });
  });
})();
