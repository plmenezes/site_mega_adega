/* ==========================================================================
   ESTADO GLOBAL & DADOS INICIAIS (ADEGAFLOW ERP)
   ========================================================================== */
const state = {
  sefazOnline: true,
  saleMode: 'varejo', // 'varejo' | 'atacado'
  currentRoleIndex: 0,
  roles: [
    { name: 'Operador de Caixa (João)', role: 'OPERADOR', maxDiscount: 10 },
    { name: 'Gerente de Loja (Mariana)', role: 'GERENTE', maxDiscount: 35 }
  ],
  products: [
    {
      id: 1,
      ean: '7891001',
      name: 'Vinho Tinto Malbec Reserva 750ml',
      category: 'Vinho',
      alcoholic: true,
      ncm: '2204.21.00',
      cest: '02.001.00',
      costPrice: 38.00,
      retailPrice: 74.90,
      wholesalePrice: 62.00,
      boxQty: 6,
      minStock: 12,
      taxRate: 0.28,
      lots: [
        { code: 'L-MAL01', qty: 8, expiry: '2027-03-15' },
        { code: 'L-MAL02', qty: 18, expiry: '2028-09-20' }
      ]
    },
    {
      id: 2,
      ean: '7891002',
      name: 'Cerveja IPA Artesanal Lata 473ml',
      category: 'Cerveja',
      alcoholic: true,
      ncm: '2203.00.00',
      cest: '03.001.00',
      costPrice: 7.50,
      retailPrice: 15.90,
      wholesalePrice: 12.50,
      boxQty: 12,
      minStock: 24,
      taxRate: 0.32,
      lots: [
        { code: 'L-IPA09', qty: 14, expiry: '2026-12-28' }, // Perto do vencimento
        { code: 'L-IPA10', qty: 48, expiry: '2027-05-10' }
      ]
    },
    {
      id: 3,
      ean: '7891003',
      name: 'Whisky Single Malt 12 Anos 750ml',
      category: 'Destilado',
      alcoholic: true,
      ncm: '2208.30.20',
      cest: '02.015.00',
      costPrice: 145.00,
      retailPrice: 259.00,
      wholesalePrice: 229.00,
      boxQty: 6,
      minStock: 6,
      taxRate: 0.38,
      lots: [
        { code: 'L-WHK01', qty: 9, expiry: '2030-01-01' }
      ]
    },
    {
      id: 4,
      ean: '7891004',
      name: 'Água Tônica Botânica 350ml',
      category: 'Não Alcoólico',
      alcoholic: false,
      ncm: '2202.10.00',
      cest: '03.007.00',
      costPrice: 2.80,
      retailPrice: 6.50,
      wholesalePrice: 4.90,
      boxQty: 12,
      minStock: 20,
      taxRate: 0.18,
      lots: [
        { code: 'L-TON04', qty: 36, expiry: '2027-08-12' }
      ]
    },
    {
      id: 5,
      ean: '7891005',
      name: 'Combo Gin Tônica Premium (Gin + 4 Tônicas)',
      category: 'Combo',
      alcoholic: true,
      ncm: '2208.50.00',
      cest: '02.018.00',
      costPrice: 82.00,
      retailPrice: 149.90,
      wholesalePrice: 135.00,
      boxQty: 1,
      minStock: 5,
      taxRate: 0.34,
      lots: [
        { code: 'L-CMB01', qty: 4, expiry: '2027-04-30' } // Abaixo do estoque mínimo
      ]
    }
  ],
  cart: [],
  invoices: [
    {
      number: '000418',
      series: '1',
      model: 'NFC-e',
      timestamp: '11/12/2026 09:42:10',
      accessKey: '5326 1211 2233 4400 0199 6500 1000 0004 1819 2837 4651',
      total: 149.80,
      status: 'AUTORIZADA',
      customerDoc: '123.456.789-00',
      payment: 'PIX',
      items: [{ name: 'Vinho Tinto Malbec Reserva 750ml', qty: 2, unitPrice: 74.90 }]
    }
  ],
  auditLogs: []
};

/* ==========================================================================
   UTILITÁRIOS
   ========================================================================== */
const formatBRL = (val) =>
  val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const getTotalStock = (product) =>
  product.lots.reduce((acc, lot) => acc + lot.qty, 0);

