const DEFAULT_PRESETS = {
	food: ["Tacos", "Sushi", "Pizza", "Biryani", "Burgers", "Thai Noodles"],
	movies: ["Sci-Fi Thriller", "Action", "Comedy", "Documentary", "Animated", "Mystery"],
	weekend: ["Hiking", "Coffee & Book", "Board Games", "Museum Visit", "Movie Night", "Cook New Recipe"]
};
const COLORS = ["#6c8cff", "#ec4899", "#14b8a6", "#f59e0b", "#8b5cf6", "#ef4444", "#10b981", "#3b82f6"];
const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");
const spinBtn = document.getElementById("spin-btn");
const resetBtn = document.getElementById("reset-btn");
const resultEl = document.getElementById("result");
const addForm = document.getElementById("add-form");
const optionInput = document.getElementById("option-input");
const optionsList = document.getElementById("options-list");
const historyList = document.getElementById("history-list");
const presetBtns = document.querySelectorAll(".preset-btn");


let savedLists = JSON.parse(localStorage.getItem("roulette_lists")) || structuredClone(DEFAULT_PRESETS);
let currentPreset = localStorage.getItem("roulette_preset") || "food";
let history = JSON.parse(localStorage.getItem("roulette_history")) || [];
let currentRotation = 0;
let isSpinning = false;

function getItems() {
	return savedLists[currentPreset];
}

function saveState() {
	localStorage.setItem("roulette_lists", JSON.stringify(savedLists));
	localStorage.setItem("roulette_preset", currentPreset);
	localStorage.setItem("roulette_history", JSON.stringify(history));
}

function drawWheel() {
	const items = getItems();
	const size = canvas.width;
	const center = size / 2;
	const radius = center - 4;
	ctx.clearRect(0, 0, size, size);
	if(items.length==0) {
		ctx.fillStyle = "rgba(255,255,255,0.08)";
		ctx.beginPath();
		ctx.arc(center, center, radius, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#eef1f7";
		ctx.font = "600 16px sans-serif";
		ctx.textAlign = "center";
		ctx.fillText("Add atleast 2 items", center, center);
		return;
	}
	const arc = (Math.PI * 2) / items.length;
	items.forEach((label, i) => {
		const startAngle = currentRotation + i * arc;
		const endAngle = startAngle + arc;
		ctx.beginPath();
		ctx.moveTo(center, center);
		ctx.arc(center, center, radius, startAngle, endAngle);
		ctx.closePath();
		ctx.fillStyle = COLORS [i % COLORS.length];
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.strokeStyle = "#0f1320";
		ctx.stroke();
		ctx.save();
		ctx.translate(center, center);
		ctx.rotate(startAngle + arc / 2);
		ctx.textAlign = "right";
		ctx.fillStyle = "#ffffff";
		ctx.font = "600 15px -apple-system, sans-serif";
		const shortLabel = label.length > 16 ? label.slice(0 , 15) + "..." : label;
		ctx.fillText(shortLabel, radius - 18, 5);
		ctx.restore();
	});
	ctx.beginPath();
	ctx.arc(center, center, 22, 0, Math.PI * 2);
	ctx.fillStyle = "#0f1320";
	ctx.fill();
	ctx.lineWidth = 3;
	ctx.strokeStyle = "#ffffff";
	ctx.stroke();
}

function renderLists() {
	const items = getItems();
	optionsList.innerHTML = "";
	items.forEach((item, index) => {
		const li = document.createElement("li");
		li.className = "option-item";
		const span = document.createElement("span");
		span.textContent = item;
		const delBtn =  document.createElement("button");
		delBtn.className = "delete-btn";
		delBtn.textContent = "x";
		delBtn.setAttribute("aria-label", `Remove ${item}`);
		delBtn.addEventListener("click", () => {
			if (isSpinning) return;
			items.splice(index, 1);
			saveState();
			renderLists();
			drawWheel();	
		});
		li.append(span, delBtn);
		optionsList.appendChild(li);
	});
	historyList.innerHTML = "";
	history.forEach((pick) => {
		const li = document.createElement("li");
		li.textContent = pick;
		historyList.appendChild(li);
	});
	presetBtns.forEach((btn) => {
		btn.classList.toggle("active", btn.dataset.preset == currentPreset);
	});
}

function spin() {
	const items = getItems();
	if (isSpinning || items.length < 2) {
		if (items.length < 2) {
			resultEl.textContent = "Add atleast 2 choices before spinning the wheel!";
		}
		return;
	} 
	
	isSpinning = true;
	spinBtn.disabled = true;
	resultEl.textContent = "Spinning....";

	const startRotation = currentRotation;
	const extraRadians = (5 + Math.random() * 3) * Math.PI * 2 + Math.random() *  Math.PI * 2;
	const duration = 4000;
	const startTime = performance.now();
	function animate(now){
		const elapsed = now - startTime;
		const progress = Math.min(elapsed / duration, 1);
		const eased = 1 - Math.pow(1 - progress, 3);
		currentRotation = startRotation + extraRadians * eased;
		drawWheel();

	if (progress<1) {
		requestAnimationFrame(animate);
		} else {
			const fullCircle = Math.PI * 2;
			const pointerAngle = Math.PI * 1.5;
			const arc = fullCircle / items.length;
			const relative = (((pointerAngle - currentRotation) % fullCircle) + fullCircle) % fullCircle;
			const winnerIndex = Math.floor(relative / arc) % items.length;
			const winner = items[winnerIndex];
		
			resultEl.innerHTML = `🎉 Winner: <strong>${winner}</strong>`;
			history.unshift(winner);
			history = history.slice(0,6);
			saveState();
			renderLists();
		
			isSpinning = false;
			spinBtn.disabled = false;
		}
	}
	
	requestAnimationFrame(animate);
}

spinBtn.addEventListener("click", spin);
addForm.addEventListener("submit", (e) => {
		e.preventDefault();
		if (isSpinning) return;
		const value = optionInput.value.trim();
		if (!value) return;
	
		getItems().push(value);
		optionInput.value = "";
		saveState();
		renderLists();
		drawWheel();
	});

presetBtns.forEach((btn) => {
	btn.addEventListener("click", () => {
		if (isSpinning) return;
		currentPreset = btn.dataset.preset;
		saveState();
		renderLists();
		drawWheel();
		});
	});

resetBtn.addEventListener("click", () => {
	if (isSpinning) return;
	savedLists[currentPreset] = [...DEFAULT_PRESETS[currentPreset]];
	saveState();
	renderLists();
	drawWheel();
	resultEl.innerHTML = "Click <strong>Spin the Wheel</strong> to pick!";
});

renderLists();
drawWheel();
