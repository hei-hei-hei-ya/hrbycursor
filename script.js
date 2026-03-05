// 全域狀態
let allNames = [];
let remainingNames = [];
let lastGroups = [];

// DOM 取得
const csvInput = document.getElementById("csvInput");
const downloadTemplateBtn = document.getElementById("downloadTemplateBtn");
const nameListTextarea = document.getElementById("nameList");
const applyNamesBtn = document.getElementById("applyNamesBtn");
const totalCountSpan = document.getElementById("totalCount");

const drawCountInput = document.getElementById("drawCount");
const allowRepeatCheckbox = document.getElementById("allowRepeat");
const startDrawBtn = document.getElementById("startDrawBtn");
const drawResultDiv = document.getElementById("drawResult");

const groupSizeInput = document.getElementById("groupSize");
const groupBtn = document.getElementById("groupBtn");
const downloadGroupsBtn = document.getElementById("downloadGroupsBtn");
const groupsContainer = document.getElementById("groupsContainer");

// Popup DOM
const popupOverlay = document.getElementById("popupOverlay");
const popupTitle = document.getElementById("popupTitle");
const popupBody = document.getElementById("popupBody");
const popupCloseBtn = document.getElementById("popupCloseBtn");

const wheelCanvas = document.getElementById("wheelCanvas");
const ctx = wheelCanvas.getContext("2d");

let isSpinning = false;
let currentAngle = -Math.PI / 2; // 讓指標朝上
let spinAnimationFrame = null;

function showToast(message) {
  let toast = document.querySelector(".error-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "error-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

function openPopup(title, htmlContent) {
  if (!popupOverlay || !popupTitle || !popupBody) return;
  popupTitle.textContent = title;
  popupBody.innerHTML = htmlContent;
  popupOverlay.classList.remove("hidden");
}

function closePopup() {
  if (!popupOverlay) return;
  popupOverlay.classList.add("hidden");
}

if (popupCloseBtn) {
  popupCloseBtn.addEventListener("click", () => {
    closePopup();
  });
}

if (popupOverlay) {
  popupOverlay.addEventListener("click", (e) => {
    if (e.target === popupOverlay) {
      closePopup();
    }
  });
}

function parseNamesFromTextarea(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/);
  const names = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    // 簡單處理：以逗號分隔，取第一欄當姓名
    const [first] = line.split(",");
    if (first && first.trim()) {
      names.push(first.trim());
    }
  }
  return names;
}

function updateTotalCount() {
  totalCountSpan.textContent = `目前總人數：${allNames.length}`;
}

function applyNameList(newNames) {
  allNames = newNames;
  remainingNames = [...allNames];
  updateTotalCount();
  redrawWheel();
}

// CSV 上傳
csvInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const text = String(ev.target?.result ?? "");
    const names = parseCsv(text);
    if (!names.length) {
      showToast("CSV 內容沒有辨識到任何姓名（第一欄）。");
      return;
    }
    applyNameList(names);
    nameListTextarea.value = names.join("\n");
  };
  reader.readAsText(file, "utf-8");
});

