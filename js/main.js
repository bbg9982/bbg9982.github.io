// ===== 导航 =====
document.addEventListener("DOMContentLoaded", function () {
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      links.classList.toggle("open");
    });
  }
  // 高亮当前页
  var path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    if (a.getAttribute("href") === path) a.classList.add("active");
  });

  // FAQ
  document.querySelectorAll(".faq-q").forEach(function (q) {
    q.addEventListener("click", function () {
      q.parentElement.classList.toggle("open");
    });
  });

  // 产品筛选
  var filterBtns = document.querySelectorAll(".filter-btn");
  var cards = document.querySelectorAll(".p-card");
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var f = btn.getAttribute("data-filter");
      cards.forEach(function (card) {
        var show = f === "all" || card.getAttribute("data-cat") === f;
        card.style.display = show ? "" : "none";
      });
    });
  });
});

// ===== 定制表单 =====
function handleOrderSubmit(form) {
  var success = document.getElementById("order-success");
  var note = document.getElementById("form-note");
  if (success) success.classList.add("show");
  if (note) {
    var name = (form.querySelector("#c-name") || {}).value || "";
    note.textContent = "已收到 " + name + " 的定制意向，我们会尽快通过你留下的联系方式与你确认细节。";
  }
  if (form) form.reset();
  return false; // 阻止真实提交
}

// ===== 联系表单 =====
function handleContactSubmit(form) {
  var success = document.getElementById("contact-success");
  if (success) success.classList.add("show");
  if (form) form.reset();
  return false;
}

// ===== 年份 =====
document.addEventListener("DOMContentLoaded", function () {
  var y = document.querySelector(".year");
  if (y) y.textContent = new Date().getFullYear();
});
