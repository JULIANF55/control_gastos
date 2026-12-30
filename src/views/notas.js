import { icon } from '../utils/icons.js';
import { IS_PUBLIC_WEB } from '../config/edition.js';
import { formatFullDateISO, getTodayISO } from '../utils/format.js';
import {
  getNoteGroups,
  saveNoteGroup,
  deleteNoteGroup,
  getNotes,
  saveNote,
  deleteNote,
} from '../db/database.js';
import { showToast } from '../components/toast.js';

const GROUP_COLORS = [
  '#1864EB',
  '#2E8B57',
  '#7B4FD4',
  '#DC6A26',
  '#0D8088',
  '#D9383A',
  '#B87400',
  '#475569',
];

const notesState = {
  filter: 'all', // 'all' | 'reminders' | groupId
};

function formatReminderLabel(reminderAt) {
  if (!reminderAt) return '';
  const [datePart, timePart = '09:00'] = String(reminderAt).split('T');
  return `${formatFullDateISO(datePart)} · ${timePart.slice(0, 5)}`;
}

function isReminderPast(reminderAt) {
  if (!reminderAt) return false;
  const [datePart, timePart = '09:00'] = String(reminderAt).split('T');
  const [y, m, d] = String(datePart).split('-').map(Number);
  const [hh, mm] = String(timePart).split(':').map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0, 0, 0);
  return dt.getTime() < Date.now();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openGroupModal(overlayRoot, { group = null, onSaved, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  const isEdit = Boolean(group?.id);
  let selectedColor = group?.color || GROUP_COLORS[0];
  let draftName = group?.name || '';

  const renderModal = () => {
    const swatches = GROUP_COLORS.map(
      (hex) => `
      <button
        type="button"
        class="color-swatch-btn ${hex.toLowerCase() === selectedColor.toLowerCase() ? 'is-selected' : ''}"
        style="background:${hex};color:#fff;"
        data-grp-color="${hex}"
      >
        ${hex.toLowerCase() === selectedColor.toLowerCase() ? icon('check', { size: 15, strokeWidth: 3 }) : ''}
      </button>
    `
    ).join('');

    overlayRoot.innerHTML = `
      <div class="sheet-backdrop" data-ng-close>
        <div class="sheet" data-ng-stop>
          <div class="sheet-header">
            <h2 class="sheet-title">${isEdit ? 'Editar grupo' : 'Nuevo grupo de notas'}</h2>
            <button class="icon-btn" data-ng-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
          </div>

          <div class="field">
            <label>Nombre del grupo</label>
            <input id="ng-name" class="input" type="text" placeholder="${IS_PUBLIC_WEB ? 'Ej: Personal, Compras, Estudio, Pendientes...' : 'Ej: Personal, JuliFor3D, Compras, Pendientes...'}" value="${escapeHtml(draftName)}" />
          </div>

          <div style="font-size:0.78rem;font-weight:800;color:var(--text-secondary);margin-bottom:6px;">Color del grupo</div>
          <div class="color-palette" style="grid-template-columns:repeat(8,1fr);margin-bottom:14px;">${swatches}</div>

          <div class="quick-actions" style="margin-bottom:0;margin-top:8px;">
            ${
              isEdit
                ? `<button type="button" class="btn btn--danger-outline" id="ng-del">${icon('trash', { size: 16 })} Borrar</button>`
                : `<button type="button" class="btn btn--soft" data-ng-close>Cancelar</button>`
            }
            <button type="button" class="btn btn--primary" id="ng-save">${icon('check', { size: 17 })} Guardar</button>
          </div>
        </div>
      </div>
    `;

    overlayRoot.querySelectorAll('[data-ng-close]').forEach((el) => el.addEventListener('click', close));
    overlayRoot.querySelector('[data-ng-stop]')?.addEventListener('click', (e) => e.stopPropagation());

    overlayRoot.querySelectorAll('[data-grp-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftName = overlayRoot.querySelector('#ng-name')?.value || '';
        selectedColor = btn.dataset.grpColor;
        renderModal();
      });
    });

    overlayRoot.querySelector('#ng-del')?.addEventListener('click', async () => {
      if (!group?.id) return;
      await deleteNoteGroup(group.id);
      if (notesState.filter === group.id) notesState.filter = 'all';
      close();
      showToast('Grupo eliminado (sus notas quedaron sin grupo)');
      await onSaved?.();
    });

    overlayRoot.querySelector('#ng-save')?.addEventListener('click', async () => {
      const name = (overlayRoot.querySelector('#ng-name')?.value || '').trim();
      if (!name) {
        showToast('Escribe un nombre para el grupo');
        return;
      }
      await saveNoteGroup({
        id: group?.id,
        name,
        color: selectedColor,
      });
      close();
      showToast('Grupo guardado');
      await onSaved?.();
    });
  };

  renderModal();
}

