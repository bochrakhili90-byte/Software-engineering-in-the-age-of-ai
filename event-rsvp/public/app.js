(function () {
  "use strict";

  const views = {
    list: document.getElementById("view-list"),
    form: document.getElementById("view-form"),
    detail: document.getElementById("view-detail"),
  };

  const eventGrid = document.getElementById("event-grid");
  const emptyState = document.getElementById("empty-state");
  const eventForm = document.getElementById("event-form");
  const formTitle = document.getElementById("form-title");
  const formErrorBanner = document.getElementById("form-error-banner");
  const detailContent = document.getElementById("detail-content");
  const toast = document.getElementById("toast");
  const confirmModal = document.getElementById("confirm-modal");
  const confirmModalText = document.getElementById("confirm-modal-text");

  let editingEventId = null;
  let currentEventId = null;
  let toastTimer = null;
  let confirmAction = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function showView(name) {
    Object.keys(views).forEach(function (k) {
      views[k].classList.toggle("hidden", k !== name);
    });
    window.scrollTo(0, 0);
  }

  function showToast(message, isError) {
    toast.textContent = message;
    toast.classList.toggle("toast-error", !!isError);
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.add("hidden"); }, 3000);
  }

  function openConfirm(title, text, onYes) {
    $("#confirm-modal-title").textContent = title;
    confirmModalText.textContent = text;
    confirmAction = onYes;
    confirmModal.classList.remove("hidden");
  }

  function closeConfirm() {
    confirmModal.classList.add("hidden");
    confirmAction = null;
  }

  $("#confirm-modal-yes").addEventListener("click", function () {
    if (confirmAction) confirmAction();
    closeConfirm();
  });
  $("#confirm-modal-no").addEventListener("click", closeConfirm);
  confirmModal.addEventListener("click", function (e) {
    if (e.target === confirmModal) closeConfirm();
  });

  async function api(path, options) {
    const res = await fetch(path, options ? options : undefined);
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) {
      const err = new Error((data && data.error) || "Request failed");
      err.status = res.status;
      err.errors = data && data.errors;
      throw err;
    }
    return data;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      weekday: "short", year: "numeric", month: "short", day: "numeric",
      hour: "numeric", minute: "2-digit",
    });
  }

  function renderEventCard(event) {
    const full = event.confirmedCount >= event.capacity;
    const pct = Math.min(100, Math.round((event.confirmedCount / event.capacity) * 100));
    const badge = full
      ? '<span class="badge badge-full">Full</span>'
      : '<span class="badge badge-open">Open</span>';
    return (
      '<div class="card event-card" data-event-id="' + escapeHtml(event.id) + '">' +
        '<div class="detail-actions">' + badge + "</div>" +
        "<h3>" + escapeHtml(event.title) + "</h3>" +
        '<div class="meta">' +
          "<span>🕒 " + escapeHtml(formatDate(event.dateTime)) + "</span>" +
          "<span>📍 " + escapeHtml(event.location) + "</span>" +
        "</div>" +
        '<p class="desc">' + escapeHtml(event.description) + "</p>" +
        '<div class="count-bar"><div class="count-bar-fill' + (full ? " full" : "") + '" style="width:' + pct + '%"></div></div>' +
        '<span class="count-label">' + event.confirmedCount + " of " + event.capacity + " confirmed</span>" +
      "</div>"
    );
  }

  async function loadList() {
    try {
      const data = await api("/api/events");
      const events = data.events || [];
      eventGrid.innerHTML = events.map(renderEventCard).join("");
      emptyState.classList.toggle("hidden", events.length > 0);
      showView("list");
    } catch (err) {
      showToast(err.message, true);
    }
  }

  function clearFormErrors() {
    formErrorBanner.classList.add("hidden");
    formErrorBanner.textContent = "";
    eventForm.querySelectorAll(".field-error").forEach(function (p) { p.textContent = ""; });
    eventForm.querySelectorAll(".invalid").forEach(function (el) { el.classList.remove("invalid"); });
  }

  function showFormErrors(errors, fallbackMessage) {
    let firstField = null;
    Object.keys(errors || {}).forEach(function (field) {
      const p = eventForm.querySelector('[data-error="' + field + '"]');
      const input = eventForm.querySelector("[name=" + field + "]");
      if (p) p.textContent = errors[field];
      if (input) input.classList.add("invalid");
      if (!firstField) firstField = input || p;
    });
    if (!errors || fallbackMessage) {
      formErrorBanner.textContent = fallbackMessage || "Please fix the errors below.";
      formErrorBanner.classList.remove("hidden");
    }
    if (firstField) firstField.focus();
  }

  function openEventForm(event) {
    clearFormErrors();
    editingEventId = event ? event.id : null;
    formTitle.textContent = event ? "Edit event" : "New event";
    $("#btn-save-event").textContent = event ? "Save changes" : "Create event";
    $("#f-title").value = event ? event.title : "";
    $("#f-description").value = event ? event.description : "";
    $("#f-datetime").value = event ? event.dateTime : "";
    $("#f-capacity").value = event ? event.capacity : "";
    $("#f-location").value = event ? event.location : "";
    showView("form");
  }

  eventForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    clearFormErrors();
    const payload = {
      title: $("#f-title").value,
      description: $("#f-description").value,
      dateTime: $("#f-datetime").value,
      capacity: $("#f-capacity").value === "" ? "" : Number($("#f-capacity").value),
      location: $("#f-location").value,
    };
    const btn = $("#btn-save-event");
    btn.disabled = true;
    try {
      if (editingEventId) {
        await api("/api/events/" + editingEventId, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        showToast("Event updated");
      } else {
        const data = await api("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        showToast("Event created");
        await loadList();
        openDetail(data.event.id);
        return;
      }
      loadList();
      showView("list");
    } catch (err) {
      showFormErrors(err.errors || {}, err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $("#btn-cancel-form").addEventListener("click", function () {
    showView("list");
    loadList();
  });

  $("#btn-new-event").addEventListener("click", function () { openEventForm(null); });
  $("#btn-empty-new").addEventListener("click", function () { openEventForm(null); });

  document.addEventListener("click", function (e) {
    const nav = e.target.closest("[data-nav]");
    if (nav) {
      e.preventDefault();
      loadList();
      return;
    }
    const card = e.target.closest(".event-card");
    if (card) openDetail(card.getAttribute("data-event-id"));
  });

  function renderDetail(event, rsvps) {
    currentEventId = event.id;
    const full = event.confirmedCount >= event.capacity;
    const pct = Math.min(100, Math.round((event.confirmedCount / event.capacity) * 100));
    const remaining = event.capacity - event.confirmedCount;

    const rsvpRows = rsvps.length
      ? rsvps.map(function (r) {
          const label = r.status === "yes" ? "Yes" : "No";
          const cls = r.status === "yes" ? "rsvp-status-yes" : "rsvp-status-no";
          return (
            '<div class="rsvp-row">' +
              '<div class="rsvp-who">' +
                '<span class="rsvp-name">' + escapeHtml(r.name) + "</span>" +
                '<span class="rsvp-email">' + escapeHtml(r.email) + "</span>" +
              "</div>" +
              '<span class="badge ' + cls + '">' + label + "</span>" +
            "</div>"
          );
        }).join("")
      : '<p class="no-rsvps">No RSVPs yet. Be the first to respond.</p>';

    detailContent.innerHTML =
      '<div class="detail-head">' +
        "<div>" +
          '<span class="badge ' + (full ? "badge-full" : "badge-open") + '">' + (full ? "Full" : "Open") + "</span>" +
          "<h1>" + escapeHtml(event.title) + "</h1>" +
        "</div>" +
        '<div class="detail-actions">' +
          '<button class="btn btn-ghost" id="btn-edit-event">Edit</button>' +
          '<button class="btn btn-danger-soft" id="btn-delete-event">Delete</button>' +
        "</div>" +
      "</div>" +
      '<div class="detail-meta">' +
        "<span><strong>Date &amp; time:</strong> " + escapeHtml(formatDate(event.dateTime)) + "</span>" +
        "<span><strong>Location:</strong> " + escapeHtml(event.location) + "</span>" +
      "</div>" +
      '<p class="detail-desc">' + escapeHtml(event.description) + "</p>" +
      '<div class="detail-grid">' +
        '<div class="card panel">' +
          "<h2>RSVP</h2>" +
          '<div class="count-bar" style="margin-top:10px"><div class="count-bar-fill' + (full ? " full" : "") + '" style="width:' + pct + '%"></div></div>' +
          '<span class="count-label" style="margin-top:6px">' + event.confirmedCount + " of " + event.capacity + " confirmed" +
            (!full && remaining > 0 ? " · " + remaining + " spot" + (remaining === 1 ? "" : "s") + " left" : "") + "</span>" +
          '<div id="rsvp-error" class="banner banner-error hidden" style="margin-top:12px"></div>' +
          '<form id="rsvp-form" novalidate>' +
            '<div class="field">' +
              '<label for="r-name">Name <span class="req">*</span></label>' +
              '<input id="r-name" name="name" type="text" placeholder="Your name" />' +
              '<p class="field-error" data-error="name"></p>' +
            "</div>" +
            '<div class="field">' +
              '<label for="r-email">Email <span class="req">*</span></label>' +
              '<input id="r-email" name="email" type="email" placeholder="you@example.com" />' +
              '<p class="field-error" data-error="email"></p>' +
            "</div>" +
            '<div class="field">' +
              "<label>Will you attend?</label>" +
              '<div style="display:flex;gap:10px">' +
                '<label class="radio-pill"><input type="radio" name="status" value="yes" style="width:auto;margin-right:6px" /> Yes, count me in</label>' +
                '<label class="radio-pill"><input type="radio" name="status" value="no" style="width:auto;margin-right:6px" /> No, can\u2019t make it</label>' +
              "</div>" +
              '<p class="field-error" data-error="status"></p>' +
            "</div>" +
            '<button type="submit" class="btn btn-primary" id="btn-rsvp"' + (full ? " disabled" : "") + ">Send RSVP</button>" +
            (full ? '<p class="capacity-note">This event is at full capacity. You can still RSVP \u201cNo\u201d, but new \u201cYes\u201d responses can\u2019t be accepted.</p>' : "") +
          "</form>" +
        "</div>" +
        '<div class="card panel">' +
          "<h2>Attendees</h2>" +
          '<div style="margin-top:8px">' + rsvpRows + "</div>" +
        "</div>" +
      "</div>";

    const rsvpForm = $("#rsvp-form");
    rsvpForm.addEventListener("submit", submitRsvp);
    rsvpForm.querySelectorAll("input, textarea").forEach(function (el) {
      el.addEventListener("input", function () {
        el.classList.remove("invalid");
        const p = el.closest(".field") && el.closest(".field").querySelector(".field-error");
        if (p) p.textContent = "";
        const banner = $("#rsvp-error");
        if (banner) banner.classList.add("hidden");
      });
    });

    $("#btn-edit-event").addEventListener("click", function () {
      openEventForm(event);
    });
    $("#btn-delete-event").addEventListener("click", function () {
      openConfirm(
        "Delete event?",
        "\u201c" + event.title + "\u201d and all of its RSVPs will be removed. This cannot be undone.",
        async function () {
          try {
            await api("/api/events/" + event.id, { method: "DELETE" });
            showToast("Event deleted");
            loadList();
          } catch (err) {
            showToast(err.message, true);
          }
        }
      );
    });
  }

  async function openDetail(id) {
    try {
      const data = await api("/api/events/" + encodeURIComponent(id));
      renderDetail(data.event, data.rsvps || []);
      showView("detail");
    } catch (err) {
      showToast(err.status === 404 ? "Event not found." : err.message, true);
      loadList();
    }
  }

  async function submitRsvp(e) {
    e.preventDefault();
    const form = e.target;
    const banner = $("#rsvp-error");
    banner.classList.add("hidden");
    form.querySelectorAll(".field-error").forEach(function (p) { p.textContent = ""; });
    form.querySelectorAll(".invalid").forEach(function (el) { el.classList.remove("invalid"); });

    const statusInput = form.querySelector('input[name="status"]:checked');
    const payload = {
      name: $("#r-name").value,
      email: $("#r-email").value,
      status: statusInput ? statusInput.value : "",
    };

    const btn = $("#btn-rsvp");
    btn.disabled = true;
    try {
      const data = await api("/api/events/" + encodeURIComponent(currentEventId) + "/rsvps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      showToast(payload.status === "yes" ? "RSVP confirmed — see you there!" : "Response saved");
      renderDetail(data.event, data.rsvps || []);
      showView("detail");
    } catch (err) {
      btn.disabled = false;
      if (err.status === 409) {
        banner.textContent = "Event full";
        banner.classList.remove("hidden");
      } else if (err.errors) {
        Object.keys(err.errors).forEach(function (field) {
          const p = form.querySelector('[data-error="' + field + '"]');
          const input = form.querySelector("[name=" + field + "]");
          if (p) p.textContent = err.errors[field];
          if (input) input.classList.add("invalid");
        });
      } else {
        banner.textContent = err.message;
        banner.classList.remove("hidden");
      }
      return;
    }
  }

  loadList();
})();
