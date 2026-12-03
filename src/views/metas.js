import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  formatFullDateISO,
  diffDaysISO,
  monthsRemainingUntilISO,
  addMonthsToDate,
  getTodayISO,
} from '../utils/format.js';
import {
  getGoals,
  getAccounts,
  getPlannedItems,
  upsertGoal,
  deleteGoal,
  completeStudySemesterCycle,
} from '../db/database.js';
import { openCdtContributeModal, openCdtYieldModal } from './patrimonio.js';
import { showToast } from '../components/toast.js';

const GOAL_IMAGE_MAP = {
  ahorro: './assets/goals/ahorro.jpg',
  moto: './assets/goals/moto.jpg',
  tech3d: './assets/goals/tech3d.jpg',
  viaje: './assets/goals/viaje.jpg',
};

function computeGoalMetrics(goal, accMap) {
  const linkedAcc = goal.account_id ? accMap.get(goal.account_id) : null;
  // Si está vinculada a un CDT, el ahorrado es SIEMPRE el saldo real de esa cuenta CDT
  const saved = linkedAcc ? Math.max(0, Number(linkedAcc.balance) || 0) : Math.max(0, Number(goal.saved_amount) || 0);
  const target = Math.max(0, Number(goal.target_amount) || 0);
  const remaining = Math.max(0, target - saved);
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

  const isStudy = goal.goal_type === 'estudio' || Number(goal.recurring_months) > 0;
  const cycleMonths = Number(goal.recurring_months) || 6;
  const monthsLeft = monthsRemainingUntilISO(goal.target_date);

  // Negocio: (objetivo - ahorrado) / meses restantes; Estudio: valor / 6
  const monthlySuggested = isStudy
    ? Math.ceil(target / cycleMonths)
    : Math.ceil(remaining / Math.max(1, monthsLeft));

  return {
    linkedAcc,
    saved,
    target,
    remaining,
    pct,
    isStudy,
    monthsLeft,
    monthlySuggested,
  };
}

