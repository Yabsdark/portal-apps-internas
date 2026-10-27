(function () {
  var script = document.currentScript;
  if (!script) return;

  var params = new URLSearchParams(window.location.search);
  var sessionId = params.get("portalSession");
  var token = params.get("portalToken");
  var api = script.getAttribute("data-api") || "";
  var idleMs = Number(script.getAttribute("data-idle-ms") || 300000);
  if (!sessionId || !token || !api) return;

  var idle = false;
  var timer = 0;
  var endpoint = api.replace(/\/$/, "");

  function send(path, body) {
    fetch(endpoint + path, {
      method: path.indexOf("/close") === -1 ? "PATCH" : "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Tracker-Token": token,
      },
      body: JSON.stringify(body),
      keepalive: path.indexOf("/close") !== -1,
    }).catch(function () {});
  }

  function beat() {
    send("/api/sessions/" + sessionId + "/heartbeat", {
      state: idle ? "idle" : "active",
      source: "tracker",
    });
  }

  function reset() {
    var wasIdle = idle;
    idle = false;
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      idle = true;
      beat();
    }, idleMs);
    if (wasIdle) beat();
  }

  ["mousemove", "mousedown", "keydown", "scroll", "touchstart"].forEach(function (eventName) {
    window.addEventListener(eventName, reset, { passive: true });
  });

  reset();
  window.setInterval(beat, 15000);
  window.addEventListener("pagehide", function () {
    send("/api/sessions/" + sessionId + "/close", { reason: "tab_close" });
  });
})();
