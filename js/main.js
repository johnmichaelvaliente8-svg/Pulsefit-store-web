document.addEventListener("DOMContentLoaded", () => {
  // Mobile menu toggle
  const menuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.getElementById("navLinks");
  menuBtn?.addEventListener("click", () => navLinks?.classList.toggle("open"));

  // Dynamic Payment Method Toggle (GCash vs COD)
  const paymentSelect = document.getElementById("paymentMethod");
  const gcashRefInput = document.getElementById("gcashRef");
  paymentSelect?.addEventListener("change", () => {
    if (paymentSelect.value === "Cash on Delivery") {
      gcashRefInput.required = false;
      gcashRefInput.style.display = "none";
    } else {
      gcashRefInput.required = true;
      gcashRefInput.style.display = "block";
    }
  });

  // Customer Review Submission
  const reviewForm = document.getElementById("reviewForm");
  const reviewsContainer = document.getElementById("reviewsContainer");
  reviewForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("reviewerName").value.trim();
    const rating = document.getElementById("reviewRating").value;
    const text = document.getElementById("reviewText").value.trim();

    const card = document.createElement("article");
    card.className = "review-card";
    card.innerHTML = `
      <div class="stars">${rating}</div>
      <p>"${text}"</p>
      <h4>— ${name}, Verified Buyer</h4>
    `;
    reviewsContainer.prepend(card);
    reviewForm.reset();
  });

  // Contact Inquiry Form -> Saved to Google Drive JSON via Vercel + Apps Script
  const contactForm = document.getElementById("contactForm");
  const contactFeedback = document.getElementById("contactFeedback");
  contactForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    contactFeedback.textContent = "Sending message...";

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "contact_inquiry",
          name: document.getElementById("contactName").value,
          email: document.getElementById("contactEmail").value,
          message: document.getElementById("contactMessage").value
        })
      });
      const data = await res.json();
      if (data.status === "success") {
        contactFeedback.textContent = "Message received! Our support team will email you shortly.";
        contactForm.reset();
      } else {
        throw new Error();
      }
    } catch {
      contactFeedback.style.color = "#dc2626";
      contactFeedback.textContent = "Failed to send message. Please try again.";
    }
  });
});