function openGoalEditorModal(overlayRoot, { goal = null, accounts, onSaved, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  const cdtAccounts = accounts.filter((a) => a.type === 'cdt');
  const isEdit = Boolean(goal?.id);
  const gType = goal?.goal_type || 'negocio';
  const defaultDate = goal?.target_date || addMonthsToDate(gType === 'estudio' ? 6 : 12).iso;

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-ge-close>
      <div class="sheet" data-ge-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">${isEdit ? 'Editar meta' : 'Nueva meta'}</h2>
          <button class="icon-btn" data-ge-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <div class="field">
          <label>Tipo de meta</label>
          <select id="ge-type" class="input">
            <option value="negocio" ${gType === 'negocio' ? 'selected' : ''}>Negocio (valor objetivo y fecha · no se repite)</option>
            <option value="estudio" ${gType === 'estudio' ? 'selected' : ''}>Estudio (valor semestre · se repite cada 6 meses)</option>
            <option value="general" ${gType === 'general' ? 'selected' : ''}>Otra meta</option>
          </select>
        </div>

        <div class="field">
          <label>Nombre</label>
          <input id="ge-name" class="input" type="text" placeholder="Ej: Meta Negocio, Semestre Estudio..." value="${(goal?.name || '').replace(/"/g, '&quot;')}" />
        </div>

        <div class="field">
          <label>Cuenta CDT vinculada (ahorrado = saldo real del CDT)</label>
          <select id="ge-acc" class="input">
            ${cdtAccounts.map((a) => `<option value="${a.id}" ${goal?.account_id === a.id ? 'selected' : ''}>${a.name} (${formatCOP(a.balance)})</option>`).join('')}
            <option value="" ${goal && !goal.account_id ? 'selected' : ''}>Sin vincular a CDT</option>
          </select>
        </div>

        <div class="field">
          <label>Valor objetivo / semestre (COP$)</label>
          <input id="ge-target" class="input" type="text" inputmode="numeric" placeholder="0" value="${goal?.target_amount ? formatNumberDots(goal.target_amount) : ''}" />
        </div>

        <div class="field">
          <label>Fecha objetivo</label>
          <input id="ge-date" class="input" type="date" value="${defaultDate}" />
        </div>

        <div class="field">
          <label>Imagen de fondo local</label>
          <select id="ge-img" class="input">
            <option value="tech3d" ${(goal?.image_key || 'tech3d') === 'tech3d' ? 'selected' : ''}>Impresora 3D / Negocio</option>
            <option value="ahorro" ${goal?.image_key === 'ahorro' ? 'selected' : ''}>Montañas / Ahorro</option>
            <option value="moto" ${goal?.image_key === 'moto' ? 'selected' : ''}>Moto</option>
            <option value="viaje" ${goal?.image_key === 'viaje' ? 'selected' : ''}>Viaje</option>
          </select>
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          ${
            isEdit
              ? `<button class="btn btn--danger-outline" id="ge-del">${icon('trash', { size: 16 })} Borrar</button>`
              : `<button class="btn btn--soft" data-ge-close>Cancelar</button>`
          }
          <button class="btn btn--primary" id="ge-save">${icon('check', { size: 17 })} Guardar</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-ge-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-ge-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  const targetInp = overlayRoot.querySelector('#ge-target');
  targetInp?.addEventListener('input', () => {
    const v = parseMoneyInput(targetInp.value);
    targetInp.value = v > 0 ? formatNumberDots(v) : '';
  });

  const typeSel = overlayRoot.querySelector('#ge-type');
  const accSel = overlayRoot.querySelector('#ge-acc');
  typeSel?.addEventListener('change', () => {
    if (!isEdit && accSel) {
      if (typeSel.value === 'negocio' && cdtAccounts.some((a) => a.id === 'acc_cdt_negocio')) accSel.value = 'acc_cdt_negocio';
      if (typeSel.value === 'estudio' && cdtAccounts.some((a) => a.id === 'acc_cdt_estudio')) accSel.value = 'acc_cdt_estudio';
    }
  });

  overlayRoot.querySelector('#ge-del')?.addEventListener('click', async () => {
    if (!goal?.id) return;
    await deleteGoal(goal.id);
    close();
    showToast('Meta eliminada');
    await onSaved?.();
  });

  overlayRoot.querySelector('#ge-save')?.addEventListener('click', async () => {
    const name = (overlayRoot.querySelector('#ge-name')?.value || '').trim();
    const targetAmt = parseMoneyInput(targetInp?.value);
    const nextType = typeSel?.value || 'general';
    const accId = accSel?.value || null;
    const targetDate = overlayRoot.querySelector('#ge-date')?.value || defaultDate;
    const imageKey = overlayRoot.querySelector('#ge-img')?.value || 'ahorro';

    if (!name || targetAmt <= 0) {
      showToast('Ingresa un nombre y un valor objetivo mayor a COP$0');
      return;
    }

    await upsertGoal({
      ...(goal || {}),
      name,
      target_amount: targetAmt,
      target_date: targetDate,
      image_key: imageKey,
      account_id: accId,
      goal_type: nextType,
      recurring_months: nextType === 'estudio' ? 6 : 0,
      cycle_number: goal?.cycle_number || 1,
    });
    close();
    showToast('Meta guardada');
    await onSaved?.();
  });
}