const getSortedLotsFEFO = (product) =>
  [...product.lots].sort((a, b) => new Date(a.expiry) - new Date(b.expiry));

const isExpiringSoon = (dateStr) => {
  const diffDays = (new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24);
  return diffDays <= 45;
};

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function logAudit(moduleName, action, details) {
  const activeRole = state.roles[state.currentRoleIndex];
  state.auditLogs.unshift({
    timestamp: new Date().toLocaleString('pt-BR'),
    user: activeRole.name,
    module: moduleName,
    action,
    details
  });
  renderAuditLogs();
}

function pulseArchitecture(nodeIds) {
  nodeIds.forEach((id, idx) => {
    const el = document.getElementById(id);
    if (!el) return;
    setTimeout(() => {
      el.classList.add('pulse');
      setTimeout(() => el.classList.remove('pulse'), 1400);
    }, idx * 250);
  });
}

/* ==========================================================================
   RENDERIZAÇÃO DO CATÁLOGO E CARRINHO (PDV)
   ========================================================================== */
function renderProducts() {
  const grid = document.getElementById('pdv-product-grid');
  const search = document.getElementById('pdv-search').value.trim().toLowerCase();
  const catFilter = document.getElementById('pdv-category-filter').value;

  const filtered = state.products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search) || p.ean.includes(search);
    const matchesCat = catFilter === 'ALL' || p.category === catFilter;
    return matchesSearch && matchesCat;
  });

  grid.innerHTML = filtered
    .map((p) => {
      const totalStock = getTotalStock(p);
      const isOut = totalStock <= 0;
      const price =
        state.saleMode === 'varejo' ? p.retailPrice : p.wholesalePrice;
      const unitLabel =
        state.saleMode === 'atacado' && p.boxQty > 1
          ? `Cx c/ ${p.boxQty} (${formatBRL(price * p.boxQty)})`
          : 'Unidade';

      return `
        <div class="product-card ${isOut ? 'out-of-stock' : ''}" onclick="${isOut ? '' : `addToCart(${p.id})`}">
          <div>
            <div class="prod-tags">
              <span class="tag tag-cat">${p.category}</span>
              ${p.alcoholic ? '<span class="tag tag-alc">+18</span>' : ''}
              ${p.category === 'Combo' ? '<span class="tag tag-combo">KIT</span>' : ''}
              <span class="tag ${totalStock <= p.minStock ? 'tag-low' : 'tag-ok'}">
                ${totalStock} un.
              </span>
            </div>
            <div class="prod-name" style="margin-top:0.45rem;">${p.name}</div>
            <div class="prod-meta">EAN: ${p.ean} • ${unitLabel}</div>
          </div>
          <div class="prod-price-row">
            <span class="prod-price">${formatBRL(price)}</span>
            <span class="prod-stock">${isOut ? 'Sem saldo' : '+ Adicionar'}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

function addToCart(productId) {
  const product = state.products.find((p) => p.id === productId);
  if (!product) return;

  const stepQty =
    state.saleMode === 'atacado' && product.boxQty > 1 ? product.boxQty : 1;
  const available = getTotalStock(product);

  const existing = state.cart.find((item) => item.productId === productId);
  const currentQty = existing ? existing.qty : 0;

  if (currentQty + stepQty > available) {
    showToast(`Saldo insuficiente para "${product.name}". Disponível: ${available} un.`, 'warning');
    return;
  }

  if (existing) {
    existing.qty += stepQty;
  } else {
    state.cart.push({
      productId: product.id,
      qty: stepQty
    });
  }

  renderCart();
}

function updateCartQty(productId, delta) {
  const idx = state.cart.findIndex((i) => i.productId === productId);
  if (idx === -1) return;

  const product = state.products.find((p) => p.id === productId);
  const available = getTotalStock(product);
  const nextQty = state.cart[idx].qty + delta;

  if (nextQty <= 0) {
    state.cart.splice(idx, 1);
  } else if (nextQty > available) {
    showToast(`Limite de estoque atingido (${available} un.).`, 'warning');
  } else {
    state.cart[idx].qty = nextQty;
  }
  renderCart();
}

function renderCart() {
  const listEl = document.getElementById('pdv-cart-list');
  const ageBox = document.getElementById('age-verification-box');

  if (state.cart.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:1.5rem 0; font-size:0.82rem;">Nenhum item bipado no cupom atual.</div>`;
    ageBox.style.display = 'none';
    document.getElementById('chk-age-verified').checked = false;
    updateTotals();
    return;
  }

  let hasAlcohol = false;

  listEl.innerHTML = state.cart
    .map((item) => {
      const p = state.products.find((prod) => prod.id === item.productId);
      if (p.alcoholic) hasAlcohol = true;
      const unitPrice =
        state.saleMode === 'varejo' ? p.retailPrice : p.wholesalePrice;
      const subtotal = unitPrice * item.qty;

      return `
        <div class="cart-item">
          <div class="cart-item-info">
            <div class="cart-item-title">${p.name}</div>
            <div class="cart-item-sub">${item.qty}x ${formatBRL(unitPrice)} = <strong>${formatBRL(subtotal)}</strong></div>
          </div>
          <div class="qty-controls">
            <button type="button" class="qty-btn" onclick="updateCartQty(${p.id}, -1)">-</button>
            <span class="mono" style="min-width:22px; text-align:center;">${item.qty}</span>
            <button type="button" class="qty-btn" onclick="updateCartQty(${p.id}, 1)">+</button>
          </div>
        </div>
      `;
    })
    .join('');

  ageBox.style.display = hasAlcohol ? 'flex' : 'none';
  updateTotals();
}