// 下載 CSV 範本
downloadTemplateBtn.addEventListener("click", () => {
  const header = "name\n";
  const example = ["陳大文", "李小美", "張三"].join("\n");
  const blob = new Blob([header + example], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "name_template.csv";
  a.click();
  URL.revokeObjectURL(url);
});

// 套用名單
applyNamesBtn.addEventListener("click", () => {
  const names = parseNamesFromTextarea(nameListTextarea.value);
  if (!names.length) {
    showToast("請至少輸入一個姓名。");
    return;
  }
  applyNameList(names);
});

// 轉盤繪製
function redrawWheel(highlightNames = []) {
  const names = allNames.length ? allNames : ["尚未設定名單"];
  const size = wheelCanvas.width;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 10;
  const sliceAngle = (2 * Math.PI) / names.length;

  names.forEach((name, index) => {
    const startAngle = index * sliceAngle + currentAngle;
    const endAngle = startAngle + sliceAngle;

    const baseHue = (index * (360 / names.length)) % 360;
    const isHighlighted = highlightNames.includes(name);

    const gradient = ctx.createRadialGradient(
      cx,
      cy,
      radius * 0.1,
      cx,
      cy,
      radius
    );
    if (isHighlighted) {
      gradient.addColorStop(0, "rgba(248, 250, 252, 0.95)");
      gradient.addColorStop(1, "rgba(56, 189, 248, 0.95)");
    } else {
      gradient.addColorStop(
        0,
        `hsla(${baseHue}, 82%, 65%, 0.95)`
      );
      gradient.addColorStop(
        1,
        `hsla(${(baseHue + 40) % 360}, 84%, 36%, 0.95)`
      );
    }

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(startAngle + sliceAngle / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = isHighlighted ? "#020617" : "#0b1120";
    ctx.font = "bold 14px system-ui, -apple-system, BlinkMacSystemFont";

    const displayName = name.length > 10 ? name.slice(0, 9) + "…" : name;
    ctx.fillText(displayName, radius - 20, 4);
    ctx.restore();
  });

  // 中心圓
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.2, 0, 2 * Math.PI);
  ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
  ctx.fill();
}

// 轉盤抽獎邏輯
function randomPickFromArray(arr, count) {
  if (!arr.length || count <= 0) return [];
  const result = [];
  const pool = [...arr];
  for (let i = 0; i < count && pool.length; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    result.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return result;
}

function startSpinAnimation(targetName, onDone) {
  const names = allNames;
  if (!names.length) {
    onDone();
    return;
  }
  const sliceAngle = (2 * Math.PI) / names.length;
  const targetIndex = names.indexOf(targetName);
  if (targetIndex === -1) {
    onDone();
    return;
  }

  const baseAngle =
    2 * Math.PI -
    (targetIndex * sliceAngle + sliceAngle / 2) +
    (-Math.PI / 2);
  const spins = 4 + Math.floor(Math.random() * 3);
  const targetAngle = baseAngle + spins * 2 * Math.PI;

  const duration = 2600;
  const startTime = performance.now();
  const startAngle = currentAngle;

  const animate = (now) => {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    currentAngle = startAngle + (targetAngle - startAngle) * eased;
    redrawWheel([targetName]);
    if (t < 1) {
      spinAnimationFrame = requestAnimationFrame(animate);
    } else {
      isSpinning = false;
      currentAngle = currentAngle % (2 * Math.PI);
      redrawWheel([targetName]);
      onDone();
    }
  };

  if (spinAnimationFrame) {
    cancelAnimationFrame(spinAnimationFrame);
  }
  isSpinning = true;
  spinAnimationFrame = requestAnimationFrame(animate);
}

startDrawBtn.addEventListener("click", () => {
  if (isSpinning) return;
  if (!allNames.length) {
    showToast("請先上傳或貼上名單。");
    return;
  }

  const drawCount = Math.max(1, Number(drawCountInput.value) || 1);
  const allowRepeat = allowRepeatCheckbox.checked;

  if (!allowRepeat && remainingNames.length === 0) {
    showToast("所有人都已中獎過，請勾選「可重複中獎」或重設名單。");
    return;
  }

  const source = allowRepeat ? allNames : remainingNames;
  const actualCount = allowRepeat
    ? Math.min(drawCount, allNames.length)
    : Math.min(drawCount, remainingNames.length);

  const winners = randomPickFromArray(source, actualCount);
  if (!winners.length) {
    showToast("目前可抽人數不足。");
    return;
  }

  // 若不可重複，從 remainingNames 移除
  if (!allowRepeat) {
    remainingNames = remainingNames.filter((n) => !winners.includes(n));
  }

  drawResultDiv.innerHTML = "";
  winners.forEach((name) => {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = name;
    drawResultDiv.appendChild(tag);
  });

  // 以第一位得獎者為動畫目標
  startSpinAnimation(winners[0], () => {});

  // 彈窗顯示結果
  const popupHtml = winners
    .map((name) => `<div class="popup-winner">${name}</div>`)
    .join("");
  openPopup("抽獎結果", popupHtml);
});

// 自動分組
groupBtn.addEventListener("click", () => {
  if (!allNames.length) {
    showToast("請先上傳或貼上名單。");
    return;
  }
  const size = Math.max(2, Number(groupSizeInput.value) || 2);

  const shuffled = [...allNames];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const groups = [];
  for (let i = 0; i < shuffled.length; i += size) {
    groups.push(shuffled.slice(i, i + size));
  }
  lastGroups = groups;
  renderGroups(groups);

  // 彈窗顯示分組摘要
  const popupGroupsHtml = groups
    .map(
      (members, index) => `
      <div class="popup-group">
        <div class="popup-group-title">第 ${index + 1} 組（${members.length} 人）</div>
        <div class="popup-group-members">
          ${members
            .map(
              (name) =>
                `<span class="popup-group-member">${name}</span>`
            )
            .join("")}
        </div>
      </div>
    `
    )
    .join("");
  openPopup("自動分組結果", `<div class="popup-groups">${popupGroupsHtml}</div>`);
});

function renderGroups(groups) {
  groupsContainer.innerHTML = "";
  groups.forEach((members, index) => {
    const card = document.createElement("div");
    card.className = "group-card";

    const titleRow = document.createElement("div");
    titleRow.className = "group-title";

    const title = document.createElement("span");
    title.textContent = `第 ${index + 1} 組`;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = `${members.length} 人`;

    titleRow.appendChild(title);
    titleRow.appendChild(badge);

    const membersDiv = document.createElement("div");
    membersDiv.className = "group-members";

    members.forEach((name) => {
      const m = document.createElement("span");
      m.className = "group-member";
      m.textContent = name;
      membersDiv.appendChild(m);
    });

    card.appendChild(titleRow);
    card.appendChild(membersDiv);
    groupsContainer.appendChild(card);
  });
}

// 分組 CSV 下載
downloadGroupsBtn.addEventListener("click", () => {
  if (!lastGroups.length) {
    showToast("請先產生分組結果。");
    return;
  }
  const lines = ["group_index,member_name"];
  lastGroups.forEach((members, index) => {
    members.forEach((name) => {
      lines.push(`${index + 1},${name}`);
    });
  });
  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "groups.csv";
  a.click();
  URL.revokeObjectURL(url);
});

// 初始繪製
redrawWheel();

