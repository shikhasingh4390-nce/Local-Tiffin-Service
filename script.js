// =========================================
// 1. DOM Elements Select Karein
// =========================================
const orderForm = document.getElementById('orderForm');
const planType = document.getElementById('planType');
const quantityInput = document.getElementById('quantity');
const totalAmountSpan = document.getElementById('totalAmount');
const deliveryDateInput = document.getElementById('deliveryDate');
const mealSlotSelect = document.getElementById('mealSlot');

// Owner Dashboard Elements
const ordersList = document.getElementById('ordersList');
const kitchenSummary = document.getElementById('kitchenSummary');
const clearOrdersBtn = document.getElementById('clearOrdersBtn');

// =========================================
// 2. Live Price Calculator
// =========================================
function updateTotal() {
  const pricePerBox = parseInt(planType.value) || 0;
  const qty = parseInt(quantityInput.value) || 1;
  const total = pricePerBox * qty;
  totalAmountSpan.textContent = total;
}

// Jab user thali ya quantity badle, turant price update ho
planType.addEventListener('change', updateTotal);
quantityInput.addEventListener('input', updateTotal);

// =========================================
// 3. Date & Cutoff Time Setup
// =========================================
function setupDateAndCutoff() {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0]; // YYYY-MM-DD format

  // Past dates select karna block karein
  deliveryDateInput.min = todayStr;
  deliveryDateInput.value = todayStr;

  checkCutoffTime();
}

function checkCutoffTime() {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const selectedDate = deliveryDateInput.value;

  const currentHour = now.getHours();
  const currentMinutes = now.getMinutes();

  const lunchOption = mealSlotSelect.querySelector('option[value="Lunch"]');
  const dinnerOption = mealSlotSelect.querySelector('option[value="Dinner"]');

  // Agar aaj ki date chuni gayi hai to cutoff time check karein
  if (selectedDate === todayStr) {
    // Lunch cutoff: 10:30 AM (10 hours, 30 mins)
    const isPastLunch = currentHour > 10 || (currentHour === 10 && currentMinutes >= 30);
    lunchOption.disabled = isPastLunch;
    lunchOption.textContent = isPastLunch 
      ? 'Lunch (12:30 PM) - Cutoff Over for Today' 
      : 'Lunch (12:30 PM - 1:30 PM)';

    // Dinner cutoff: 6:30 PM (18 hours, 30 mins)
    const isPastDinner = currentHour > 18 || (currentHour === 18 && currentMinutes >= 30);
    dinnerOption.disabled = isPastDinner;
    dinnerOption.textContent = isPastDinner 
      ? 'Dinner (8:00 PM) - Cutoff Over for Today' 
      : 'Dinner (8:00 PM - 9:00 PM)';

    // Agar dono cutoff nikal gaye hain, to default date Kal (Tomorrow) kar dein
    if (isPastLunch && isPastDinner) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      deliveryDateInput.value = tomorrow.toISOString().split('T')[0];
      checkCutoffTime(); // Reset options for tomorrow
    } else if (isPastLunch) {
      mealSlotSelect.value = 'Dinner';
    }
  } else {
    // Future date ke liye dono slots open rakhein
    lunchOption.disabled = false;
    lunchOption.textContent = 'Lunch (12:30 PM - 1:30 PM)';
    dinnerOption.disabled = false;
    dinnerOption.textContent = 'Dinner (8:00 PM - 9:00 PM)';
  }
}

deliveryDateInput.addEventListener('change', checkCutoffTime);

// =========================================
// 4. Form Submit & LocalStorage Mein Save
// =========================================
orderForm.addEventListener('submit', function (e) {
  e.preventDefault(); // Page reload hone se rokein

  // Form se data nikaalein
  const newOrder = {
    id: 'ORD-' + Math.floor(1000 + Math.random() * 9000), // Random 4-digit ID
    name: document.getElementById('customerName').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    date: deliveryDateInput.value,
    slot: mealSlotSelect.value,
    planName: planType.value === '70' ? 'Standard Veg' : 'Special Executive',
    quantity: parseInt(quantityInput.value),
    total: parseInt(totalAmountSpan.textContent),
    area: document.getElementById('area').value,
    address: document.getElementById('address').value.trim()
  };

  // Purane orders localStorage se laayein aur naya order jodein
  const existingOrders = JSON.parse(localStorage.getItem('patnaTiffinOrders')) || [];
  existingOrders.push(newOrder);
  localStorage.setItem('patnaTiffinOrders', JSON.stringify(existingOrders));

  // User ko confirmation dikhayein
  alert(`✅ Dhanyawad ${newOrder.name}! Aapka order (${newOrder.id}) confirm ho gaya hai.\nTotal Bill: ₹${newOrder.total}`);

  // Form reset karein aur dashboard update karein
  orderForm.reset();
  setupDateAndCutoff();
  updateTotal();
  renderOwnerDashboard();
});

// =========================================
// 5. Owner Dashboard Render Karein
// =========================================
function renderOwnerDashboard() {
  const orders = JSON.parse(localStorage.getItem('patnaTiffinOrders')) || [];
  ordersList.innerHTML = '';

  let standardCount = 0;
  let specialCount = 0;
  let totalRevenue = 0;

  if (orders.length === 0) {
    ordersList.innerHTML = '<li style="color: #666;">Abhi tak koi order nahi aaya hai.</li>';
  }

  orders.forEach((order) => {
    // Kitchen prep count calculate karein
    if (order.planName === 'Standard Veg') {
      standardCount += order.quantity;
    } else {
      specialCount += order.quantity;
    }
    totalRevenue += order.total;

    // Har order ka card banayein
    const li = document.createElement('li');
    li.style.cssText = 'background: white; padding: 10px; margin-bottom: 8px; border-radius: 6px; border: 1px solid #ddd;';
    li.innerHTML = `
      <strong>${order.id}</strong> | ${order.date} (${order.slot})<br>
      👤 <strong>${order.name}</strong> (${order.phone})<br>
      🍱 ${order.quantity}x ${order.planName} — <strong>₹${order.total}</strong><br>
      📍 ${order.area}: ${order.address}
    `;
    ordersList.appendChild(li);
  });

  // Top summary bar update karein
  kitchenSummary.innerHTML = `
    📦 Total Boxes: ${standardCount + specialCount} 
    (Standard: ${standardCount} | Special: ${specialCount}) 
    | 💰 Revenue: ₹${totalRevenue}
  `;
}

// Clear All Button (Testing ke liye)
clearOrdersBtn.addEventListener('click', () => {
  if (confirm('Kya aap saare saved orders delete karna chahte hain?')) {
    localStorage.removeItem('patnaTiffinOrders');
    renderOwnerDashboard();
  }
});

// =========================================
// 6. Page Load Hone Par Initialize Karein
// =========================================
setupDateAndCutoff();
updateTotal();
renderOwnerDashboard();