function openNoteModal(overlayRoot, { note = null, groups = [], defaultGroupId = null, onSaved, setCloseOverlay }) {
  overlayRoot.classList.add('is-open');
  overlayRoot.setAttribute('aria-hidden', 'false');
  const close = () => {
    overlayRoot.classList.remove('is-open');
    overlayRoot.setAttribute('aria-hidden', 'true');
    overlayRoot.innerHTML = '';
    setCloseOverlay?.(null);
  };
  setCloseOverlay?.(close);

  const isEdit = Boolean(note?.id);
  const existingRem = note?.reminder_enabled && note?.reminder_at ? String(note.reminder_at) : '';
  const [remDateInit, remTimeInit] = existingRem ? existingRem.split('T') : [getTodayISO(), '09:00'];

  let remEnabled = Boolean(note?.reminder_enabled && note?.reminder_at);
  let draftTitle = note?.title || '';
  let draftContent = note?.content || '';
  let draftGroupId = note?.group_id ?? defaultGroupId ?? '';
  let draftPinned = Boolean(note?.pinned);
  let draftRemDate = remDateInit || getTodayISO();
  let draftRemTime = (remTimeInit || '09:00').slice(0, 5);

  const renderModal = () => {
    overlayRoot.innerHTML = `
      <div class="sheet-backdrop" data-nt-close>
        <div class="sheet" data-nt-stop>
          <div class="sheet-header">
            <h2 class="sheet-title">${isEdit ? 'Editar nota' : 'Nueva nota'}</h2>
            <button class="icon-btn" data-nt-close aria-label="Cerrar">${icon('x', { size: 18 })}</button>
          </div>

          <div class="field">
            <label>Título</label>
            <input id="nt-title" class="input" type="text" placeholder="Ej: Comprar filamento, Pagar internet..." value="${escapeHtml(draftTitle)}" />
          </div>

          <div class="field">
            <label>Contenido</label>
            <textarea id="nt-content" class="input" rows="4" placeholder="Escribe los detalles de tu nota..." style="resize:vertical;min-height:92px;">${escapeHtml(draftContent)}</textarea>
          </div>

          <div class="field">
            <label>Grupo</label>
            <select id="nt-group" class="input">
              <option value="" ${!draftGroupId ? 'selected' : ''}>Sin grupo</option>
              ${groups.map((g) => `<option value="${g.id}" ${draftGroupId === g.id ? 'selected' : ''}>${escapeHtml(g.name)}</option>`).join('')}
            </select>
          </div>

          <label class="tx-j3d-toggle" style="margin-bottom:10px;">
            <input id="nt-pinned" type="checkbox" ${draftPinned ? 'checked' : ''} />
            <span>
              <strong>Fijar nota arriba</strong>
              <span class="tx-j3d-toggle__sub">Mantener esta nota al inicio de la lista</span>
            </span>
          </label>

          <label class="tx-j3d-toggle" style="margin-bottom:${remEnabled ? '10px' : '12px'};">
            <input id="nt-rem-enabled" type="checkbox" ${remEnabled ? 'checked' : ''} />
            <span>
              <strong>Activar recordatorio</strong>
              <span class="tx-j3d-toggle__sub">Recibe una notificación local en la fecha y hora elegida</span>
            </span>
          </label>

          ${
            remEnabled
              ? `
            <div class="field-grid">
              <div class="field">
                <label>Fecha del recordatorio</label>
                <input id="nt-rem-date" class="input" type="date" value="${draftRemDate}" />
              </div>
              <div class="field">
                <label>Hora</label>
                <input id="nt-rem-time" class="input" type="time" value="${draftRemTime}" />
              </div>
            </div>
          `
              : ''
          }

          <div class="quick-actions" style="margin-bottom:0;margin-top:10px;">
            ${
              isEdit
                ? `<button type="button" class="btn btn--danger-outline" id="nt-del">${icon('trash', { size: 16 })} Borrar</button>`
                : `<button type="button" class="btn btn--soft" data-nt-close>Cancelar</button>`
            }
            <button type="button" class="btn btn--primary" id="nt-save">${icon('check', { size: 17 })} Guardar</button>
          </div>
        </div>
      </div>
    `;

    overlayRoot.querySelectorAll('[data-nt-close]').forEach((el) => el.addEventListener('click', close));
    overlayRoot.querySelector('[data-nt-stop]')?.addEventListener('click', (e) => e.stopPropagation());

    const captureDraft = () => {
      draftTitle = overlayRoot.querySelector('#nt-title')?.value || '';
      draftContent = overlayRoot.querySelector('#nt-content')?.value || '';
      draftGroupId = overlayRoot.querySelector('#nt-group')?.value || '';
      draftPinned = Boolean(overlayRoot.querySelector('#nt-pinned')?.checked);
      if (overlayRoot.querySelector('#nt-rem-date')) {
        draftRemDate = overlayRoot.querySelector('#nt-rem-date').value || getTodayISO();
      }
      if (overlayRoot.querySelector('#nt-rem-time')) {
        draftRemTime = overlayRoot.querySelector('#nt-rem-time').value || '09:00';
      }
    };

    overlayRoot.querySelector('#nt-rem-enabled')?.addEventListener('change', (e) => {
      captureDraft();
      remEnabled = Boolean(e.target.checked);
      renderModal();
    });

    overlayRoot.querySelector('#nt-del')?.addEventListener('click', async () => {
      if (!note?.id) return;
      await deleteNote(note.id);
      close();
      showToast('Nota eliminada');
      await onSaved?.();
    });

    overlayRoot.querySelector('#nt-save')?.addEventListener('click', async () => {
      captureDraft();
      if (!draftTitle.trim() && !draftContent.trim()) {
        showToast('Escribe un título o contenido para la nota');
        return;
      }
      const reminderAt = remEnabled && draftRemDate ? `${draftRemDate}T${draftRemTime || '09:00'}` : null;
      await saveNote({
        id: note?.id,
        title: draftTitle.trim() || draftContent.trim().slice(0, 40),
        content: draftContent.trim(),
        group_id: draftGroupId || null,
        reminder_enabled: remEnabled && Boolean(reminderAt),
        reminder_at: reminderAt,
        pinned: draftPinned,
      });
      close();
      showToast(remEnabled ? 'Nota guardada con recordatorio' : 'Nota guardada');
      await onSaved?.();
    });
  };

  renderModal();
}