function updateTotals() {
  const activeRole = state.roles[state.currentRoleIndex];
  const discountInput = document.getElementById('pdv-discount');
  let discountPct = parseFloat(discountInput.value) || 0;

  // Trava RBAC de desconto
  if (discountPct > activeRole.maxDiscount) {
    discountPct = activeRole.maxDiscount;
    discountInput.value = discountPct;
    showToast(
      `Perfil ${activeRole.role} limitado a ${activeRole.maxDiscount}% de desconto.`,
      'warning'
    );
  }
  if (discountPct < 0) discountPct = 0;

  let subtotal = 0;
  let taxes = 0;

  state.cart.forEach((item) => {
    const p = state.products.find((prod) => prod.id === item.productId);
    const unitPrice =
      state.saleMode === 'varejo' ? p.retailPrice : p.wholesalePrice;
    const lineTotal = unitPrice * item.qty;
    subtotal += lineTotal;
    taxes += lineTotal * p.taxRate;
  });

  const discountVal = subtotal * (discountPct / 100);
  const grandTotal = Math.max(0, subtotal - discountVal);

  document.getElementById('cart-subtotal').textContent = formatBRL(subtotal);
  document.getElementById('cart-discount-val').textContent = `- ${formatBRL(discountVal)}`;
  document.getElementById('cart-taxes-val').textContent = formatBRL(taxes * (1 - discountPct / 100));
  document.getElementById('cart-total').textContent = formatBRL(grandTotal);

  // Cálculo de troco se pagamento em Dinheiro
  const cashReceived = parseFloat(document.getElementById('pdv-cash-received').value) || 0;
  const change = Math.max(0, cashReceived - grandTotal);
  document.getElementById('pdv-change-output').textContent = formatBRL(change);

  return { subtotal, discountVal, grandTotal, taxes };
}

/* ==========================================================================
   FINALIZAÇÃO DE VENDA (BAIXA FEFO + EMISSÃO FISCAL)
   ========================================================================== */
