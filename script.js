(() => {
  const STORAGE_KEY = "daily-blood-pressure-records";
  const form = document.querySelector("#record-form");
  const formMessage = document.querySelector("#form-message");
  const storageMessage = document.querySelector("#storage-message");
  const recordsList = document.querySelector("#records-list");
  const recordCount = document.querySelector("#record-count");

  if (
    !(form instanceof HTMLFormElement) ||
    !(formMessage instanceof HTMLElement) ||
    !(storageMessage instanceof HTMLElement) ||
    !(recordsList instanceof HTMLElement) ||
    !(recordCount instanceof HTMLElement)
  ) {
    throw new Error("找不到血壓紀錄所需的頁面元素。");
  }

  const dateFormatter = new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const readRecords = () => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === null) return [];

      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) {
        throw new Error("紀錄資料格式不正確。");
      }

      return parsed;
    } catch (error) {
      storageMessage.hidden = false;
      storageMessage.textContent = `無法讀取已儲存的紀錄：${error.message}`;
      return [];
    }
  };

  let records = readRecords();

  const makeElement = (tagName, className, text) => {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
  };

  const renderRecords = () => {
    recordsList.replaceChildren();
    const sortedRecords = [...records].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    recordCount.textContent = `${sortedRecords.length} 筆`;
    if (sortedRecords.length === 0) {
      recordsList.append(makeElement("div", "empty-state", "目前還沒有紀錄，新增一筆開始記錄。"));
      return;
    }

    for (const record of sortedRecords) {
      const card = makeElement("article", "record-card", "");
      const main = makeElement("div", "", "");
      const date = makeElement("p", "record-date", dateFormatter.format(new Date(record.timestamp)));
      const values = makeElement("p", "record-values", "");
      values.append(
        makeElement("strong", "", String(record.systolic)),
        makeElement("span", "slash", "/"),
        makeElement("strong", "", String(record.diastolic)),
        makeElement("span", "slash", "mmHg"),
        makeElement("span", "pulse-value", `脈搏 ${record.pulse} 次／分鐘`),
      );
      main.append(date, values);

      const meta = makeElement("div", "record-meta", "");
      meta.append(makeElement("span", "medication-tag", record.medication));
      card.append(main, meta);

      if (record.notes) {
        card.append(makeElement("p", "record-notes", `備註：${record.notes}`));
      }
      recordsList.append(card);
    }
  };

  const getPositiveInteger = (name, label) => {
    const input = form.elements.namedItem(name);
    if (!(input instanceof HTMLInputElement)) {
      throw new Error(`找不到${label}欄位。`);
    }

    const value = input.value.trim();
    if (!/^[0-9]+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
      throw new Error(`${label}請輸入正整數。`);
    }
    return Number(value);
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    formMessage.textContent = "";
    formMessage.classList.remove("success-message");

    try {
      const systolic = getPositiveInteger("systolic", "收縮壓");
      const diastolic = getPositiveInteger("diastolic", "舒張壓");
      const pulse = getPositiveInteger("pulse", "脈搏");
      const medication = form.elements.namedItem("medication");
      const notes = form.elements.namedItem("notes");

      if (!(medication instanceof HTMLSelectElement) || !(notes instanceof HTMLTextAreaElement)) {
        throw new Error("找不到用藥或備註欄位。");
      }

      const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        timestamp: new Date().toISOString(),
        systolic,
        diastolic,
        pulse,
        medication: medication.value,
        notes: notes.value.trim(),
      };
      const updatedRecords = [record, ...records];

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
      } catch (error) {
        throw new Error(`無法儲存紀錄：${error.message}`);
      }

      records = updatedRecords;
      renderRecords();
      form.reset();
      formMessage.textContent = "紀錄已儲存。";
      formMessage.classList.add("success-message");
    } catch (error) {
      formMessage.classList.remove("success-message");
      formMessage.textContent = error.message;
    }
  });

  renderRecords();
})();
