/* ============================================================
   مشويات الباشا — منطق المنيو والسلة
   رقم الواتساب والرسالة: عدّلهم من الإعدادات تحت
   ============================================================ */

var SETTINGS = {
    whatsapp: '201007475474',        // رقم المطعم بصيغة دولية بدون + وبدون 0
    greeting: 'طلب من منيو مشويات الباشا:' // أول سطر في رسالة الواتساب
};

(function () {
    var MENU = window.MENU || [];
    var cart = {};            // key -> { name, size, price, qty }
    var active = MENU.length ? MENU[0].id : null;

    var tabsEl = document.getElementById('tabs');
    var menuEl = document.getElementById('menu');
    var cartEl = document.getElementById('cart');
    var linesEl = document.getElementById('cart-lines');
    var countEl = document.getElementById('bar-count');
    var totalEl = document.getElementById('bar-total');
    var orderEl = document.getElementById('order-btn');
    var clearEl = document.getElementById('clear-btn');
    var pillEl = document.getElementById('wa-pill');

    function fmt(n) {
        return n.toLocaleString('en-US');
    }

    function itemsLabel(n) {
        if (n === 1) return 'صنف واحد في السلة';
        if (n === 2) return 'صنفين في السلة';
        if (n <= 10) return n + ' أصناف في السلة';
        return n + ' صنف في السلة';
    }

    function keyOf(name, size) {
        return name + '|' + (size || '');
    }

    function add(name, size, price) {
        var key = keyOf(name, size);
        if (cart[key]) cart[key].qty += 1;
        else cart[key] = { name: name, size: size, price: price, qty: 1 };
        render();
    }

    function step(key, delta) {
        if (!cart[key]) return;
        cart[key].qty += delta;
        if (cart[key].qty <= 0) delete cart[key];
        render();
    }

    function lines() {
        return Object.keys(cart).map(function (k) { return cart[k]; });
    }

    function totals() {
        var count = 0, total = 0;
        lines().forEach(function (l) { count += l.qty; total += l.qty * l.price; });
        return { count: count, total: total };
    }

    function waLink() {
        var body = lines().map(function (l) {
            return '• ' + l.name + (l.size ? ' (' + l.size + ')' : '') + ' × ' + l.qty + ' = ' + fmt(l.price * l.qty) + ' ج.م';
        }).join('\n');
        var message = SETTINGS.greeting + '\n\n' + body + '\n\nالإجمالي: ' + fmt(totals().total) + ' ج.م';
        return 'https://wa.me/' + SETTINGS.whatsapp + '?text=' + encodeURIComponent(message);
    }

    function esc(text) {
        return String(text).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    function renderTabs() {
        tabsEl.innerHTML = MENU.map(function (c) {
            return '<button type="button" class="tab' + (c.id === active ? ' is-on' : '') + '"' +
                ' data-cat="' + esc(c.id) + '" aria-pressed="' + (c.id === active) + '">' + esc(c.title) + '</button>';
        }).join('');
    }

    function priceButton(name, size, price, qty) {
        var aria = 'أضف ' + name + (size ? ' ' + size : '') + ' بـ ' + price + ' جنيه';
        var cls = 'price' + (size ? '' : ' is-single') + (qty ? ' is-in' : '');
        var lbl = qty ? (size ? size + ' ×' + qty : 'في السلة ×' + qty) : (size || 'أضف');
        var value = '<span class="price-val">' + price + '</span>';
        var label = '<span class="price-lbl">' + esc(lbl) + '</span>';
        return '<button type="button" class="' + cls + '"' +
            ' data-add="' + esc(name) + '" data-size="' + esc(size || '') + '" data-price="' + price + '"' +
            ' aria-label="' + esc(aria) + '">' +
            (size ? value + label : label + ' ' + value) +
            '</button>';
    }

    function renderMenu() {
        var category = MENU.filter(function (c) { return c.id === active; })[0] || MENU[0];
        if (!category) { menuEl.innerHTML = ''; return; }

        var items = category.groups.reduce(function (all, g) { return all.concat(g.items); }, []);
        var compact = category.id === 'extras';
        var html = '<section class="sec">' +
            '<div class="sec-head"><h2>' + esc(category.title) + '</h2>' +
            (category.note ? '<p class="note">' + esc(category.note) + '</p>' : '') +
            '</div>';

        if (compact) {
            html += '<ul class="compact">';
            items.forEach(function (item) {
                var qty = cart[keyOf(item.n, '')] ? cart[keyOf(item.n, '')].qty : 0;
                html += '<li><span class="compact-name">' + esc(item.n) + '</span>' +
                    priceButton(item.n, '', item.p, qty) + '</li>';
            });
            html += '</ul>';
        } else {
            html += '<ul class="items">';
            items.forEach(function (item) {
                html += '<li class="item"><div class="item-head"><h3>' + esc(item.n) + '</h3>' +
                    (item.badge ? '<span class="serves">' + esc(item.badge) + '</span>' : '') + '</div>';
                if (item.d) html += '<p class="desc">' + esc(item.d) + '</p>';
                html += '<div class="prices">';
                if (item.s) {
                    item.s.forEach(function (pair) {
                        var qty = cart[keyOf(item.n, pair[0])] ? cart[keyOf(item.n, pair[0])].qty : 0;
                        html += priceButton(item.n, pair[0], pair[1], qty);
                    });
                } else {
                    var qty = cart[keyOf(item.n, '')] ? cart[keyOf(item.n, '')].qty : 0;
                    html += priceButton(item.n, '', item.p, qty);
                }
                html += '</div></li>';
            });
            html += '</ul>';
        }
        html += '</section>';
        menuEl.innerHTML = html;
    }

    function renderCart() {
        var t = totals();
        countEl.textContent = t.count ? itemsLabel(t.count) : 'السلة فاضية';
        totalEl.textContent = fmt(t.total);

        if (t.count) {
            orderEl.href = waLink();
            orderEl.classList.remove('is-off');
            orderEl.removeAttribute('aria-disabled');
        } else {
            orderEl.href = '#';
            orderEl.classList.add('is-off');
            orderEl.setAttribute('aria-disabled', 'true');
        }

        if (!t.count) { cartEl.hidden = true; linesEl.innerHTML = ''; return; }
        cartEl.hidden = false;
        linesEl.innerHTML = lines().map(function (l) {
            var key = keyOf(l.name, l.size);
            return '<li><div class="line-name"><span>' + esc(l.name) + (l.size ? ' — ' + esc(l.size) : '') + '</span>' +
                '<span class="line-price">' + fmt(l.price * l.qty) + ' ج.م</span></div>' +
                '<div class="stepper">' +
                '<button type="button" data-step="-1" data-key="' + esc(key) + '" aria-label="قلل ' + esc(l.name) + '">−</button>' +
                '<span>' + l.qty + '</span>' +
                '<button type="button" data-step="1" data-key="' + esc(key) + '" aria-label="زود ' + esc(l.name) + '">+</button>' +
                '</div></li>';
        }).join('');
    }

    function render() {
        renderMenu();
        renderCart();
    }

    tabsEl.addEventListener('click', function (event) {
        var button = event.target.closest('[data-cat]');
        if (!button) return;
        active = button.getAttribute('data-cat');
        renderTabs();
        renderMenu();
        menuEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    menuEl.addEventListener('click', function (event) {
        var button = event.target.closest('[data-add]');
        if (!button) return;
        add(button.getAttribute('data-add'), button.getAttribute('data-size'), Number(button.getAttribute('data-price')));
    });

    linesEl.addEventListener('click', function (event) {
        var button = event.target.closest('[data-step]');
        if (!button) return;
        step(button.getAttribute('data-key'), Number(button.getAttribute('data-step')));
    });

    clearEl.addEventListener('click', function () {
        cart = {};
        render();
    });

    pillEl.href = 'https://wa.me/' + SETTINGS.whatsapp;

    renderTabs();
    render();
})();
