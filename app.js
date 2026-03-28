// Weekly Report Generator

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const DAY_LABELS = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday' };
const SUB_TABS = ['leads', 'issues', 'sales', 'priorities'];

// State
const STATE = {
  weekStart: null,       // Date object for Monday of selected week
  activeDay: 'monday',
  activeSubTab: 'leads',
  activeView: 'daily-input',
  data: null
};

// ── Utility ──

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function weekKey(mondayDate) {
  const y = mondayDate.getFullYear();
  const jan1 = new Date(y, 0, 1);
  const days = Math.floor((mondayDate - jan1) / 86400000);
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `weeklyReport_${y}_W${String(week).padStart(2, '0')}`;
}

function defaultDayData() {
  return {
    leads: { inbound: 0, outbound: 0, discovery: 0 },
    issues: { client: '', cleaner: '' },
    sales: { salesToday: 0, missed: 0, followups: 0, referrals: 0, reviews: 0 },
    priorities: ['', '', '']
  };
}

function defaultWeekData(mondayDate) {
  const days = {};
  DAYS.forEach(d => { days[d] = defaultDayData(); });
  return { weekStart: mondayDate.toISOString(), days, reflections: '' };
}

// ── Persistence ──

function loadWeekData() {
  const key = weekKey(STATE.weekStart);
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      STATE.data = JSON.parse(stored);
      return;
    } catch (e) { /* fall through */ }
  }
  STATE.data = defaultWeekData(STATE.weekStart);
}

function saveWeekData() {
  const key = weekKey(STATE.weekStart);
  localStorage.setItem(key, JSON.stringify(STATE.data));
}

// ── Week Navigation ──

function setWeek(mondayDate) {
  STATE.weekStart = mondayDate;
  loadWeekData();
  const friday = new Date(mondayDate);
  friday.setDate(friday.getDate() + 4);
  document.getElementById('week-label').textContent =
    `${formatDate(mondayDate)} – ${formatDate(friday)}`;
  render();
}

function shiftWeek(offset) {
  const d = new Date(STATE.weekStart);
  d.setDate(d.getDate() + offset * 7);
  setWeek(d);
}

// ── Tab Switching ──

function setActiveTab(container, attr, value) {
  container.querySelectorAll('.tab-item').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute(attr) === value);
  });
}

function setView(view) {
  STATE.activeView = view;
  setActiveTab(document.getElementById('view-tabs'), 'data-view', view);
  document.getElementById('daily-input-view').classList.toggle('hidden', view !== 'daily-input');
  document.getElementById('report-view').classList.toggle('hidden', view !== 'report');
  render();
}

function setDay(day) {
  STATE.activeDay = day;
  setActiveTab(document.getElementById('day-tabs'), 'data-day', day);
  renderSubTabContent();
}

function setSubTab(tab) {
  STATE.activeSubTab = tab;
  setActiveTab(document.getElementById('sub-tabs'), 'data-subtab', tab);
  renderSubTabContent();
}

// ── Form Rendering ──

function render() {
  if (STATE.activeView === 'daily-input') {
    renderSubTabContent();
  } else {
    renderReport();
  }
}