function checkoutSale() {
  if (state.cart.length === 0) {
    showToast('Adicione pelo menos um produto ao carrinho.', 'warning');
    return;
  }

  const hasAlcohol = state.cart.some((item) => {
    const p = state.products.find((prod) => prod.id === item.productId);
    return p && p.alcoholic;
  });

  if (hasAlcohol && !document.getElementById('chk-age-verified').checked) {
    showToast('Confirme a verificação de maioridade (+18 anos) antes de concluir.', 'danger');
    return;
  }

  const docType = document.getElementById('pdv-doc-type').value;
  const customerDoc = document.getElementById('pdv-customer-doc').value.trim();

  if (docType === 'NF-e' && customerDoc.length < 11) {
    showToast('Informe o CNPJ/CPF do destinatário para emissão de NF-e B2B.', 'warning');
    return;
  }

  const { grandTotal } = updateTotals();
  const payment = document.getElementById('pdv-payment').value;
  const soldItemsSummary = [];
  const fefoConsumedLogs = [];

  // 1. Baixa de Estoque seguindo regra FEFO (First Expired, First Out)
  state.cart.forEach((item) => {
    const p = state.products.find((prod) => prod.id === item.productId);
    const unitPrice =
      state.saleMode === 'varejo' ? p.retailPrice : p.wholesalePrice;
    soldItemsSummary.push({
      name: p.name,
      qty: item.qty,
      unitPrice
    });

    let remainingToDeduct = item.qty;
    const sortedLots = getSortedLotsFEFO(p);

    sortedLots.forEach((lot) => {
      if (remainingToDeduct <= 0 || lot.qty <= 0) return;
      const deducted = Math.min(lot.qty, remainingToDeduct);
      lot.qty -= deducted;
      remainingToDeduct -= deducted;
      fefoConsumedLogs.push(`${p.ean} [Lote ${lot.code}: -${deducted} un.]`);
    });

    // Remove lotes zerados
    p.lots = p.lots.filter((l) => l.qty > 0);
  });

  // 2. Geração de Nota Fiscal (Online ou Contingência Offline RF14)
  const nextNum = String(419 + state.invoices.length).padStart(6, '0');
  const statusSefaz = state.sefazOnline ? 'AUTORIZADA' : 'CONTINGÊNCIA OFFLINE';
  const randomKey = Array.from({ length: 11 }, () =>
    Math.floor(1000 + Math.random() * 9000)
  ).join(' ');

  const newInvoice = {
    number: nextNum,
    series: '1',
    model: docType,
    timestamp: new Date().toLocaleString('pt-BR'),
    accessKey: randomKey,
    total: grandTotal,
    status: statusSefaz,
    customerDoc: customerDoc || 'Consumidor Não Identificado',
    payment,
    items: soldItemsSummary
  };

  state.invoices.unshift(newInvoice);

  // 3. Auditoria & Animação de Fluxo
  logAudit(
    'PDV / Fiscal',
    `Venda Finalizada (${docType})`,
    `Nota #${nextNum} • Total ${formatBRL(grandTotal)} • Status: ${statusSefaz} • FEFO: ${fefoConsumedLogs.join(', ')}`
  );
  pulseArchitecture(['node-pdv', 'node-fefo', 'node-fiscal', 'node-audit']);

  // Limpa carrinho e atualiza telas
  state.cart = [];
  document.getElementById('pdv-discount').value = 0;
  document.getElementById('pdv-cash-received').value = '';
  renderCart();
  renderProducts();
  renderStockTable();
  renderFiscalTable();
  openDanfeModal(newInvoice);

  showToast(
    state.sefazOnline
      ? `${docType} #${nextNum} autorizada pela SEFAZ!`
      : `SEFAZ Offline: ${docType} #${nextNum} emitida em Contingência (RF14).`,
    state.sefazOnline ? 'success' : 'warning'
  );
}

/* ==========================================================================
   ESTOQUE, LOTES FEFO & ENTRADA XML (ABA 2)
   ========================================================================== */
