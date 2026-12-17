(function () {
  var params = new URLSearchParams(location.search);
  var q = params.get('q');
  var held = document.querySelector('.held');
  if (q && held) {
    var only = params.get('sources') === 'only';
    held.textContent = 'Held on this page: “' + q + '”. Sources only: ' + (only ? 'on' : 'off') + '. This specimen does not call the agent.';
  }

  document.querySelectorAll('.copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.parentElement.querySelector('pre').innerText;
      var done = function (label) {
        btn.textContent = label;
        window.setTimeout(function () { btn.textContent = 'Copy'; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done('Copied'); }, function () { done('Select the block'); });
      } else {
        done('Select the block');
      }
    });
  });

  document.querySelectorAll('.directory').forEach(function (table) {
    var buttons = table.querySelectorAll('.sort');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var th = btn.parentElement;
        var idx = Array.prototype.indexOf.call(th.parentElement.children, th);
        var tbody = table.tBodies[0];
        var rows = Array.prototype.slice.call(tbody.rows);
        var dir = btn.getAttribute('data-dir') === 'asc' ? 'desc' : 'asc';
        buttons.forEach(function (other) {
          other.setAttribute('data-dir', '');
          other.parentElement.setAttribute('aria-sort', 'none');
        });
        btn.setAttribute('data-dir', dir);
        th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : 'descending');
        rows.sort(function (a, b) {
          var at = a.cells[idx].getAttribute('data-sort') || a.cells[idx].innerText.trim();
          var bt = b.cells[idx].getAttribute('data-sort') || b.cells[idx].innerText.trim();
          var cmp = at.localeCompare(bt, 'en', { numeric: true });
          return dir === 'asc' ? cmp : -cmp;
        });
        rows.forEach(function (row) { tbody.appendChild(row); });
      });
    });
  });
})();