function openStudyCycleModal(overlayRoot, { goal, savedInCdt, onSaved, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  const today = getTodayISO();

  overlayRoot.innerHTML = `
    <div class="sheet-backdrop" data-sc-close>
      <div class="sheet" data-sc-stop>
        <div class="sheet-header">
          <h2 class="sheet-title">Registrar pago del semestre</h2>
          <button class="icon-btn" data-sc-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
        </div>

        <p style="font-size:0.82rem;color:var(--text-secondary);margin:0 0 12px;">
          Cierra el <strong>Ciclo ${goal.cycle_number || 1}</strong> descontando el pago desde <strong>CDT Estudio</strong> (saldo actual: ${formatCOP(savedInCdt)}) y abre el siguiente ciclo de 6 meses.
        </p>

        <div class="field">
          <label>Valor pagado este semestre (COP$)</label>
          <input id="sc-paid" class="input" type="text" inputmode="numeric" value="${formatNumberDots(goal.target_amount)}" />
        </div>

        <div class="field">
          <label>Valor objetivo del siguiente semestre (editable)</label>
          <input id="sc-next" class="input" type="text" inputmode="numeric" value="${formatNumberDots(goal.target_amount)}" />
        </div>

        <div class="field">
          <label>Fecha del pago</label>
          <input id="sc-date" class="input" type="date" value="${today}" />
        </div>

        <div class="quick-actions" style="margin-bottom:0;margin-top:12px;">
          <button class="btn btn--soft" data-sc-close>Cancelar</button>
          <button class="btn btn--primary" id="sc-save">${icon('check', { size: 17 })} Cerrar ciclo e iniciar siguiente</button>
        </div>
      </div>
    </div>
  `;

  overlayRoot.querySelectorAll('[data-sc-close]').forEach((el) => el.addEventListener('click', close));
  overlayRoot.querySelector('[data-sc-stop]')?.addEventListener('click', (e) => e.stopPropagation());

  ['#sc-paid', '#sc-next'].forEach((sel) => {
    const el = overlayRoot.querySelector(sel);
    el?.addEventListener('input', () => {
      const v = parseMoneyInput(el.value);
      el.value = v > 0 ? formatNumberDots(v) : '';
    });
  });

  overlayRoot.querySelector('#sc-save')?.addEventListener('click', async () => {
    const paid = parseMoneyInput(overlayRoot.querySelector('#sc-paid')?.value);
    const nextTarget = parseMoneyInput(overlayRoot.querySelector('#sc-next')?.value);
    const dateVal = overlayRoot.querySelector('#sc-date')?.value || today;

    if (nextTarget <= 0) {
      showToast('Ingresa el valor para el siguiente semestre');
      return;
    }

    await completeStudySemesterCycle({
      goal,
      paidAmount: paid,
      nextTargetAmount: nextTarget,
      date: dateVal,
      note: `Pago ${goal.name}`,
    });
    close();
    showToast('Semestre cerrado · Nuevo ciclo de 6 meses iniciado');
    await onSaved?.();
  });
}

export async function renderMetasView(container, { openSettings, overlayRoot, setCloseOverlay }) {
  const [goals, accounts, plannedItems] = await Promise.all([getGoals(), getAccounts(), getPlannedItems()]);
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const cdtAccounts = accounts.filter((a) => a.type === 'cdt');
  const reload = () => renderMetasView(container, { openSettings, overlayRoot, setCloseOverlay });

  // Disponible mensual para ahorrar (Salario planeado - Gastos planeados)
  const plannedSalary = plannedItems
    .filter((p) => p.type === 'income')
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const plannedExpenses = plannedItems
    .filter((p) => p.type === 'expense')
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const availableToSave = Math.max(0, plannedSalary - plannedExpenses);

  const enrichedGoals = goals.map((g) => ({ goal: g, metrics: computeGoalMetrics(g, accMap) }));
  const totalMonthlyPlannedSavings = enrichedGoals.reduce((s, item) => s + item.metrics.monthlySuggested, 0);
  const exceedsAvailable = totalMonthlyPlannedSavings > 0 && totalMonthlyPlannedSavings > availableToSave;

  // Recordatorios de vencimiento real de cada CDT
  const cdtRemindersHtml = cdtAccounts
    .map((cdt) => {
      if (!cdt.cdt_maturity_date) {
        return `<div style="font-size:0.78rem;color:var(--text-secondary);padding:4px 0;"><strong>${cdt.name}:</strong> sin fecha de vencimiento (aún sin abrir · mínimo COP$500.000).</div>`;
      }
      const d = diffDaysISO(cdt.cdt_maturity_date);
      const alert = d <= 0;
      return `
        <div style="font-size:0.79rem;padding:4px 0;color:${alert ? 'var(--danger)' : 'var(--text-secondary)'};font-weight:${alert ? '800' : '500'};">
          <strong>${cdt.name}:</strong> ${d < 0 ? 'venció' : d === 0 ? 'vence HOY' : `vence en ${d} días`} (${formatFullDateISO(cdt.cdt_maturity_date)})
        </div>
      `;
    })
    .join('');

  const cardsHtml =
    enrichedGoals.length > 0
      ? enrichedGoals
          .map(({ goal: g, metrics: m }) => {
            const bgSrc = GOAL_IMAGE_MAP[g.image_key] || GOAL_IMAGE_MAP.ahorro;
            const badgeText = m.linkedAcc
              ? `${m.linkedAcc.name}${m.isStudy ? ` · Ciclo ${g.cycle_number || 1} (6m)` : ''}`
              : m.isStudy
                ? `Cada 6 meses · Ciclo ${g.cycle_number || 1}`
                : 'Meta personal';

            return `
              <div style="margin-bottom:6px;">
                <article class="goal-card">
                  <img class="goal-card__bg" src="${bgSrc}" alt="${g.name}" loading="lazy" />
                  <div class="goal-card__scrim"></div>

                  <div class="goal-card__top">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <span class="bank-card__tag" style="background:rgba(10,16,28,0.62);font-size:0.72rem;">${badgeText}</span>
                      <button type="button" class="bank-card__tag" style="background:rgba(10,16,28,0.62);font-size:0.72rem;color:#fff;" data-goal-edit="${g.id}">Editar</button>
                    </div>
                    <div class="goal-card__name">${g.name}</div>
                    <div class="goal-card__target">${formatCOP(m.target)}</div>
                    <div class="goal-card__date">
                      ${g.target_date ? `Para llegar antes del ${formatFullDateISO(g.target_date)}` : 'Sin fecha límite'}
                    </div>
                  </div>

                  <div class="goal-card__bottom">
                    <div class="goal-card__pct">${m.pct}%</div>
                    <div class="goal-progress">
                      <div class="goal-progress__fill" style="width:${m.pct}%;"></div>
                    </div>
                    <div class="goal-stats">
                      <div class="goal-stat">
                        <div class="goal-stat__label">${m.linkedAcc ? `AHORRADO (${m.linkedAcc.name.toUpperCase()})` : 'AHORRADO'}</div>
                        <div class="goal-stat__val">${formatCOP(m.saved)}</div>
                      </div>
                      <div class="goal-stat">
                        <div class="goal-stat__label">RESTANTE</div>
                        <div class="goal-stat__val">${formatCOP(m.remaining)}</div>
                      </div>
                    </div>
                    <div style="text-align:center;font-size:0.78rem;margin-top:10px;opacity:0.95;">
                      Aporte mensual sugerido: <strong>${formatCOP(m.monthlySuggested)}/mes</strong>
                      ${m.isStudy ? ' (valor ÷ 6)' : ` (${m.monthsLeft} ${m.monthsLeft === 1 ? 'mes' : 'meses'} rest.)`}
                    </div>
                  </div>
                </article>

                <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
                  ${
                    m.linkedAcc
                      ? `
                    <button type="button" class="btn btn--primary btn--sm" style="flex:1;" data-goal-contrib="${m.linkedAcc.id}">
                      ${icon('plus', { size: 14 })} Aporte al CDT
                    </button>
                    <button type="button" class="btn btn--income btn--sm" style="flex:1;" data-goal-yield="${m.linkedAcc.id}">
                      ${icon('trending', { size: 14 })} Rendimientos
                    </button>
                  `
                      : ''
                  }
                  ${
                    m.isStudy
                      ? `<button type="button" class="btn btn--soft btn--sm" style="width:100%;" data-study-close="${g.id}">${icon('check', { size: 14 })} Registrar pago del semestre y abrir siguiente ciclo</button>`
                      : ''
                  }
                </div>
              </div>
            `;
          })
          .join('')
      : `
        <div class="card card--subtle" style="text-align:center;padding:24px 16px;">
          <div style="font-size:1rem;font-weight:800;margin-bottom:6px;">Todavía no tienes metas</div>
          <div style="font-size:0.84rem;color:var(--text-secondary);">Crea tu <strong>Meta Negocio</strong> (vinculada a CDT Negocio) y tu <strong>Meta Estudio</strong> (cada 6 meses en CDT Estudio).</div>
        </div>
      `;

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Metas</h1>
          <span class="top-bar__subtitle">Vinculadas a CDT · Ahorro planeado</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="card">
        <div class="kpi-pair" style="margin-bottom:8px;">
          <div class="kpi-box">
            <div class="kpi-box__label">Ahorro planeado metas</div>
            <div class="kpi-box__value" style="color:${exceedsAvailable ? 'var(--danger)' : 'var(--accent-text)'};">${formatCOP(totalMonthlyPlannedSavings)}/mes</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-box__label">Disponible para ahorrar</div>
            <div class="kpi-box__value" style="color:var(--cat-income);">${formatCOP(availableToSave)}/mes</div>
          </div>
        </div>

        ${
          exceedsAvailable
            ? `<div class="ob-warning-box" style="margin-bottom:8px;"><strong>Aviso:</strong> La suma de aportes sugeridos (${formatCOP(totalMonthlyPlannedSavings)}/mes) supera tu disponible para ahorrar (${formatCOP(availableToSave)}/mes) por <strong>${formatCOP(totalMonthlyPlannedSavings - availableToSave)}/mes</strong>.</div>`
            : `<div style="font-size:0.76rem;color:var(--text-muted);margin-bottom:6px;">Los aportes a CDT cuentan como <strong>ahorro planeado</strong>, no como gasto.</div>`
        }

        <div style="border-top:1px solid var(--border);padding-top:8px;">
          <div style="font-size:0.74rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;margin-bottom:2px;">Vencimientos reales de CDT (30 días)</div>
          ${cdtRemindersHtml}
        </div>
      </div>

      <div class="goals-stack">${cardsHtml}</div>

      <button class="btn btn--primary btn--block" data-action="add-goal">
        ${icon('plus', { size: 18 })} Añadir una meta
      </button>
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);
  container.querySelector('[data-action="add-goal"]')?.addEventListener('click', () => {
    openGoalEditorModal(overlayRoot, { accounts, onSaved: reload, setCloseOverlay });
  });

  container.querySelectorAll('[data-goal-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = goals.find((x) => x.id === btn.dataset.goalEdit);
      if (g) openGoalEditorModal(overlayRoot, { goal: g, accounts, onSaved: reload, setCloseOverlay });
    });
  });

  container.querySelectorAll('[data-goal-contrib]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cdt = accMap.get(btn.dataset.goalContrib);
      if (cdt) openCdtContributeModal(overlayRoot, { cdtAccount: cdt, accounts, onSaved: reload, setCloseOverlay });
    });
  });

  container.querySelectorAll('[data-goal-yield]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cdt = accMap.get(btn.dataset.goalYield);
      if (cdt) openCdtYieldModal(overlayRoot, { cdtAccount: cdt, onSaved: reload, setCloseOverlay });
    });
  });

  container.querySelectorAll('[data-study-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = enrichedGoals.find((x) => x.goal.id === btn.dataset.studyClose);
      if (found) {
        openStudyCycleModal(overlayRoot, {
          goal: found.goal,
          savedInCdt: found.metrics.saved,
          onSaved: reload,
          setCloseOverlay,
        });
      }
    });
  });
}
