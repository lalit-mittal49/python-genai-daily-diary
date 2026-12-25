(function () {
  const data = window.DIARY_DATA;
  if (!data) return;

  const syllabusBody = document.getElementById("syllabusBody");
  const syllabusWrapper = document.getElementById("syllabusWrapper");
  const toggleSyllabusBtn = document.getElementById("toggleSyllabusBtn");
  const moduleFilter = document.getElementById("moduleFilter");
  const monthFilter = document.getElementById("monthFilter");
  const searchInput = document.getElementById("searchInput");
  const assessmentOnly = document.getElementById("assessmentOnly");
  const entriesContainer = document.getElementById("entriesContainer");
  const resultCount = document.getElementById("resultCount");
  const cardViewBtn = document.getElementById("cardViewBtn");
  const tableViewBtn = document.getElementById("tableViewBtn");
  const resetBtn = document.getElementById("resetBtn");
  const printBtn = document.getElementById("printBtn");

  let viewMode = "cards";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function populateSyllabusAndFilters() {
    data.syllabus.forEach((mod) => {
      const opt = document.createElement("option");
      opt.value = mod.id;
      opt.textContent = `${mod.week}: ${mod.module} (${mod.dayCount}d)`;
      moduleFilter.appendChild(opt);

      const tr = document.createElement("tr");
      tr.dataset.moduleId = mod.id;
      tr.innerHTML = `
        <td><strong>${escapeHtml(mod.week)}</strong></td>
        <td>${escapeHtml(mod.module)}</td>
        <td>${escapeHtml(mod.startDate)} &rarr; ${escapeHtml(mod.endDate)}</td>
        <td>${mod.dayCount}</td>
        <td>${escapeHtml(mod.outcomes.join(", "))}</td>
        <td><strong>${escapeHtml(mod.assessmentType)}</strong><br/><span style="color:#9ca3af">${escapeHtml(mod.assessmentDetails)}</span></td>
      `;
      tr.addEventListener("click", () => {
        moduleFilter.value = moduleFilter.value === mod.id ? "all" : mod.id;
        highlightSelectedSyllabusRow();
        renderEntries();
        document.getElementById("diary").scrollIntoView({ behavior: "smooth" });
      });
      syllabusBody.appendChild(tr);
    });
  }

  function highlightSelectedSyllabusRow() {
    const val = moduleFilter.value;
    syllabusBody.querySelectorAll("tr").forEach((tr) => {
      tr.classList.toggle("selected-row", tr.dataset.moduleId === val);
    });
  }

  function getFilteredEntries() {
    const q = searchInput.value.trim().toLowerCase();
    const month = monthFilter.value;
    const modId = moduleFilter.value;
    const onlyAssess = assessmentOnly.checked;

    return data.entries.filter((e) => {
      if (month !== "all" && e.monthKey !== month) return false;
      if (modId !== "all" && e.moduleId !== modId) return false;
      if (onlyAssess && !e.assessment) return false;
      if (q) {
        const haystack = [
          `day ${e.day}`,
          e.date,
          e.dateDisplay,
          e.week,
          e.module,
          e.title,
          e.summary,
          e.deliverable,
          e.assessment || "",
          e.topics.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  function renderEntries() {
    const filtered = getFilteredEntries();
    resultCount.textContent = `Showing ${filtered.length} of ${data.entries.length} working days`;

    if (filtered.length === 0) {
      entriesContainer.className = "entries-grid";
      entriesContainer.innerHTML = `<div class="empty-state">No diary entries match your current filter. Try clearing the search or clicking Reset.</div>`;
      return;
    }

    if (viewMode === "table") {
      entriesContainer.className = "entries-grid table-mode";
      const rows = filtered
        .map(
          (e) => `
          <tr>
            <td><strong>Day ${String(e.day).padStart(2, "0")}</strong></td>
            <td style="white-space:nowrap">${escapeHtml(e.dateDisplay)}</td>
            <td><strong>${escapeHtml(e.week)}</strong><br/><span style="color:#9ca3af">${escapeHtml(e.module)}</span></td>
            <td>
              <strong>${escapeHtml(e.title)}</strong>
              <p style="color:#d1d5db;margin-top:0.25rem">${escapeHtml(e.summary)}</p>
            </td>
            <td>
              ${escapeHtml(e.deliverable)}
              ${e.assessment ? `<div class="assessment-pill">${escapeHtml(e.assessment)}</div>` : ""}
            </td>
          </tr>
        `
        )
        .join("");

      entriesContainer.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Date</th>
                <th>Module</th>
                <th>Topic &amp; Summary</th>
                <th>Deliverable / Assessment</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
      return;
    }

    entriesContainer.className = "entries-grid";
    entriesContainer.innerHTML = filtered
      .map((e) => {
        const chips = e.topics.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join("");
        const assessHtml = e.assessment
          ? `<div class="assessment-pill">Assessment: ${escapeHtml(e.assessment)}</div>`
          : "";
        return `
          <article class="entry-card ${e.assessment ? "has-assessment" : ""}">
            <div class="entry-meta">
              <span class="day-badge">Day ${String(e.day).padStart(2, "0")}</span>
              <span class="date-text">${escapeHtml(e.dateDisplay)}</span>
            </div>
            <div class="module-line">${escapeHtml(e.week)} · ${escapeHtml(e.module)}</div>
            <h3>${escapeHtml(e.title)}</h3>
            <p class="entry-summary">${escapeHtml(e.summary)}</p>
            <div class="topic-chips">${chips}</div>
            <div class="deliverable">
              <strong>Outcome:</strong> ${escapeHtml(e.deliverable)}
              ${assessHtml}
            </div>
          </article>
        `;
      })
      .join("");
  }

  toggleSyllabusBtn.addEventListener("click", () => {
    const hidden = syllabusWrapper.classList.toggle("hidden");
    toggleSyllabusBtn.textContent = hidden ? "Show Matrix" : "Collapse Matrix";
    toggleSyllabusBtn.setAttribute("aria-expanded", String(!hidden));
  });

  cardViewBtn.addEventListener("click", () => {
    viewMode = "cards";
    cardViewBtn.classList.add("active");
    tableViewBtn.classList.remove("active");
    renderEntries();
  });

  tableViewBtn.addEventListener("click", () => {
    viewMode = "table";
    tableViewBtn.classList.add("active");
    cardViewBtn.classList.remove("active");
    renderEntries();
  });

  [searchInput, monthFilter, moduleFilter, assessmentOnly].forEach((el) => {
    el.addEventListener("input", () => {
      highlightSelectedSyllabusRow();
      renderEntries();
    });
    el.addEventListener("change", () => {
      highlightSelectedSyllabusRow();
      renderEntries();
    });
  });

  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    monthFilter.value = "all";
    moduleFilter.value = "all";
    assessmentOnly.checked = false;
    highlightSelectedSyllabusRow();
    renderEntries();
  });

  printBtn.addEventListener("click", () => window.print());

  populateSyllabusAndFilters();
  renderEntries();
})();
