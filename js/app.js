(function () {
  "use strict";

  const STORAGE_KEY_ITEMS = "mediremind_schedules_v1";
  const STORAGE_KEY_TIME = "mediremind_sim_time_v1";
  const DEFAULT_SIM_TIME = "08:00";

  const SEED_DATA = [
    {
      id: "seed-1",
      pasien: "Pasien A",
      obat: "Amlodipin 5 mg",
      dosis: "1 tablet",
      jam: "07:00",
      status: null
    },
    {
      id: "seed-2",
      pasien: "Pasien A",
      obat: "Metformin 500 mg",
      dosis: "1 tablet",
      jam: "08:00",
      status: null
    },
    {
      id: "seed-3",
      pasien: "Pasien B",
      obat: "Amoksisilin 500 mg",
      dosis: "1 kapsul",
      jam: "09:00",
      status: null
    },
    {
      id: "seed-4",
      pasien: "Pasien B",
      obat: "Parasetamol 500 mg",
      dosis: "1 tablet",
      jam: "13:00",
      status: null
    },
    {
      id: "seed-5",
      pasien: "Pasien C",
      obat: "Vitamin C 500 mg",
      dosis: "1 tablet",
      jam: "19:00",
      status: null
    }
  ];

  let schedules = [];
  let simTime = DEFAULT_SIM_TIME;

  // DOM elements
  const simTimeInput = document.getElementById("sim-time");
  const resetBtn = document.getElementById("btn-reset");
  const jadwalForm = document.getElementById("form-jadwal");
  const pasienInput = document.getElementById("input-pasien");
  const obatInput = document.getElementById("input-obat");
  const dosisInput = document.getElementById("input-dosis");
  const jamInput = document.getElementById("input-jam");
  const reminderBanner = document.getElementById("reminder-banner");
  const scheduleList = document.getElementById("schedule-list");
  const scheduleEmpty = document.getElementById("schedule-empty");
  const compliancePercentEl = document.getElementById("compliance-percent");
  const complianceBarEl = document.getElementById("compliance-bar");
  const progressTrackEl = document.querySelector(".progress-track");
  const complianceSummaryEl = document.getElementById("compliance-summary");
  const complianceTbodyEl = document.getElementById("compliance-tbody");

  function cloneSeed() {
    return SEED_DATA.map(function (item) {
      return Object.assign({}, item);
    });
  }

  function loadState() {
    try {
      const rawItems = localStorage.getItem(STORAGE_KEY_ITEMS);
      const rawTime = localStorage.getItem(STORAGE_KEY_TIME);

      if (rawItems) {
        const parsed = JSON.parse(rawItems);
        if (Array.isArray(parsed)) {
          schedules = parsed;
        } else {
          schedules = cloneSeed();
        }
      } else {
        schedules = cloneSeed();
      }

      if (rawTime && /^\d{2}:\d{2}$/.test(rawTime)) {
        simTime = rawTime;
      } else {
        simTime = DEFAULT_SIM_TIME;
      }
    } catch (e) {
      schedules = cloneSeed();
      simTime = DEFAULT_SIM_TIME;
    }

    simTimeInput.value = simTime;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(schedules));
      localStorage.setItem(STORAGE_KEY_TIME, simTime);
    } catch (e) {
      // Abaikan jika localStorage tidak tersedia atau penuh
    }
  }

  function getItemState(item) {
    if (item.status === "taken") {
      return "taken";
    }
    if (item.status === "missed") {
      return "missed";
    }
    if (item.jam > simTime) {
      return "scheduled";
    }
    return "due";
  }

  function sortSchedules(list) {
    return list.slice().sort(function (a, b) {
      if (a.jam !== b.jam) {
        return a.jam.localeCompare(b.jam);
      }
      return a.pasien.localeCompare(b.pasien, "id");
    });
  }

  function renderReminderBanner(sorted) {
    const dueItems = sorted.filter(function (item) {
      return getItemState(item) === "due";
    });

    if (dueItems.length === 0) {
      reminderBanner.hidden = true;
      reminderBanner.textContent = "";
      return;
    }

    const details = dueItems
      .map(function (item) {
        return item.pasien + " – " + item.obat;
      })
      .join(", ");

    reminderBanner.textContent =
      "Pengingat: " +
      dueItems.length +
      " obat sudah waktunya diminum (" +
      details +
      ")";
    reminderBanner.hidden = false;
  }

  function renderScheduleList(sorted) {
    scheduleList.innerHTML = "";

    if (sorted.length === 0) {
      scheduleEmpty.hidden = false;
      return;
    }

    scheduleEmpty.hidden = true;

    sorted.forEach(function (item) {
      const state = getItemState(item);
      const li = document.createElement("li");
      li.className = "schedule-item";

      // Info section
      const infoDiv = document.createElement("div");
      infoDiv.className = "schedule-info";

      const timeSpan = document.createElement("span");
      timeSpan.className = "schedule-time";
      timeSpan.textContent = item.jam;

      const medSpan = document.createElement("span");
      medSpan.className = "schedule-med";
      medSpan.textContent = item.obat;

      infoDiv.appendChild(timeSpan);
      infoDiv.appendChild(medSpan);

      if (item.dosis) {
        const doseSpan = document.createElement("span");
        doseSpan.className = "schedule-dose";
        doseSpan.textContent = "(" + item.dosis + ")";
        infoDiv.appendChild(doseSpan);
      }

      const patientSpan = document.createElement("span");
      patientSpan.className = "schedule-patient";
      patientSpan.textContent = item.pasien;
      infoDiv.appendChild(patientSpan);

      // Controls section
      const controlsDiv = document.createElement("div");
      controlsDiv.className = "schedule-controls";

      const badge = document.createElement("span");
      badge.className = "badge";

      if (state === "scheduled") {
        badge.classList.add("badge-scheduled");
        badge.textContent = "Terjadwal";
        controlsDiv.appendChild(badge);
      } else if (state === "due") {
        badge.classList.add("badge-due");
        badge.textContent = "Waktunya minum";
        controlsDiv.appendChild(badge);

        const btnTaken = document.createElement("button");
        btnTaken.type = "button";
        btnTaken.className = "btn btn-primary";
        btnTaken.textContent = "Sudah minum";
        btnTaken.addEventListener("click", function () {
          updateStatus(item.id, "taken");
        });

        const btnMissed = document.createElement("button");
        btnMissed.type = "button";
        btnMissed.className = "btn btn-secondary";
        btnMissed.textContent = "Terlewat";
        btnMissed.addEventListener("click", function () {
          updateStatus(item.id, "missed");
        });

        controlsDiv.appendChild(btnTaken);
        controlsDiv.appendChild(btnMissed);
      } else if (state === "taken") {
        badge.classList.add("badge-taken");
        badge.textContent = "Sudah diminum";
        controlsDiv.appendChild(badge);
      } else if (state === "missed") {
        badge.classList.add("badge-missed");
        badge.textContent = "Terlewat";
        controlsDiv.appendChild(badge);
      }

      const btnDelete = document.createElement("button");
      btnDelete.type = "button";
      btnDelete.className = "btn btn-danger-outline";
      btnDelete.textContent = "Hapus";
      btnDelete.addEventListener("click", function () {
        deleteSchedule(item.id);
      });
      controlsDiv.appendChild(btnDelete);

      li.appendChild(infoDiv);
      li.appendChild(controlsDiv);
      scheduleList.appendChild(li);
    });
  }

  function renderCompliance() {
    let takenCount = 0;
    let missedCount = 0;
    let unrecordedCount = 0;

    const perPatient = {};

    schedules.forEach(function (item) {
      if (!perPatient[item.pasien]) {
        perPatient[item.pasien] = { taken: 0, missed: 0 };
      }

      if (item.status === "taken") {
        takenCount += 1;
        perPatient[item.pasien].taken += 1;
      } else if (item.status === "missed") {
        missedCount += 1;
        perPatient[item.pasien].missed += 1;
      } else {
        unrecordedCount += 1;
      }
    });

    const totalRecorded = takenCount + missedCount;
    const compliancePct =
      totalRecorded > 0 ? Math.round((takenCount / totalRecorded) * 100) : 0;

    compliancePercentEl.textContent = compliancePct + "%";
    complianceBarEl.style.width = compliancePct + "%";
    progressTrackEl.setAttribute("aria-valuenow", String(compliancePct));

    complianceSummaryEl.textContent =
      "Sudah diminum: " +
      takenCount +
      " · Terlewat: " +
      missedCount +
      " · Belum dicatat: " +
      unrecordedCount;

    complianceTbodyEl.innerHTML = "";
    const patientNames = Object.keys(perPatient).sort(function (a, b) {
      return a.localeCompare(b, "id");
    });

    if (patientNames.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 4;
      td.className = "empty-state";
      td.textContent = "Belum ada data pasien.";
      tr.appendChild(td);
      complianceTbodyEl.appendChild(tr);
      return;
    }

    patientNames.forEach(function (name) {
      const stats = perPatient[name];
      const patientRecorded = stats.taken + stats.missed;
      const patientPct =
        patientRecorded > 0
          ? Math.round((stats.taken / patientRecorded) * 100)
          : 0;

      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      tdName.textContent = name;

      const tdTaken = document.createElement("td");
      tdTaken.textContent = String(stats.taken);

      const tdMissed = document.createElement("td");
      tdMissed.textContent = String(stats.missed);

      const tdPct = document.createElement("td");
      tdPct.textContent = patientPct + "%";

      tr.appendChild(tdName);
      tr.appendChild(tdTaken);
      tr.appendChild(tdMissed);
      tr.appendChild(tdPct);
      complianceTbodyEl.appendChild(tr);
    });
  }

  function renderAll() {
    const sorted = sortSchedules(schedules);
    renderReminderBanner(sorted);
    renderScheduleList(sorted);
    renderCompliance();
  }

  function updateStatus(id, newStatus) {
    schedules = schedules.map(function (item) {
      if (item.id === id) {
        return Object.assign({}, item, { status: newStatus });
      }
      return item;
    });
    saveState();
    renderAll();
  }

  function deleteSchedule(id) {
    schedules = schedules.filter(function (item) {
      return item.id !== id;
    });
    saveState();
    renderAll();
  }

  function handleAddSchedule(event) {
    event.preventDefault();

    const pasien = pasienInput.value.trim();
    const obat = obatInput.value.trim();
    const dosis = dosisInput.value.trim();
    const jam = jamInput.value || "12:00";

    if (!pasien) {
      pasienInput.focus();
      return;
    }

    if (!obat) {
      obatInput.focus();
      return;
    }

    const newItem = {
      id: "item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      pasien: pasien,
      obat: obat,
      dosis: dosis,
      jam: jam,
      status: null
    };

    schedules.push(newItem);
    saveState();
    renderAll();

    obatInput.value = "";
    dosisInput.value = "";
    jamInput.value = "12:00";
    obatInput.focus();
  }

  function handleSimTimeChange() {
    simTime = simTimeInput.value || DEFAULT_SIM_TIME;
    saveState();
    renderAll();
  }

  function handleReset() {
    schedules = cloneSeed();
    simTime = DEFAULT_SIM_TIME;
    simTimeInput.value = simTime;
    saveState();
    renderAll();
  }

  // Event listeners
  simTimeInput.addEventListener("input", handleSimTimeChange);
  simTimeInput.addEventListener("change", handleSimTimeChange);
  resetBtn.addEventListener("click", handleReset);
  jadwalForm.addEventListener("submit", handleAddSchedule);

  // Initial load
  loadState();
  renderAll();
})();
