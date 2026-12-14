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

  // 真实浏览器访问信标：绕过边缘缓存，过滤非 JS 爬虫与 webdriver 自动化脚本
  (function trackRealPageView() {
    try {
      if (navigator.webdriver) return;
      if (document.visibilityState === 'prerender') return;
      var path = window.location.pathname || '/';
      if (path.indexOf('/admin') === 0 || path.indexOf('/api/') === 0) return;
      var payload = JSON.stringify({ path: path });
      var send = function () {
        if (document.visibilityState === 'hidden') return;
        if (navigator.sendBeacon) {
          var blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon('/api/pv', blob);
        } else if (window.fetch) {
          fetch('/api/pv', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            keepalive: true,
          }).catch(function () {});
        }
      };
      setTimeout(send, 800);
    } catch (e) {}
  })();
})();