export async function renderNotasView(container, { openSettings, overlayRoot, setCloseOverlay, resyncNotifications }) {
  const [groups, notes] = await Promise.all([getNoteGroups(), getNotes()]);
  const groupMap = new Map(groups.map((g) => [g.id, g]));

  const reload = async () => {
    await resyncNotifications?.();
    await renderNotasView(container, { openSettings, overlayRoot, setCloseOverlay, resyncNotifications });
  };

  if (notesState.filter !== 'all' && notesState.filter !== 'reminders' && !groupMap.has(notesState.filter)) {
    notesState.filter = 'all';
  }

  const reminderCount = notes.filter((n) => n.reminder_enabled && n.reminder_at).length;

  const groupChipsHtml = [
    `<button type="button" class="group-pill ${notesState.filter === 'all' ? 'is-active' : ''}" data-note-filter="all">
      Todas <span>${notes.length}</span>
    </button>`,
    `<button type="button" class="group-pill ${notesState.filter === 'reminders' ? 'is-active' : ''}" data-note-filter="reminders">
      ${icon('bell', { size: 13 })} Recordatorios <span>${reminderCount}</span>
    </button>`,
    ...groups.map((g) => {
      const cnt = notes.filter((n) => n.group_id === g.id).length;
      return `
        <button type="button" class="group-pill ${notesState.filter === g.id ? 'is-active' : ''}" data-note-filter="${g.id}">
          <span class="group-pill__dot" style="background:${g.color};"></span>
          ${escapeHtml(g.name)} <span>${cnt}</span>
        </button>
      `;
    }),
  ].join('');

  const renderNoteCard = (n) => {
    const grp = n.group_id ? groupMap.get(n.group_id) : null;
    const hasRem = Boolean(n.reminder_enabled && n.reminder_at);
    const pastRem = hasRem && isReminderPast(n.reminder_at);

    return `
      <article class="note-card" data-note-edit="${n.id}" style="border-left:4px solid ${grp ? grp.color : 'var(--accent)'};">
        <div class="note-card__top">
          <div class="note-card__title">
            ${n.pinned ? `<span style="color:var(--accent-text);display:inline-flex;vertical-align:middle;margin-right:4px;">${icon('pin', { size: 14 })}</span>` : ''}
            ${escapeHtml(n.title)}
          </div>
          ${grp ? `<span class="day-group__badge" style="color:${grp.color};">${escapeHtml(grp.name)}</span>` : ''}
        </div>
        ${n.content ? `<div class="note-card__body">${escapeHtml(n.content)}</div>` : ''}
        ${
          hasRem
            ? `<div class="note-card__reminder ${pastRem ? 'is-overdue' : ''}">
                ${icon('bell', { size: 13 })}
                <span>${pastRem ? 'Vencido · ' : ''}${formatReminderLabel(n.reminder_at)}</span>
              </div>`
            : ''
        }
      </article>
    `;
  };

  let notesBodyHtml = '';
  if (notesState.filter === 'all') {
    if (notes.length === 0) {
      notesBodyHtml = `
        <div class="card card--subtle" style="text-align:center;padding:24px 16px;">
          <div style="font-size:1rem;font-weight:800;margin-bottom:6px;">Sin notas todavía</div>
          <div style="font-size:0.84rem;color:var(--text-secondary);">Crea notas, agrúpalas por tema y agrégales recordatorios con notificación.</div>
        </div>
      `;
    } else {
      // Agrupar visualmente por grupo (fijadas primero dentro de cada bloque)
      const sections = [];
      for (const g of groups) {
        const gNotes = notes.filter((n) => n.group_id === g.id);
        if (gNotes.length === 0) continue;
        sections.push(`
          <div class="section-header">
            <h2 class="section-title" style="display:flex;align-items:center;gap:6px;">
              <span class="group-pill__dot" style="background:${g.color};"></span>
              ${escapeHtml(g.name)}
            </h2>
            <button type="button" class="section-meta" data-group-edit="${g.id}" style="text-decoration:underline;">Editar grupo</button>
          </div>
          <div class="tx-list">${gNotes.map(renderNoteCard).join('')}</div>
        `);
      }
      const ungrouped = notes.filter((n) => !n.group_id || !groupMap.has(n.group_id));
      if (ungrouped.length > 0) {
        sections.push(`
          <div class="section-header">
            <h2 class="section-title">${groups.length > 0 ? 'Sin grupo' : 'Mis notas'}</h2>
            <span class="section-meta">${ungrouped.length}</span>
          </div>
          <div class="tx-list">${ungrouped.map(renderNoteCard).join('')}</div>
        `);
      }
      notesBodyHtml = sections.join('');
    }
  } else {
    const filtered =
      notesState.filter === 'reminders'
        ? notes.filter((n) => n.reminder_enabled && n.reminder_at)
        : notes.filter((n) => n.group_id === notesState.filter);

    const activeGroup = groupMap.get(notesState.filter);
    notesBodyHtml = `
      ${
        activeGroup
          ? `<div class="section-header">
              <h2 class="section-title" style="display:flex;align-items:center;gap:6px;">
                <span class="group-pill__dot" style="background:${activeGroup.color};"></span>
                ${escapeHtml(activeGroup.name)}
              </h2>
              <button type="button" class="section-meta" data-group-edit="${activeGroup.id}" style="text-decoration:underline;">Editar grupo</button>
            </div>`
          : ''
      }
      ${
        filtered.length > 0
          ? `<div class="tx-list">${filtered.map(renderNoteCard).join('')}</div>`
          : `<div class="card card--subtle" style="text-align:center;font-size:0.84rem;color:var(--text-secondary);">No hay notas en esta vista.</div>`
      }
    `;
  }

  container.innerHTML = `
    <section class="screen">
      <div class="top-bar">
        <div class="top-bar__brand">
          <h1 class="top-bar__title">Notas</h1>
          <span class="top-bar__subtitle">Agrupadas y con recordatorios</span>
        </div>
        <button class="avatar-btn" data-action="open-settings" aria-label="Abrir Ajustes">
          <img src="./assets/wolf-avatar.png" alt="Logo JFinanzas" />
          <span class="avatar-btn__gear">${icon('settings', { size: 11, strokeWidth: 2.5 })}</span>
        </button>
      </div>

      <div class="quick-actions">
        <button type="button" class="btn btn--primary" data-note-add>
          ${icon('plus', { size: 17 })} Nueva nota
        </button>
        <button type="button" class="btn btn--soft" data-group-add>
          ${icon('folder', { size: 17 })} Nuevo grupo
        </button>
      </div>

      <div class="notes-groups-bar">${groupChipsHtml}</div>

      ${notesBodyHtml}
    </section>
  `;

  container.querySelector('[data-action="open-settings"]')?.addEventListener('click', openSettings);

  container.querySelector('[data-note-add]')?.addEventListener('click', () => {
    const defaultGrp =
      notesState.filter !== 'all' && notesState.filter !== 'reminders' ? notesState.filter : null;
    openNoteModal(overlayRoot, {
      note: null,
      groups,
      defaultGroupId: defaultGrp,
      onSaved: reload,
      setCloseOverlay,
    });
  });

  container.querySelector('[data-group-add]')?.addEventListener('click', () => {
    openGroupModal(overlayRoot, { group: null, onSaved: reload, setCloseOverlay });
  });

  container.querySelectorAll('[data-note-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      notesState.filter = btn.dataset.noteFilter;
      renderNotasView(container, { openSettings, overlayRoot, setCloseOverlay, resyncNotifications });
    });
  });

  container.querySelectorAll('[data-group-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const grp = groupMap.get(btn.dataset.groupEdit);
      if (grp) openGroupModal(overlayRoot, { group: grp, onSaved: reload, setCloseOverlay });
    });
  });

  container.querySelectorAll('[data-note-edit]').forEach((card) => {
    card.addEventListener('click', () => {
      const note = notes.find((n) => n.id === card.dataset.noteEdit);
      if (note) openNoteModal(overlayRoot, { note, groups, onSaved: reload, setCloseOverlay });
    });
  });
}