function renderStockTable() {
  const tbody = document.getElementById('stock-table-body');
  let totalUnits = 0;
  let totalCostValue = 0;
  let criticalAlerts = 0;

  tbody.innerHTML = state.products
    .map((p) => {
      const stock = getTotalStock(p);
      totalUnits += stock;
      totalCostValue += stock * p.costPrice;

      const sortedLots = getSortedLotsFEFO(p);
      const hasExpiring = sortedLots.some((l) => isExpiringSoon(l.expiry));
      const isLowStock = stock <= p.minStock;

      if (hasExpiring || isLowStock) criticalAlerts++;

      const lotsHtml = sortedLots.length
        ? sortedLots
            .map((l) => {
              const expWarn = isExpiringSoon(l.expiry);
              return `<div class="mono" style="margin-bottom:2px;">
                <span class="tag ${expWarn ? 'tag-low' : 'tag-ok'}">${l.code}</span>
                ${l.qty} un. (Val: ${l.expiry.split('-').reverse().join('/')})
              </div>`;
            })
            .join('')
        : '<span class="tag tag-low">Sem lotes ativos</span>';

      return `
        <tr>
          <td class="mono">${p.ean}</td>
          <td><strong>${p.name}</strong><br><span style="font-size:0.72rem; color:var(--text-secondary);">${p.category}</span></td>
          <td class="mono">${p.ncm}<br><span style="color:var(--text-muted);">${p.cest}</span></td>
          <td>${lotsHtml}</td>
          <td class="mono"><strong>${stock} un.</strong></td>
          <td class="mono">${p.minStock} un.</td>
          <td class="mono">${formatBRL(p.retailPrice)} / <span style="color:var(--gold-accent);">${formatBRL(p.wholesalePrice)}</span></td>
          <td>
            ${
              isLowStock
                ? '<span class="tag tag-low">Estoque Baixo</span>'
                : hasExpiring
                ? '<span class="tag tag-alc">Venc. Próximo</span>'
                : '<span class="tag tag-ok">Normal</span>'
            }
          </td>
        </tr>
      `;
    })
    .join('');

  document.getElementById('kpi-total-skus').textContent = state.products.length;
  document.getElementById('kpi-total-units').textContent = totalUnits;
  document.getElementById('kpi-stock-value').textContent = formatBRL(totalCostValue);
  document.getElementById('kpi-critical-alerts').textContent = criticalAlerts;
  document.getElementById('alert-counter').textContent = criticalAlerts;
  document.getElementById('badge-stock-alerts').textContent = criticalAlerts;
}

function simulateXmlImport() {
  const target = state.products[4]; // Combo Gin Tônica Premium
  const newLotCode = `L-XML${Math.floor(100 + Math.random() * 900)}`;
  target.lots.push({
    code: newLotCode,
    qty: 15,
    expiry: '2027-11-30'
  });

  logAudit(
    'Estoque / XML',
    'Importação NF-e de Compra (RF06)',
    `Entrada de +15 un. em "${target.name}" (Lote ${newLotCode})`
  );
  renderProducts();
  renderStockTable();
  showToast(`XML NF-e importado: +15 un. adicionadas em ${target.name}.`, 'success');
}

/* ==========================================================================
   MÓDULO FISCAL & DANFE (ABA 3)
   ========================================================================== */
function renderFiscalTable() {
  const tbody = document.getElementById('fiscal-table-body');
  const offlineCount = state.invoices.filter(
    (inv) => inv.status === 'CONTINGÊNCIA OFFLINE'
  ).length;

  document.getElementById('badge-contingencia').textContent = `${offlineCount} Offline`;

  tbody.innerHTML = state.invoices
    .map(
      (inv, index) => `
      <tr>
        <td class="mono"><strong>#${inv.number}</strong> / Série ${inv.series}</td>
        <td><span class="tag tag-cat">${inv.model}</span></td>
        <td class="mono">${inv.timestamp}</td>
        <td class="mono" style="font-size:0.7rem;">${inv.accessKey}</td>
        <td class="mono"><strong>${formatBRL(inv.total)}</strong></td>
        <td>
          <span class="tag ${inv.status === 'AUTORIZADA' ? 'tag-ok' : 'tag-alc'}">
            ${inv.status}
          </span>
        </td>
        <td>
          <button type="button" class="btn btn-secondary btn-sm" onclick="openDanfeModalByIndex(${index})">
            📄 Ver DANFE
          </button>
        </td>
      </tr>
    `
    )
    .join('');
}

function syncOfflineInvoices() {
  if (!state.sefazOnline) {
    showToast('Não é possível sincronizar: SEFAZ continua OFFLINE.', 'danger');
    return;
  }

  let synced = 0;
  state.invoices.forEach((inv) => {
    if (inv.status === 'CONTINGÊNCIA OFFLINE') {
      inv.status = 'AUTORIZADA';
      synced++;
    }
  });

  if (synced === 0) {
    showToast('Nenhuma nota em contingência pendente de transmissão.', 'info');
    return;
  }

  logAudit(
    'Fiscal / SEFAZ',
    'Sincronização Contingência (RF15)',
    `${synced} documento(s) transmitido(s) e autorizado(s) na SEFAZ.`
  );
  renderFiscalTable();
  showToast(`${synced} nota(s) sincronizada(s) com sucesso!`, 'success');
}

function openDanfeModalByIndex(index) {
  openDanfeModal(state.invoices[index]);
}

