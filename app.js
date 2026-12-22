(function () {
  const MODULES = window.XTOOL_MODULES || [];
  const ALL_COURSES = [
    ...(window.XTOOL_COURSES_STUDENTS || []),
    ...(window.XTOOL_COURSES_TEACHER || [])
  ];
  const SAFETY = window.XTOOL_SAFETY || { bannedMaterials: [], roleMatrix: [], preflightChecklist: [], quiz: [] };

  const MODULE_LABELS = {
    '20w': '20W 藍光',
    '3w': '3W 紅外線',
    'inkjet': 'CMYK 噴墨',
    'rotary': 'RA3 旋轉'
  };

  const STAGE_LABELS = {
    low: '國小低年級',
    mid: '國小中年級',
    high: '國小高年級',
    teacher: '學校老師'
  };

  const STORAGE_KEYS = {
    basket: 'xtool_m2_basket_v1',
    progress: 'xtool_m2_progress_v1',
    preflight: 'xtool_m2_preflight_v1'
  };

  const loadJson = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const saveJson = (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* ignore storage errors in restricted environments */
    }
  };

  const state = {
    activeModuleId: '20w',
    activeStage: 'low',
    showAllStages: false,
    modFilter: 'all',
    searchQuery: '',
    sortBy: 'rank',
    activeCourseId: null,
    basketIds: loadJson(STORAGE_KEYS.basket, []),
    stepProgress: loadJson(STORAGE_KEYS.progress, {}),
    preflightDone: loadJson(STORAGE_KEYS.preflight, {}),
    drawerStepMode: 'list',
    guidedStepIdx: 0,
    quizIndex: 0,
    quizScore: 0,
    quizAnswered: false
  };

  const TEMPLATE_META = window.XTOOL_TEMPLATE_META || {};

  function downloadCourseSvg(course) {
    const meta = TEMPLATE_META[course.id];
    if (!meta || typeof window.buildStarterTemplateSvg !== 'function') {
      showToast('目前尚無可下載的起手模板');
      return;
    }
    const svgContent = window.buildStarterTemplateSvg(course);
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = meta.file;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已下載模板：${meta.file}`);
  }

  // DOM helpers
  const $ = (sel) => document.querySelector(sel);
  const escapeHtml = (str) => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  let toastTimer = null;
  const showToast = (msg) => {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  };

  const modTagsHtml = (modIds) =>
    modIds.map((m) => `<span class="mod-tag mod-tag-${m}">${escapeHtml(MODULE_LABELS[m] || m)}</span>`).join('');

  // Scroll progress bar
  window.addEventListener('scroll', () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
    $('#scrollProgress').style.width = `${pct}%`;
  }, { passive: true });

  // Render Module Tabs & Active Panel
  function renderModules() {
    const tabsEl = $('#moduleTabs');
    tabsEl.innerHTML = MODULES.map((m) => `
      <button type="button" class="module-tab ${m.id === state.activeModuleId ? 'is-active' : ''}" role="tab" aria-selected="${m.id === state.activeModuleId}" data-mod-tab="${m.id}">
        <span class="module-tab-title">${escapeHtml(m.shortName)}</span>
        <span class="module-tab-sub">${escapeHtml(m.badge)}</span>
      </button>
    `).join('');

    tabsEl.querySelectorAll('[data-mod-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeModuleId = btn.dataset.modTab;
        renderModules();
      });
    });

    const mod = MODULES.find((m) => m.id === state.activeModuleId) || MODULES[0];
    if (!mod) return;

    $('#modulePanel').innerHTML = `
      <div class="module-layout">
        <div class="module-media-col">
          <img src="${escapeHtml(mod.image)}" alt="${escapeHtml(mod.name)}" class="module-photo" />
          <dl class="module-specs">
            ${mod.specs.map((s) => `
              <div class="spec-row">
                <dt>${escapeHtml(s.label)}</dt>
                <dd>${escapeHtml(s.value)}</dd>
              </div>
            `).join('')}
          </dl>
        </div>

        <div class="module-content-col">
          <div>
            <div class="module-title-row">
              <h3>${escapeHtml(mod.name)}</h3>
              <span class="mod-tag mod-tag-${mod.id}">${escapeHtml(mod.badge)}</span>
            </div>
            <p class="module-summary">${escapeHtml(mod.summary)}</p>
          </div>

          <hr class="module-divider" />

          <div>
            <h4 class="detail-heading">現場操作訣竅（5 項關鍵）</h4>
            <ol class="tips-list">
              ${mod.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
            </ol>
          </div>

          <div>
            <h4 class="detail-heading">常見材質參考參數</h4>
            <table class="param-table">
              <thead>
                <tr><th>材料 / 工藝</th><th>建議參考值（請先試切）</th></tr>
              </thead>
              <tbody>
                ${mod.paramRef.map((p) => `
                  <tr>
                    <td>${escapeHtml(p.material)}</td>
                    <td>${escapeHtml(p.setting)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div>
            <h4 class="detail-heading">常見失誤與排除對策</h4>
            <div class="pitfall-list">
              ${mod.pitfalls.map((p) => `
                <div class="pitfall-item">
                  <strong>${escapeHtml(p.issue)}</strong>
                  <span>${escapeHtml(p.fix)}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="module-safety-note">
            <strong>本模組專屬安全提醒</strong>
            <ul>
              ${mod.safety.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  // Hero hotspots jump to module tab
  document.querySelectorAll('[data-module-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeModuleId = btn.dataset.moduleJump;
      renderModules();
      $('#modules').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Filtering & Rendering Courses
  function getFilteredCourses() {
    let list = ALL_COURSES.filter((c) => {
      if (!state.showAllStages && c.stage !== state.activeStage) return false;
      if (state.modFilter !== 'all' && !c.modules.includes(state.modFilter)) return false;
      if (state.searchQuery.trim()) {
        const q = state.searchQuery.trim().toLowerCase();
        const hay = [
          c.title, c.subtitle, c.goal, c.trendTag,
          ...c.materials, ...c.steps, ...c.modules.map((m) => MODULE_LABELS[m] || '')
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sortBy === 'rating') {
      list = [...list].sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
    } else if (state.sortBy === 'duration') {
      list = [...list].sort((a, b) => a.durationMinutes - b.durationMinutes || a.rank - b.rank);
    } else {
      const stageOrder = { low: 0, mid: 1, high: 2, teacher: 3 };
      list = [...list].sort((a, b) => stageOrder[a.stage] - stageOrder[b.stage] || a.rank - b.rank);
    }

    return list;
  }

  function renderCourses() {
    const list = getFilteredCourses();
    const grid = $('#courseGrid');
    $('#catalogCountText').textContent = state.showAllStages
      ? `跨階段共顯示 ${list.length} 門課程`
      : `${STAGE_LABELS[state.activeStage]} · 顯示 ${list.length} 門課程`;
    $('#showAllToggle').textContent = state.showAllStages ? '僅看目前階段（10 門）' : '檢視全部 40 門課程';

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p>找不到符合目前篩選條件的課程，試試放寬關鍵字或切換回全部模組。</p>
          <button type="button" class="btn-secondary" id="resetFiltersBtn">清除所有篩選條件</button>
        </div>
      `;
      $('#resetFiltersBtn').addEventListener('click', () => {
        state.searchQuery = '';
        state.modFilter = 'all';
        $('#courseSearch').value = '';
        document.querySelectorAll('[data-mod-filter]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.modFilter === 'all');
        });
        renderCourses();
      });
      return;
    }

    grid.innerHTML = list.map((c) => {
      const doneSteps = (state.stepProgress[c.id] || []).length;
      const inBasket = state.basketIds.includes(c.id);
      const numLabel = state.showAllStages
        ? `${STAGE_LABELS[c.stage].replace('國小', '')} ${String(c.rank).padStart(2, '0')}`
        : `NO.${String(c.rank).padStart(2, '0')}`;
      const tplMeta = TEMPLATE_META[c.id];
      const iconSvg = typeof window.getCourseIconSvg === 'function'
        ? window.getCourseIconSvg(tplMeta ? tplMeta.kind : 'tag')
        : '';

      return `
        <button type="button" class="course-card" data-open-course="${c.id}">
          <div>
            <div class="card-top">
              <div class="card-rank-group">
                <span class="card-num">${escapeHtml(numLabel)}</span>
                <span class="trend-text">${escapeHtml(c.trendTag)}</span>
              </div>
              <span class="card-rating">★ ${c.rating.toFixed(1)} <span>(${c.reviewsCount})</span></span>
            </div>
            <div class="card-head-with-icon">
              <div class="course-icon-box">${iconSvg}</div>
              <div class="card-head-text">
                <h3 class="card-title">${escapeHtml(c.title)}</h3>
                <p class="card-sub">${escapeHtml(c.subtitle)}</p>
              </div>
            </div>
          </div>
          <div class="card-bottom">
            <div class="tag-row">${modTagsHtml(c.modules)}</div>
            <div class="card-meta-right">
              <span>${escapeHtml(c.duration.split(' ')[0])} 節課</span>
              ${doneSteps > 0 ? `<span class="done-indicator mono">${doneSteps}/${c.steps.length}</span>` : ''}
              ${inBasket ? '<span class="done-indicator">已加清單</span>' : ''}
            </div>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-open-course]').forEach((card) => {
      card.addEventListener('click', () => openCourseDrawer(card.dataset.openCourse));
    });
  }

  // Stage Tabs
  document.querySelectorAll('[data-stage]').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeStage = tab.dataset.stage;
      state.showAllStages = false;
      document.querySelectorAll('[data-stage]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active);
      });
      renderCourses();
    });
  });

  // Search, Module Filter, Sort
  $('#courseSearch').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderCourses();
  });

  document.querySelectorAll('[data-mod-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.modFilter = chip.dataset.modFilter;
      document.querySelectorAll('[data-mod-filter]').forEach((b) => {
        b.classList.toggle('is-active', b === chip);
      });
      renderCourses();
    });
  });

  $('#courseSort').addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderCourses();
  });

  $('#showAllToggle').addEventListener('click', () => {
    state.showAllStages = !state.showAllStages;
    renderCourses();
  });

  // Render Safety Section
  function renderSafety() {
    const pfList = $('#preflightList');
    const doneCount = SAFETY.preflightChecklist.filter((i) => state.preflightDone[i.id]).length;
    $('#preflightProgress').textContent = `${doneCount} / ${SAFETY.preflightChecklist.length}`;

    pfList.innerHTML = SAFETY.preflightChecklist.map((item) => {
      const checked = Boolean(state.preflightDone[item.id]);
      return `
        <li>
          <label class="${checked ? 'is-checked' : ''}">
            <input type="checkbox" data-pf="${item.id}" ${checked ? 'checked' : ''} />
            <span>${escapeHtml(item.text)}</span>
          </label>
        </li>
      `;
    }).join('');

    pfList.querySelectorAll('[data-pf]').forEach((cb) => {
      cb.addEventListener('change', () => {
        state.preflightDone[cb.dataset.pf] = cb.checked;
        saveJson(STORAGE_KEYS.preflight, state.preflightDone);
        renderSafety();
      });
    });

    $('#bannedList').innerHTML = SAFETY.bannedMaterials.map((b) => `
      <div class="banned-item">
        <div class="banned-item-head">
          <strong>${escapeHtml(b.name)}</strong>
          <span class="banned-risk">${escapeHtml(b.risk)}</span>
        </div>
        <p>${escapeHtml(b.reason)}</p>
      </div>
    `).join('');

    $('#roleMatrixBody').innerHTML = SAFETY.roleMatrix.map((r) => `
      <tr>
        <td>${escapeHtml(r.stage)}</td>
        <td>${escapeHtml(r.canDo)}</td>
        <td>${escapeHtml(r.cannotDo)}</td>
        <td>${escapeHtml(r.supervision)}</td>
      </tr>
    `).join('');
  }

  $('#resetPreflightBtn').addEventListener('click', () => {
    state.preflightDone = {};
    saveJson(STORAGE_KEYS.preflight, state.preflightDone);
    renderSafety();
    showToast('已重設開機前檢核表');
  });

  // Overlay helpers
  function closeAllOverlays() {
    $('#overlayBackdrop')?.remove();
    $('#drawerOverlay').hidden = true;
    $('#courseDrawer').hidden = true;
    $('#basketDrawer').hidden = true;
    $('#quizModal').hidden = true;
    document.body.style.overflow = '';
  }

  $('#drawerOverlay').addEventListener('click', closeAllOverlays);
  $('#closeDrawerBtn').addEventListener('click', closeAllOverlays);
  $('#closeBasketBtn').addEventListener('click', closeAllOverlays);
  $('#closeQuizBtn').addEventListener('click', closeAllOverlays);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllOverlays();
  });

  // Course Detail Drawer
  function openCourseDrawer(courseId) {
    const course = ALL_COURSES.find((c) => c.id === courseId);
    if (!course) return;
    state.activeCourseId = course.id;
    state.guidedStepIdx = 0;

    $('#drawerMetaTop').innerHTML = `
      <span>${escapeHtml(STAGE_LABELS[course.stage])} · NO.${String(course.rank).padStart(2, '0')}</span>
      <span>★ ${course.rating.toFixed(1)} (${course.reviewsCount})</span>
      <span>${escapeHtml(course.duration)}</span>
      <span>${escapeHtml(course.difficulty)}</span>
    `;
    $('#drawerTitle').textContent = course.title;

    renderCourseDrawerBody(course);
    updateDrawerBasketButton();

    $('#drawerOverlay').hidden = false;
    $('#basketDrawer').hidden = true;
    $('#quizModal').hidden = true;
    $('#courseDrawer').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function renderCourseDrawerBody(course) {
    const doneArr = state.stepProgress[course.id] || [];
    const pct = Math.round((doneArr.length / course.steps.length) * 100);
    const tpl = TEMPLATE_META[course.id];
    const iconSvg = typeof window.getCourseIconSvg === 'function'
      ? window.getCourseIconSvg(tpl ? tpl.kind : 'tag')
      : '';
    const gIdx = Math.min(state.guidedStepIdx, course.steps.length - 1);
    const gDone = doneArr.includes(gIdx);

    const stepsHtml = state.drawerStepMode === 'guided'
      ? `
        <div class="guided-step-card">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="guided-step-index">傻瓜一步步帶做 · 第 ${gIdx + 1} 步 / 共 ${course.steps.length} 步</span>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem; font-weight:600; cursor:pointer;">
              <input type="checkbox" data-step-idx="${gIdx}" ${gDone ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--status-success);" />
              完成這一步
            </label>
          </div>
          <p class="guided-step-text">${escapeHtml(course.steps[gIdx])}</p>
          <div class="guided-nav-row">
            <button type="button" class="btn-secondary btn-sm" id="guidedPrevBtn" ${gIdx === 0 ? 'disabled' : ''}>上一步</button>
            <span class="mono" style="font-size:0.78rem; color:var(--text-muted);">目前總進度 ${pct}%</span>
            <button type="button" class="btn-primary btn-sm" id="guidedNextBtn">${gIdx + 1 < course.steps.length ? '下一步' : '回到第一步'}</button>
          </div>
        </div>
      `
      : `
        <ul class="step-check-list">
          ${course.steps.map((step, idx) => {
            const done = doneArr.includes(idx);
            return `
              <li class="step-check-item ${done ? 'is-done' : ''}">
                <input type="checkbox" id="step-${course.id}-${idx}" data-step-idx="${idx}" ${done ? 'checked' : ''} />
                <label for="step-${course.id}-${idx}" class="step-text">
                  <span class="step-num">0${idx + 1}</span>${escapeHtml(step)}
                </label>
              </li>
            `;
          }).join('')}
        </ul>
      `;

    $('#drawerBody').innerHTML = `
      <div class="drawer-section">
        <div class="drawer-hero-preview">
          <div class="course-icon-box" style="width:58px;height:58px;">${iconSvg}</div>
          <div>
            <div class="tag-row" style="margin-bottom: 8px;">${modTagsHtml(course.modules)}</div>
            <p>${escapeHtml(course.goal)}</p>
          </div>
        </div>
      </div>

      ${tpl ? `
      <div class="drawer-section">
        <h3>相關模板檔案（可直接匯入 XCS）</h3>
        <div class="template-card">
          <div class="template-file-row">
            <span class="template-filename">${escapeHtml(tpl.file)}</span>
            <span class="template-size-pill">${escapeHtml(tpl.size)}</span>
          </div>
          <p style="font-size:0.84rem; color:var(--text-primary); margin:0;">${escapeHtml(tpl.desc)}</p>
          <div class="template-layers">${escapeHtml(tpl.layers)}</div>
          <div>
            <button type="button" class="btn-primary btn-sm" id="downloadSvgTplBtn">下載起手 SVG 模板</button>
          </div>
        </div>
      </div>
      ` : ''}

      <div class="drawer-section">
        <h3>建議模組與參考參數</h3>
        <div class="param-callout">${escapeHtml(course.params)}</div>
      </div>

      <div class="drawer-section">
        <h3>所需材料</h3>
        <ul class="simple-bullet-list">
          ${course.materials.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
        </ul>
      </div>

      <div class="drawer-section">
        <h3>工具與軟體準備</h3>
        <ul class="simple-bullet-list">
          ${course.tools.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
        </ul>
      </div>

      <div class="drawer-section">
        <h3>
          <span>操作順序（${doneArr.length} / ${course.steps.length}）</span>
          <span class="mode-toggle-group" role="group" aria-label="切換教學檢視模式">
            <button type="button" class="mode-toggle-btn ${state.drawerStepMode === 'list' ? 'is-active' : ''}" data-step-mode="list">完整清單</button>
            <button type="button" class="mode-toggle-btn ${state.drawerStepMode === 'guided' ? 'is-active' : ''}" data-step-mode="guided">一步步帶做</button>
          </span>
        </h3>
        <div class="progress-bar-track">
          <div class="progress-bar-fill" style="width: ${pct}%"></div>
        </div>
        ${stepsHtml}
      </div>

      <div class="module-safety-note">
        <strong>本課安全須知</strong>
        <ul>
          ${course.safety.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
        </ul>
      </div>

      <div class="drawer-section">
        <h3>延伸活動</h3>
        <p>${escapeHtml(course.extension)}</p>
      </div>
    `;

    $('#downloadSvgTplBtn')?.addEventListener('click', () => downloadCourseSvg(course));

    $('#drawerBody').querySelectorAll('[data-step-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.drawerStepMode = btn.dataset.stepMode;
        renderCourseDrawerBody(course);
      });
    });

    $('#guidedPrevBtn')?.addEventListener('click', () => {
      if (state.guidedStepIdx > 0) {
        state.guidedStepIdx -= 1;
        renderCourseDrawerBody(course);
      }
    });

    $('#guidedNextBtn')?.addEventListener('click', () => {
      state.guidedStepIdx = (state.guidedStepIdx + 1) % course.steps.length;
      renderCourseDrawerBody(course);
    });

    $('#drawerBody').querySelectorAll('[data-step-idx]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const idx = Number(cb.dataset.stepIdx);
        const cur = new Set(state.stepProgress[course.id] || []);
        if (cb.checked) cur.add(idx);
        else cur.delete(idx);
        state.stepProgress[course.id] = Array.from(cur);
        saveJson(STORAGE_KEYS.progress, state.stepProgress);
        renderCourseDrawerBody(course);
        renderCourses();
      });
    });
  }

  function updateDrawerBasketButton() {
    const btn = $('#drawerBasketBtn');
    const inBasket = state.basketIds.includes(state.activeCourseId);
    btn.textContent = inBasket ? '移出備課清單' : '加入備課清單';
    $('#basketCount').textContent = String(state.basketIds.length);
  }

  $('#drawerBasketBtn').addEventListener('click', () => {
    if (!state.activeCourseId) return;
    const idx = state.basketIds.indexOf(state.activeCourseId);
    if (idx >= 0) {
      state.basketIds.splice(idx, 1);
      showToast('已從備課清單移出');
    } else {
      state.basketIds.push(state.activeCourseId);
      showToast('已加入備課清單，材料已自動彙整');
    }
    saveJson(STORAGE_KEYS.basket, state.basketIds);
    updateDrawerBasketButton();
    renderCourses();
  });

  $('#drawerPrintBtn').addEventListener('click', () => {
    window.print();
  });

  $('#drawerNextBtn').addEventListener('click', () => {
    const list = getFilteredCourses();
    const curIdx = list.findIndex((c) => c.id === state.activeCourseId);
    const nextCourse = curIdx >= 0 ? list[(curIdx + 1) % list.length] : ALL_COURSES[0];
    openCourseDrawer(nextCourse.id);
    $('#drawerBody').scrollTop = 0;
  });

  // Basket Drawer
  function openBasketDrawer() {
    renderBasketBody();
    $('#drawerOverlay').hidden = false;
    $('#courseDrawer').hidden = true;
    $('#quizModal').hidden = true;
    $('#basketDrawer').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function renderBasketBody() {
    const selected = ALL_COURSES.filter((c) => state.basketIds.includes(c.id));
    if (selected.length === 0) {
      $('#basketBody').innerHTML = `
        <div class="empty-state">
          <p>尚未加入任何課程。點開感興趣的課程後按下「加入備課清單」，這裡會自動彙整所有材料方便採購。</p>
        </div>
      `;
      return;
    }

    const materialSet = [];
    const seen = new Set();
    selected.forEach((c) => {
      c.materials.forEach((m) => {
        if (!seen.has(m)) {
          seen.add(m);
          materialSet.push(m);
        }
      });
    });

    $('#basketBody').innerHTML = `
      <div class="drawer-section">
        <h3>已選課程（${selected.length} 門）</h3>
        <div class="basket-course-chips">
          ${selected.map((c) => `
            <span class="basket-chip">
              ${escapeHtml(c.title)}
              <button type="button" data-remove-basket="${c.id}" aria-label="移除 ${escapeHtml(c.title)}">×</button>
            </span>
          `).join('')}
        </div>
      </div>

      <div class="drawer-section">
        <h3>自動彙整材料（共 ${materialSet.length} 項，已去重）</h3>
        <ul class="simple-bullet-list">
          ${materialSet.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
        </ul>
      </div>
    `;

    $('#basketBody').querySelectorAll('[data-remove-basket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.basketIds = state.basketIds.filter((id) => id !== btn.dataset.removeBasket);
        saveJson(STORAGE_KEYS.basket, state.basketIds);
        $('#basketCount').textContent = String(state.basketIds.length);
        renderBasketBody();
        renderCourses();
      });
    });
  }

  $('#openBasketBtn').addEventListener('click', openBasketDrawer);

  $('#clearBasketBtn').addEventListener('click', () => {
    state.basketIds = [];
    saveJson(STORAGE_KEYS.basket, []);
    $('#basketCount').textContent = '0';
    renderBasketBody();
    renderCourses();
    showToast('已清空備課清單');
  });

  $('#copyBasketBtn').addEventListener('click', async () => {
    const selected = ALL_COURSES.filter((c) => state.basketIds.includes(c.id));
    if (selected.length === 0) {
      showToast('清單目前是空的');
      return;
    }
    const materials = Array.from(new Set(selected.flatMap((c) => c.materials)));
    const text = [
      '【xTool M2 備課材料彙整】',
      `已選課程（${selected.length}）：`,
      ...selected.map((c) => `- ${STAGE_LABELS[c.stage]}｜${c.title}`),
      '',
      '採購材料清單：',
      ...materials.map((m) => `□ ${m}`)
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      showToast('已複製備課材料清單到剪貼簿');
    } catch {
      showToast('無法自動複製，請手動選取清單文字');
    }
  });

  // Safety Quiz Modal
  function openQuiz() {
    state.quizIndex = 0;
    state.quizScore = 0;
    state.quizAnswered = false;
    renderQuiz();
    $('#drawerOverlay').hidden = false;
    $('#courseDrawer').hidden = true;
    $('#basketDrawer').hidden = true;
    $('#quizModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function renderQuiz() {
    const total = SAFETY.quiz.length;
    if (state.quizIndex >= total) {
      const passed = state.quizScore >= 4;
      $('#quizBody').innerHTML = `
        <div style="text-align: center; padding: 12px 0;">
          <div class="quiz-result-score">${state.quizScore} / ${total}</div>
          <p style="font-weight: 700; margin: 8px 0 6px;">${passed ? '恭喜通過！可以安心開機實作' : '建議再複習一次禁用材質與護目鏡規範'}</p>
          <p style="color: var(--text-secondary); font-size: 0.9rem; margin: 0 0 20px;">適合於每學期第一堂課或更換模組前，帶著全班一起快速搶答。</p>
          <div style="display: flex; justify-content: center; gap: 10px;">
            <button type="button" class="btn-secondary" id="restartQuizBtn">再測一次</button>
            <button type="button" class="btn-primary" id="doneQuizBtn">回到網頁</button>
          </div>
        </div>
      `;
      $('#restartQuizBtn').addEventListener('click', openQuiz);
      $('#doneQuizBtn').addEventListener('click', closeAllOverlays);
      return;
    }

    const q = SAFETY.quiz[state.quizIndex];
    $('#quizBody').innerHTML = `
      <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:var(--text-muted);" class="mono">
        <span>第 ${state.quizIndex + 1} 題 / 共 ${total} 題</span>
        <span>目前得分：${state.quizScore}</span>
      </div>
      <p class="quiz-question">${escapeHtml(q.question)}</p>
      <div class="quiz-options">
        ${q.options.map((opt, idx) => `
          <button type="button" class="quiz-opt" data-quiz-opt="${idx}">${escapeHtml(opt)}</button>
        `).join('')}
      </div>
      <div id="quizFeedback"></div>
    `;

    $('#quizBody').querySelectorAll('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const chosen = Number(btn.dataset.quizOpt);
        const isCorrect = chosen === q.answer;
        if (isCorrect) state.quizScore += 1;

        $('#quizBody').querySelectorAll('[data-quiz-opt]').forEach((b, i) => {
          b.disabled = true;
          if (i === q.answer) b.classList.add('is-correct');
          else if (i === chosen && !isCorrect) b.classList.add('is-wrong');
        });

        $('#quizFeedback').innerHTML = `
          <div class="quiz-explain">
            <strong>${isCorrect ? '答對了！' : '觀念提醒：'}</strong> ${escapeHtml(q.explain)}
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:14px;">
            <button type="button" class="btn-primary" id="nextQuizBtn">${state.quizIndex + 1 < total ? '下一題' : '查看結果'}</button>
          </div>
        `;
        $('#nextQuizBtn').addEventListener('click', () => {
          state.quizIndex += 1;
          state.quizAnswered = false;
          renderQuiz();
        });
      });
    });
  }

  $('#openQuizBtn').addEventListener('click', openQuiz);
  $('#openQuizBtnInline').addEventListener('click', openQuiz);

  // Initial render
  $('#basketCount').textContent = String(state.basketIds.length);
  renderModules();
  renderCourses();
  renderSafety();
})();
