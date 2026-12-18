import { icon } from '../utils/icons.js';
import {
  formatCOP,
  formatNumberDots,
  parseMoneyInput,
  formatFullDateISO,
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
  estudio: './assets/goals/estudio.jpg',
  empresa: './assets/goals/empresa.jpg',
  emergencias: './assets/goals/emergencias.jpg',
  apartamento: './assets/goals/apartamento.jpg',
  ahorro: './assets/goals/ahorro.jpg',
  moto: './assets/goals/moto.jpg',
  tech3d: './assets/goals/tech3d.jpg',
  viaje: './assets/goals/viaje.jpg',
};

const GOAL_TYPE_DEFAULT_IMG = {
  estudio: 'estudio',
  empresa: 'empresa',
  negocio: 'empresa',
  emergencias: 'emergencias',
  apartamento: 'apartamento',
  general: 'ahorro',
};

function computeGoalMetrics(goal, accMap) {
  const linkedAcc = goal.account_id ? accMap.get(goal.account_id) : null;
  const saved = linkedAcc ? Math.max(0, Number(linkedAcc.balance) || 0) : Math.max(0, Number(goal.saved_amount) || 0);
  const target = Math.max(0, Number(goal.target_amount) || 0);
  const remaining = Math.max(0, target - saved);
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

  const isStudy = goal.goal_type === 'estudio' || Number(goal.recurring_months) > 0;
  const cycleMonths = Number(goal.recurring_months) || 6;
  const monthsLeft = monthsRemainingUntilISO(goal.target_date);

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
  const gType = goal?.goal_type === 'negocio' ? 'empresa' : goal?.goal_type || 'empresa';
  const defaultDate = goal?.target_date || addMonthsToDate(gType === 'estudio' ? 6 : 12).iso;
  const defaultImg = goal?.image_key || GOAL_TYPE_DEFAULT_IMG[gType] || 'empresa';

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
            <option value="empresa" ${gType === 'empresa' ? 'selected' : ''}>Empresa / Negocio</option>
            <option value="estudio" ${gType === 'estudio' ? 'selected' : ''}>Estudio (se repite cada 6 meses)</option>
            <option value="apartamento" ${gType === 'apartamento' ? 'selected' : ''}>Apartamento</option>
            <option value="emergencias" ${gType === 'emergencias' ? 'selected' : ''}>Emergencias</option>
            <option value="general" ${gType === 'general' ? 'selected' : ''}>Otra meta</option>
          </select>
        </div>

        <div class="field">
          <label>Nombre</label>
          <input id="ge-name" class="input" type="text" placeholder="Ej: Mi empresa, Semestre, Apartamento, Emergencias..." value="${(goal?.name || '').replace(/"/g, '&quot;')}" />
        </div>

        <div class="field">
          <label>Cuenta CDT vinculada</label>
          <select id="ge-acc" class="input">
            <option value="" ${!goal?.account_id ? 'selected' : ''}>${
              cdtAccounts.length > 0 ? 'Sin vincular a CDT' : 'Sin CDT creado aún (créalo en Cuentas)'
            }</option>
            ${cdtAccounts.map((a) => `<option value="${a.id}" ${goal?.account_id === a.id ? 'selected' : ''}>${a.name} (${formatCOP(a.balance)})</option>`).join('')}
          </select>
        </div>

        <div class="field" id="ge-saved-wrap" style="display:${goal?.account_id ? 'none' : 'block'};">
          <label>Ahorrado actual (COP$)</label>
          <input id="ge-saved" class="input" type="text" inputmode="numeric" placeholder="0" value="${goal?.saved_amount ? formatNumberDots(goal.saved_amount) : ''}" />
        </div>

        <div class="field">
          <label>Valor objetivo (COP$)</label>
          <input id="ge-target" class="input" type="text" inputmode="numeric" placeholder="0" value="${goal?.target_amount ? formatNumberDots(goal.target_amount) : ''}" />
        </div>

        <div class="field">
          <label>Fecha objetivo</label>
          <input id="ge-date" class="input" type="date" value="${defaultDate}" />
        </div>

        <div class="field">
          <label>Imagen de fondo</label>
          <select id="ge-img" class="input">
            <option value="estudio" ${defaultImg === 'estudio' ? 'selected' : ''}>Estudio</option>
            <option value="empresa" ${defaultImg === 'empresa' ? 'selected' : ''}>Empresa</option>
            <option value="emergencias" ${defaultImg === 'emergencias' ? 'selected' : ''}>Emergencias</option>
            <option value="apartamento" ${defaultImg === 'apartamento' ? 'selected' : ''}>Apartamento</option>
            <option value="tech3d" ${defaultImg === 'tech3d' ? 'selected' : ''}>Impresora 3D</option>
            <option value="ahorro" ${defaultImg === 'ahorro' ? 'selected' : ''}>Ahorro / Montañas</option>
            <option value="moto" ${defaultImg === 'moto' ? 'selected' : ''}>Moto</option>
            <option value="viaje" ${defaultImg === 'viaje' ? 'selected' : ''}>Viaje</option>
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
  const savedInp = overlayRoot.querySelector('#ge-saved');
  const savedWrap = overlayRoot.querySelector('#ge-saved-wrap');
  const typeSel = overlayRoot.querySelector('#ge-type');
  const accSel = overlayRoot.querySelector('#ge-acc');
  const imgSel = overlayRoot.querySelector('#ge-img');

  [targetInp, savedInp].forEach((inp) => {
    inp?.addEventListener('input', () => {
      const v = parseMoneyInput(inp.value);
      inp.value = v > 0 ? formatNumberDots(v) : '';
    });
  });

  accSel?.addEventListener('change', () => {
    if (savedWrap) savedWrap.style.display = accSel.value ? 'none' : 'block';
  });

  typeSel?.addEventListener('change', () => {
    if (!isEdit && imgSel && GOAL_TYPE_DEFAULT_IMG[typeSel.value]) {
      imgSel.value = GOAL_TYPE_DEFAULT_IMG[typeSel.value];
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
    const savedAmt = parseMoneyInput(savedInp?.value);
    const nextType = typeSel?.value || 'general';
    const accId = accSel?.value || null;
    const targetDate = overlayRoot.querySelector('#ge-date')?.value || defaultDate;
    const imageKey = imgSel?.value || GOAL_TYPE_DEFAULT_IMG[nextType] || 'ahorro';

    if (!name || targetAmt <= 0) {
      showToast('Ingresa un nombre y un valor objetivo mayor a COP$0');
      return;
    }

    await upsertGoal({
      ...(goal || {}),
      name,
      target_amount: targetAmt,
      saved_amount: accId ? 0 : savedAmt,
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

        <div class="field">
          <label>Valor pagado este semestre (COP$)</label>
          <input id="sc-paid" class="input" type="text" inputmode="numeric" value="${formatNumberDots(goal.target_amount)}" />
        </div>

        <div class="field">
          <label>Valor objetivo del siguiente semestre</label>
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
      paidAmount: goal.account_id ? paid : 0,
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
  const reload = () => renderMetasView(container, { openSettings, overlayRoot, setCloseOverlay });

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

  const cardsHtml =
    enrichedGoals.length > 0
      ? enrichedGoals
          .map(({ goal: g, metrics: m }) => {
            const bgSrc = GOAL_IMAGE_MAP[g.image_key] || GOAL_IMAGE_MAP[GOAL_TYPE_DEFAULT_IMG[g.goal_type]] || GOAL_IMAGE_MAP.ahorro;
            const badgeText = m.linkedAcc
              ? `${m.linkedAcc.name}${m.isStudy ? ` · Ciclo ${g.cycle_number || 1} (6m)` : ''}`
              : m.isStudy
                ? `Cada 6 meses · Ciclo ${g.cycle_number || 1}`
                : g.goal_type === 'apartamento'
                  ? 'Apartamento'
                  : g.goal_type === 'emergencias'
                    ? 'Emergencias'
                    : g.goal_type === 'empresa' || g.goal_type === 'negocio'
                      ? 'Empresa'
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
          <div style="font-size:0.84rem;color:var(--text-secondary);">Pulsa <strong>Añadir una meta</strong> para crear metas de Estudio, Empresa, Apartamento o Emergencias.</div>
        </div>
      `;

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Metas</h1>
          <span class="top-bar__subtitle">Ahorro planeado</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="card">
        <div class="kpi-pair" style="margin-bottom:${exceedsAvailable ? '8px' : '0'};">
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
            ? `<div class="ob-warning-box" style="margin-bottom:0;"><strong>Aviso:</strong> La suma de aportes sugeridos (${formatCOP(totalMonthlyPlannedSavings)}/mes) supera tu disponible para ahorrar (${formatCOP(availableToSave)}/mes).</div>`
            : ''
        }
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