function renderSubTabContent() {
  const container = document.getElementById('sub-tab-content');
  const dayData = STATE.data.days[STATE.activeDay];

  switch (STATE.activeSubTab) {
    case 'leads':
      container.innerHTML = `
        <div class="form-group">
          <label for="f-inbound">Inbound Lead Count</label>
          <input type="number" id="f-inbound" min="0" data-section="leads" data-field="inbound" value="${dayData.leads.inbound}">
        </div>
        <div class="form-group">
          <label for="f-outbound">Outbound Calls Today</label>
          <input type="number" id="f-outbound" min="0" data-section="leads" data-field="outbound" value="${dayData.leads.outbound}">
        </div>
        <div class="form-group">
          <label for="f-discovery">Discovery Calls</label>
          <input type="number" id="f-discovery" min="0" data-section="leads" data-field="discovery" value="${dayData.leads.discovery}">
        </div>`;
      break;

    case 'issues':
      container.innerHTML = `
        <div class="form-group">
          <label for="f-client">Client Issues</label>
          <textarea id="f-client" data-section="issues" data-field="client" placeholder="Describe any client issues...">${dayData.issues.client}</textarea>
        </div>
        <div class="form-group">
          <label for="f-cleaner">Cleaner Issues</label>
          <textarea id="f-cleaner" data-section="issues" data-field="cleaner" placeholder="Describe any cleaner issues...">${dayData.issues.cleaner}</textarea>
        </div>`;
      break;

    case 'sales':
      container.innerHTML = `
        <div class="form-group">
          <label for="f-sales">Sales Today</label>
          <input type="number" id="f-sales" min="0" data-section="sales" data-field="salesToday" value="${dayData.sales.salesToday}">
        </div>
        <div class="form-group">
          <label for="f-missed">Missed Sales</label>
          <input type="number" id="f-missed" min="0" data-section="sales" data-field="missed" value="${dayData.sales.missed}">
        </div>
        <div class="form-group">
          <label for="f-followups">Follow-ups Done</label>
          <input type="number" id="f-followups" min="0" data-section="sales" data-field="followups" value="${dayData.sales.followups}">
        </div>
        <div class="form-group">
          <label for="f-referrals">Referrals Done</label>
          <input type="number" id="f-referrals" min="0" data-section="sales" data-field="referrals" value="${dayData.sales.referrals}">
        </div>
        <div class="form-group">
          <label for="f-reviews">Reviews Received</label>
          <input type="number" id="f-reviews" min="0" data-section="sales" data-field="reviews" value="${dayData.sales.reviews}">
        </div>`;
      break;

    case 'priorities':
      container.innerHTML = `
        <div class="form-group">
          <label for="f-p1">Priority 1</label>
          <input type="text" id="f-p1" data-section="priorities" data-field="0" placeholder="Top priority for the day..." value="${dayData.priorities[0]}">
        </div>
        <div class="form-group">
          <label for="f-p2">Priority 2</label>
          <input type="text" id="f-p2" data-section="priorities" data-field="1" placeholder="Second priority..." value="${dayData.priorities[1]}">
        </div>
        <div class="form-group">
          <label for="f-p3">Priority 3</label>
          <input type="text" id="f-p3" data-section="priorities" data-field="2" placeholder="Third priority..." value="${dayData.priorities[2]}">
        </div>`;
      break;
  }
}

// ── Event Delegation for Form Inputs ──

document.getElementById('sub-tab-content').addEventListener('input', (e) => {
  const { section, field } = e.target.dataset;
  if (!section) return;

  const dayData = STATE.data.days[STATE.activeDay];

  if (section === 'priorities') {
    dayData.priorities[parseInt(field)] = e.target.value;
  } else if (e.target.type === 'number') {
    dayData[section][field] = parseInt(e.target.value) || 0;
  } else {
    dayData[section][field] = e.target.value;
  }

  saveWeekData();
});

// ── Report Generation ──

function sumField(section, field) {
  return DAYS.reduce((sum, day) => sum + (STATE.data.days[day][section][field] || 0), 0);
}