function openDanfeModal(inv) {
  const content = document.getElementById('danfe-content');
  const itemsLines = inv.items
    .map(
      (it) =>
        `<div>${it.qty}x ${it.name}<br>&nbsp;&nbsp;&nbsp;Unit: ${formatBRL(it.unitPrice)} | Total: ${formatBRL(it.qty * it.unitPrice)}</div>`
    )
    .join('');

  content.innerHTML = `
    <div class="danfe-center">
      <strong>ADEGAFLOW COMÉRCIO DE BEBIDAS LTDA</strong><br>
      CNPJ: 12.345.678/0001-99 • IE: 07.123.456/001-00<br>
      SHCS Asa Sul - Brasília/DF<br>
      <strong>DOCUMENTO AUXILIAR DA ${inv.model}</strong>
    </div>
    <div class="danfe-divider"></div>
    <div>
      <strong>Número:</strong> ${inv.number} &nbsp;|&nbsp; <strong>Série:</strong> ${inv.series}<br>
      <strong>Emissão:</strong> ${inv.timestamp}<br>
      <strong>Status SEFAZ:</strong> ${inv.status}<br>
      <strong>Destinatário:</strong> ${inv.customerDoc}
    </div>
    <div class="danfe-divider"></div>
    <div><strong>ITENS DA VENDA:</strong></div>
    ${itemsLines}
    <div class="danfe-divider"></div>
    <div>
      <strong>FORMA DE PAGAMENTO:</strong> ${inv.payment}<br>
      <strong>VALOR TOTAL:</strong> ${formatBRL(inv.total)}
    </div>
    <div class="danfe-divider"></div>
    <div class="danfe-center" style="font-size:0.68rem;">
      CHAVE DE ACESSO:<br>
      ${inv.accessKey}
    </div>
  `;

  document.getElementById('modal-danfe').classList.add('open');
}

/* ==========================================================================
   AUDITORIA (ABA 4)
   ========================================================================== */
function renderAuditLogs() {
  const tbody = document.getElementById('audit-table-body');
  document.getElementById('badge-logs').textContent = state.auditLogs.length;

  tbody.innerHTML = state.auditLogs
    .map(
      (log) => `
      <tr>
        <td class="mono">${log.timestamp}</td>
        <td><strong>${log.user}</strong></td>
        <td><span class="tag tag-cat">${log.module}</span></td>
        <td>${log.action}</td>
        <td style="color:var(--text-secondary);">${log.details}</td>
      </tr>
    `
    )
    .join('');
}

