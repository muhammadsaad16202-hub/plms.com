const STORAGE_KEY = "plms_admissions";

const admissionForm = document.getElementById("admissionForm");
const admissionMsg = document.getElementById("admissionMsg");
const uniformForm = document.getElementById("uniformForm");
const uniformMsg = document.getElementById("uniformMsg");

admissionForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(admissionForm);

  const record = {
    studentName: (data.get("studentName") || "").toString().trim(),
    fatherName: (data.get("fatherName") || "").toString().trim(),
    dob: (data.get("dob") || "").toString(),
    applyingClass: (data.get("applyingClass") || "").toString(),
    phone: (data.get("phone") || "").toString().trim(),
    address: (data.get("address") || "").toString().trim(),
    notes: (data.get("notes") || "").toString().trim(),
    submittedAt: new Date().toLocaleString()
  };

  saveAdmission(record);

  admissionMsg.textContent = `Thank you, ${record.studentName}. Your admission request for ${record.applyingClass} has been submitted.`;
  admissionForm.reset();
});

uniformForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(uniformForm);
  const name = data.get("uName");
  const qty = data.get("uQty");

  uniformMsg.textContent = `Order placed for ${name}. Quantity: ${qty}. We will contact you for confirmation.`;
  uniformForm.reset();
});

function saveAdmission(record) {
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    list.push(record);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (error) {
    admissionMsg.textContent = "Request submitted, but local save failed on this browser.";
  }
}

const chatWidget = document.getElementById("chatWidget");
const chatToggle = document.getElementById("chatToggle");
const chatClose = document.getElementById("chatClose");
const chatForm = document.getElementById("chatForm");
const chatBody = document.getElementById("chatBody");
const chatText = document.getElementById("chatText");

chatToggle.addEventListener("click", () => {
  chatWidget.classList.toggle("open");
});

chatClose.addEventListener("click", () => {
  chatWidget.classList.remove("open");
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = chatText.value.trim();
  if (!text) return;

  addChat(text, "user");
  const reply = getReply(text);

  setTimeout(() => {
    addChat(reply, "bot");
  }, 300);

  chatForm.reset();
});

function addChat(message, type) {
  const p = document.createElement("p");
  p.className = type;
  p.textContent = message;
  chatBody.appendChild(p);
  chatBody.scrollTop = chatBody.scrollHeight;
}

function getReply(input) {
  const t = input.toLowerCase();

  if (t.includes("admission") || t.includes("apply") || t.includes("form")) {
    return "Please open the Admission section and submit the form. Our office will call you on your provided number.";
  }

  if (t.includes("class") || t.includes("grade")) {
    return "We offer Playgroup to Class 10, including primary, middle, and secondary sections.";
  }

  if (t.includes("uniform") || t.includes("dress") || t.includes("size")) {
    return "Go to the Uniforms section, select size and quantity, then place your order. You can also confirm via WhatsApp.";
  }

  if (t.includes("fee") || t.includes("fees")) {
    return "For latest fee details, please contact the school office directly or send a WhatsApp message from the button.";
  }

  if (t.includes("contact") || t.includes("phone") || t.includes("number") || t.includes("whatsapp")) {
    return "You can use the WhatsApp button at the bottom-right for quick help from the school team.";
  }

  return "I can help with admissions, classes, uniforms, fee info, and contact details. Please ask your question.";
}

const revealItems = document.querySelectorAll(
  ".section .container, .hero-grid > *, .card, form, h3"
);

revealItems.forEach((el) => el.classList.add("reveal"));

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealItems.forEach((el) => revealObserver.observe(el));