function renderReport() {
  const d = STATE.data;

  // Totals
  const totalInbound = sumField('leads', 'inbound');
  const totalOutbound = sumField('leads', 'outbound');
  const totalDiscovery = sumField('leads', 'discovery');
  const totalSales = sumField('sales', 'salesToday');
  const totalMissed = sumField('sales', 'missed');
  const totalFollowups = sumField('sales', 'followups');
  const totalReferrals = sumField('sales', 'referrals');
  const totalReviews = sumField('sales', 'reviews');

  const conversionRate = totalInbound > 0 ? ((totalSales / totalInbound) * 100).toFixed(1) : '0.0';
  const followupRate = (totalMissed + totalSales) > 0
    ? ((totalFollowups / (totalMissed + totalSales)) * 100).toFixed(1)
    : '0.0';

  // Lead Activity table
  const leadRows = DAYS.map(day => {
    const l = d.days[day].leads;
    return `<tr>
      <td>${DAY_LABELS[day]}</td>
      <td>${l.inbound}</td>
      <td>${l.outbound}</td>
      <td>${l.discovery}</td>
    </tr>`;
  }).join('');

  // Sales table
  const salesRows = DAYS.map(day => {
    const s = d.days[day].sales;
    return `<tr>
      <td>${DAY_LABELS[day]}</td>
      <td>${s.salesToday}</td>
      <td>${s.missed}</td>
      <td>${s.followups}</td>
    </tr>`;
  }).join('');

  // Issues
  const issueItems = [];
  DAYS.forEach(day => {
    const iss = d.days[day].issues;
    if (iss.client.trim()) {
      issueItems.push(`<li><span class="day-label">${DAY_LABELS[day]}</span> <span class="issue-type">[Client]</span> ${escapeHtml(iss.client)}</li>`);
    }
    if (iss.cleaner.trim()) {
      issueItems.push(`<li><span class="day-label">${DAY_LABELS[day]}</span> <span class="issue-type">[Cleaner]</span> ${escapeHtml(iss.cleaner)}</li>`);
    }
  });

  // Priorities summary
  const priorityItems = [];
  DAYS.forEach(day => {
    const ps = d.days[day].priorities.filter(p => p.trim());
    if (ps.length) {
      priorityItems.push(`<li><span class="day-label">${DAY_LABELS[day]}</span> ${ps.map(p => escapeHtml(p)).join('; ')}</li>`);
    }
  });

  document.getElementById('report-output').innerHTML = `
    <h2 style="margin-bottom:0.25rem;">Weekly Report</h2>
    <p style="color:var(--color-text-muted);margin-bottom:1.5rem;font-size:0.85rem;">
      ${formatDate(STATE.weekStart)} – ${formatDate(new Date(STATE.weekStart.getTime() + 4 * 86400000))}
    </p>

    <!-- 1. Lead Activity -->
    <div class="report-section">
      <h2>1. Lead Activity</h2>
      <div class="metric-cards" style="margin-bottom:1rem;">
        <div class="metric-card">
          <div class="metric-value">${totalInbound}</div>
          <div class="metric-label">Inbound Leads</div>
        </div>
        <div class="metric-card">
          <div class="metric-value">${totalOutbound}</div>
          <div class="metric-label">Outbound Calls</div>
        </div>
        <div class="metric-card">
          <div class="metric-value">${totalDiscovery}</div>
          <div class="metric-label">Discovery Calls</div>
        </div>
      </div>
      <table class="report-table">
        <thead><tr><th>Day</th><th>Inbound</th><th>Outbound</th><th>Discovery</th></tr></thead>
        <tbody>
          ${leadRows}
          <tr><td class="total">Total</td><td class="total">${totalInbound}</td><td class="total">${totalOutbound}</td><td class="total">${totalDiscovery}</td></tr>
        </tbody>
      </table>
    </div>

    <!-- 2. New Client Sales -->
    <div class="report-section">
      <h2>2. New Client Sales</h2>
      <div class="metric-cards" style="margin-bottom:1rem;">
        <div class="metric-card accent">
          <div class="metric-value">${totalSales}</div>
          <div class="metric-label">Total Sales</div>
        </div>
        <div class="metric-card danger">
          <div class="metric-value">${totalMissed}</div>
          <div class="metric-label">Missed Sales</div>
        </div>
        <div class="metric-card">
          <div class="metric-value">${totalFollowups}</div>
          <div class="metric-label">Follow-ups Done</div>
        </div>
      </div>
      <table class="report-table">
        <thead><tr><th>Day</th><th>Sales</th><th>Missed</th><th>Follow-ups</th></tr></thead>
        <tbody>
          ${salesRows}
          <tr><td class="total">Total</td><td class="total">${totalSales}</td><td class="total">${totalMissed}</td><td class="total">${totalFollowups}</td></tr>
        </tbody>
      </table>
    </div>

    <!-- 3. Referrals -->
    <div class="report-section">
      <h2>3. Referrals</h2>
      <div class="metric-cards">
        <div class="metric-card accent">
          <div class="metric-value">${totalReferrals}</div>
          <div class="metric-label">Total Referrals</div>
        </div>
        ${DAYS.map(day => `
          <div class="metric-card">
            <div class="metric-value">${d.days[day].sales.referrals}</div>
            <div class="metric-label">${DAY_LABELS[day]}</div>
          </div>`).join('')}
      </div>
    </div>

    <!-- 4. Reviews -->
    <div class="report-section">
      <h2>4. Reviews</h2>
      <div class="metric-cards">
        <div class="metric-card accent">
          <div class="metric-value">${totalReviews}</div>
          <div class="metric-label">Total Reviews</div>
        </div>
        ${DAYS.map(day => `
          <div class="metric-card">
            <div class="metric-value">${d.days[day].sales.reviews}</div>
            <div class="metric-label">${DAY_LABELS[day]}</div>
          </div>`).join('')}
      </div>
    </div>

    <!-- 5. Financial Metrics -->
    <div class="report-section">
      <h2>5. Financial Metrics</h2>
      <div class="metric-cards">
        <div class="metric-card">
          <div class="metric-value">${conversionRate}%</div>
          <div class="metric-label">Lead-to-Sale Conversion</div>
        </div>
        <div class="metric-card">
          <div class="metric-value">${followupRate}%</div>
          <div class="metric-label">Follow-up Rate</div>
        </div>
        <div class="metric-card ${totalMissed > totalSales ? 'danger' : 'accent'}">
          <div class="metric-value">${totalSales + totalMissed}</div>
          <div class="metric-label">Total Opportunities</div>
        </div>
      </div>
    </div>

    <!-- 6. 3 R's Tracking -->
    <div class="report-section">
      <h2>6. 3 R's Tracking</h2>
      <p style="color:var(--color-text-muted);font-size:0.85rem;margin-bottom:0.75rem;">Recurring Clients, Reviews, and Referrals</p>
      <div class="metric-cards">
        <div class="metric-card">
          <div class="metric-value">${totalSales}</div>
          <div class="metric-label">Recurring Clients (Sales)</div>
        </div>
        <div class="metric-card accent">
          <div class="metric-value">${totalReviews}</div>
          <div class="metric-label">Reviews</div>
        </div>
        <div class="metric-card accent">
          <div class="metric-value">${totalReferrals}</div>
          <div class="metric-label">Referrals</div>
        </div>
      </div>
    </div>

    <!-- 7. Operational Issues -->
    <div class="report-section">
      <h2>7. Operational Issues</h2>
      ${issueItems.length
        ? `<ul class="issues-list">${issueItems.join('')}</ul>`
        : '<p style="color:var(--color-text-muted);font-size:0.9rem;">No issues reported this week.</p>'}
    </div>

    <!-- 8. Weekly Reflections -->
    <div class="report-section">
      <h2>8. Weekly Reflections</h2>
      <textarea class="report-textarea" id="reflections-input" placeholder="What went well? What could be improved? Key takeaways for next week...">${escapeHtml(d.reflections)}</textarea>

      ${priorityItems.length ? `
        <h3 style="margin-top:1rem;">Daily Priorities Summary</h3>
        <ul class="issues-list">${priorityItems.join('')}</ul>
      ` : ''}
    </div>
  `;

  // Bind reflections textarea
  document.getElementById('reflections-input').addEventListener('input', (e) => {
    STATE.data.reflections = e.target.value;
    saveWeekData();
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Copy & Print ──

function buildPlainTextReport() {
  const d = STATE.data;
  const totalInbound = sumField('leads', 'inbound');
  const totalOutbound = sumField('leads', 'outbound');
  const totalDiscovery = sumField('leads', 'discovery');
  const totalSales = sumField('sales', 'salesToday');
  const totalMissed = sumField('sales', 'missed');
  const totalFollowups = sumField('sales', 'followups');
  const totalReferrals = sumField('sales', 'referrals');
  const totalReviews = sumField('sales', 'reviews');
  const conversionRate = totalInbound > 0 ? ((totalSales / totalInbound) * 100).toFixed(1) : '0.0';
  const followupRate = (totalMissed + totalSales) > 0
    ? ((totalFollowups / (totalMissed + totalSales)) * 100).toFixed(1) : '0.0';

  const friday = new Date(STATE.weekStart.getTime() + 4 * 86400000);
  let text = `WEEKLY REPORT\n${formatDate(STATE.weekStart)} – ${formatDate(friday)}\n`;
  text += '='.repeat(50) + '\n\n';

  text += '1. LEAD ACTIVITY\n';
  text += '-'.repeat(30) + '\n';
  text += `${'Day'.padEnd(12)}${'Inbound'.padEnd(10)}${'Outbound'.padEnd(10)}Discovery\n`;
  DAYS.forEach(day => {
    const l = d.days[day].leads;
    text += `${DAY_LABELS[day].padEnd(12)}${String(l.inbound).padEnd(10)}${String(l.outbound).padEnd(10)}${l.discovery}\n`;
  });
  text += `${'TOTAL'.padEnd(12)}${String(totalInbound).padEnd(10)}${String(totalOutbound).padEnd(10)}${totalDiscovery}\n\n`;

  text += '2. NEW CLIENT SALES\n';
  text += '-'.repeat(30) + '\n';
  text += `Total Sales: ${totalSales}  |  Missed: ${totalMissed}  |  Follow-ups: ${totalFollowups}\n\n`;

  text += `3. REFERRALS: ${totalReferrals}\n\n`;
  text += `4. REVIEWS: ${totalReviews}\n\n`;

  text += '5. FINANCIAL METRICS\n';
  text += '-'.repeat(30) + '\n';
  text += `Conversion Rate: ${conversionRate}%\nFollow-up Rate: ${followupRate}%\nTotal Opportunities: ${totalSales + totalMissed}\n\n`;

  text += "6. 3 R'S TRACKING\n";
  text += '-'.repeat(30) + '\n';
  text += `Recurring Clients: ${totalSales}  |  Reviews: ${totalReviews}  |  Referrals: ${totalReferrals}\n\n`;

  text += '7. OPERATIONAL ISSUES\n';
  text += '-'.repeat(30) + '\n';
  let hasIssues = false;
  DAYS.forEach(day => {
    const iss = d.days[day].issues;
    if (iss.client.trim()) { text += `${DAY_LABELS[day]} [Client]: ${iss.client}\n`; hasIssues = true; }
    if (iss.cleaner.trim()) { text += `${DAY_LABELS[day]} [Cleaner]: ${iss.cleaner}\n`; hasIssues = true; }
  });
  if (!hasIssues) text += 'No issues reported.\n';
  text += '\n';

  text += '8. WEEKLY REFLECTIONS\n';
  text += '-'.repeat(30) + '\n';
  text += (d.reflections.trim() || 'No reflections added.') + '\n';

  return text;
}

function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

// ── Event Listeners ──

document.getElementById('view-tabs').addEventListener('click', (e) => {
  const view = e.target.getAttribute('data-view');
  if (view) setView(view);
});

document.getElementById('day-tabs').addEventListener('click', (e) => {
  const day = e.target.getAttribute('data-day');
  if (day) setDay(day);
});

document.getElementById('sub-tabs').addEventListener('click', (e) => {
  const tab = e.target.getAttribute('data-subtab');
  if (tab) setSubTab(tab);
});

document.getElementById('prev-week').addEventListener('click', () => shiftWeek(-1));
document.getElementById('next-week').addEventListener('click', () => shiftWeek(1));

document.getElementById('copy-report').addEventListener('click', () => {
  const text = buildPlainTextReport();
  navigator.clipboard.writeText(text).then(() => {
    showToast('Report copied to clipboard!');
  }).catch(() => {
    showToast('Failed to copy. Try selecting the text manually.');
  });
});

document.getElementById('print-report').addEventListener('click', () => {
  // Switch to report view for print
  if (STATE.activeView !== 'report') setView('report');
  setTimeout(() => window.print(), 100);
});

// ── Init ──

(function init() {
  const today = new Date();
  const monday = getMonday(today);
  setWeek(monday);
})();