/* ==========================================================================
   EVENT LISTENERS & INICIALIZAÇÃO
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  // Navegação entre abas
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // Alternar Varejo / Atacado
  document.getElementById('mode-varejo').addEventListener('click', (e) => {
    state.saleMode = 'varejo';
    e.target.classList.add('active');
    document.getElementById('mode-atacado').classList.remove('active');
    renderProducts();
    renderCart();
  });

  document.getElementById('mode-atacado').addEventListener('click', (e) => {
    state.saleMode = 'atacado';
    e.target.classList.add('active');
    document.getElementById('mode-varejo').classList.remove('active');
    renderProducts();
    renderCart();
  });

  // Busca EAN (Enter bipa direto no carrinho)
  const searchInput = document.getElementById('pdv-search');
  searchInput.addEventListener('input', renderProducts);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const code = searchInput.value.trim();
      const exact = state.products.find((p) => p.ean === code);
      if (exact) {
        addToCart(exact.id);
        searchInput.value = '';
        renderProducts();
      }
    }
  });

  document.getElementById('pdv-category-filter').addEventListener('change', renderProducts);
  document.getElementById('pdv-discount').addEventListener('input', updateTotals);
  document.getElementById('pdv-cash-received').addEventListener('input', updateTotals);

  // Tipo de Documento (NFC-e / NF-e)
  document.getElementById('pdv-doc-type').addEventListener('change', (e) => {
    const lbl = document.getElementById('lbl-customer-doc');
    const inp = document.getElementById('pdv-customer-doc');
    if (e.target.value === 'NF-e') {
      lbl.textContent = 'CNPJ / CPF Obrigatório (B2B)';
      inp.placeholder = '00.000.000/0001-00';
    } else {
      lbl.textContent = 'CPF na Nota (Opcional)';
      inp.placeholder = '000.000.000-00';
    }
  });

  // Forma de Pagamento (exibe troco se Dinheiro)
  document.getElementById('pdv-payment').addEventListener('change', (e) => {
    document.getElementById('cash-change-box').style.display =
      e.target.value === 'Dinheiro' ? 'block' : 'none';
  });

  // Botões principais PDV
  document.getElementById('btn-clear-cart').addEventListener('click', () => {
    state.cart = [];
    renderCart();
  });
  document.getElementById('btn-checkout').addEventListener('click', checkoutSale);

  // Simular queda/retorno SEFAZ
  document.getElementById('btn-toggle-sefaz').addEventListener('click', () => {
    state.sefazOnline = !state.sefazOnline;
    const dot = document.getElementById('sefaz-dot');
    const lbl = document.getElementById('sefaz-label');
    if (state.sefazOnline) {
      dot.className = 'dot online';
      lbl.textContent = 'ONLINE (200ms)';
      lbl.style.color = 'var(--success)';
      showToast('Conexão com WebService SEFAZ restabelecida.', 'success');
    } else {
      dot.className = 'dot offline';
      lbl.textContent = 'OFFLINE (Contingência)';
      lbl.style.color = 'var(--warning)';
      showToast('SEFAZ indisponível: Modo Contingência Offline ativado.', 'warning');
    }
    logAudit('SEFAZ', 'Alteração de Status', state.sefazOnline ? 'ONLINE' : 'OFFLINE');
  });

  // Trocar Perfil RBAC
  document.getElementById('btn-switch-role').addEventListener('click', () => {
    state.currentRoleIndex = (state.currentRoleIndex + 1) % state.roles.length;
    const active = state.roles[state.currentRoleIndex];
    document.getElementById('current-role-label').textContent = active.name;
    document.getElementById('discount-limit-hint').textContent = `(Máx. ${active.role}: ${active.maxDiscount}%)`;
    updateTotals();
    logAudit('Segurança / RBAC', 'Troca de Operador', `Perfil alterado para ${active.name}`);
    showToast(`Perfil alterado para ${active.name}`, 'info');
  });

  // Estoque & Modais
  document.getElementById('btn-import-xml').addEventListener('click', simulateXmlImport);
  document.getElementById('btn-sync-contingencia').addEventListener('click', syncOfflineInvoices);
  document.getElementById('btn-close-danfe').addEventListener('click', () => {
    document.getElementById('modal-danfe').classList.remove('open');
  });

  document.getElementById('btn-open-new-lot').addEventListener('click', () => {
    const select = document.getElementById('lot-product-select');
    select.innerHTML = state.products
      .map((p) => `<option value="${p.id}">${p.ean} - ${p.name}</option>`)
      .join('');
    document.getElementById('modal-new-lot').classList.add('open');
  });

  document.getElementById('btn-close-lot-modal').addEventListener('click', () => {
    document.getElementById('modal-new-lot').classList.remove('open');
  });

  document.getElementById('form-new-lot').addEventListener('submit', (e) => {
    e.preventDefault();
    const prodId = Number(document.getElementById('lot-product-select').value);
    const code = document.getElementById('lot-code').value.trim();
    const qty = Number(document.getElementById('lot-qty').value);
    const expiry = document.getElementById('lot-expiry').value;

    const product = state.products.find((p) => p.id === prodId);
    if (product) {
      product.lots.push({ code, qty, expiry });
      logAudit('Estoque / FEFO', 'Entrada Manual de Lote', `+${qty} un. em ${product.name} (Lote ${code}, Val: ${expiry})`);
      renderProducts();
      renderStockTable();
      showToast(`Lote ${code} adicionado com sucesso!`, 'success');
    }
    document.getElementById('modal-new-lot').classList.remove('open');
    e.target.reset();
  });

  // Exportar Logs JSON
  document.getElementById('btn-export-logs').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.auditLogs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'adegaflow-auditoria.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Atalhos de Teclado (F2, F4, ESC)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F2') {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'F4') {
      e.preventDefault();
      checkoutSale();
    } else if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.remove('open'));
    }
  });

  // Renderização inicial
  logAudit('Sistema', 'Inicialização ERP', 'AdegaFlow ERP carregado com motor FEFO e mensageria fiscal.');
  renderProducts();
  renderCart();
  renderStockTable();
  renderFiscalTable();
});