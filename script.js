const gifts = [
  "подарок сюрприз от Настеньки",
  "сережа просит сам что захочет",
  "крутая компьютерная игра в Стим",
  "стратегический запас сладостей",
  "мужской подарочный набор с гелем для душа и дезодорантом",
  "подарок сюрприз от Настеньки",
  "сережа просит сам что захочет",
  "вкусные духи специально подобранные для Сережи",
  "тостер (это круто очень если что)",
  "модные домашние тапочки",
];

const canvas = document.querySelector("#wheel");
const ctx = canvas.getContext("2d");
const wheelRotor = document.querySelector("#wheelRotor");
const spinButton = document.querySelector("#spinButton");
const statusNode = document.querySelector("#status");
const resultModal = document.querySelector("#resultModal");
const giftResult = document.querySelector("#giftResult");

const sectorColors = ["#d71935", "#fff9f3", "#f7dbe1", "#d71935", "#fff9f3"];
const sectorTextColors = ["#fff9f3", "#7e1023", "#7e1023", "#fff9f3", "#7e1023"];
const sectorAngle = 360 / gifts.length;
let currentRotation = 0;
let isSpinning = false;

function resizeCanvasForDisplay() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  const size = Math.round(canvas.getBoundingClientRect().width * pixelRatio);

  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
    drawWheel();
  }
}

function drawWheel() {
  const size = canvas.width;
  const radius = size / 2;
  const center = radius;
  const angle = (Math.PI * 2) / gifts.length;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(center, center);

  gifts.forEach((gift, index) => {
    const startAngle = index * angle - Math.PI / 2;
    const endAngle = startAngle + angle;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius * 0.96, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = sectorColors[index % sectorColors.length];
    ctx.fill();

    ctx.strokeStyle = "#d4a13b";
    ctx.lineWidth = radius * 0.01;
    ctx.stroke();

    drawSectorLabel(gift, startAngle + angle / 2, radius, sectorTextColors[index % sectorTextColors.length]);
  });

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.955, 0, Math.PI * 2);
  ctx.strokeStyle = "#d4a13b";
  ctx.lineWidth = radius * 0.028;
  ctx.stroke();

  ctx.restore();
}

function drawSectorLabel(text, angle, radius, color) {
  const maxWidth = radius * 0.56;
  const fontSize = getLabelFontSize(text, radius);
  const lines = wrapText(text.split(" "), maxWidth, fontSize);
  const lineHeight = fontSize * 1.05;
  const normalizedAngle = (angle + Math.PI * 2) % (Math.PI * 2);
  const shouldFlip = normalizedAngle > Math.PI / 2 && normalizedAngle < (Math.PI * 3) / 2;

  ctx.save();
  ctx.rotate(angle);
  ctx.translate(radius * 0.5, 0);
  if (shouldFlip) {
    ctx.rotate(Math.PI);
  }
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, Segoe UI, Arial, sans-serif`;

  const offset = -((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, lineIndex) => {
    ctx.fillText(line, 0, offset + lineIndex * lineHeight, maxWidth);
  });
  ctx.restore();
}

function wrapText(words, maxWidth, fontSize) {
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, Segoe UI, Arial, sans-serif`;
  const lines = [];
  let line = "";

  words.forEach((word) => {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth || !line) {
      line = testLine;
      return;
    }

    lines.push(line);
    line = word;
  });

  if (line) {
    lines.push(line);
  }

  return lines.slice(0, 3);
}

function getLabelFontSize(text, radius) {
  if (text.length > 60) {
    return radius * 0.043;
  }

  if (text.length > 42) {
    return radius * 0.049;
  }

  return radius * 0.061;
}

function spinWheel() {
  if (isSpinning) {
    return;
  }

  isSpinning = true;
  statusNode.textContent = "";
  spinButton.disabled = true;
  wheelRotor.classList.remove("is-idle");

  const selectedIndex = Math.floor(Math.random() * gifts.length);
  const targetCenter = selectedIndex * sectorAngle + sectorAngle / 2;
  const endRotation = currentRotation + 7 * 360 + (360 - ((currentRotation + targetCenter) % 360));
  const overshoot = endRotation + 10;
  const settleBack = endRotation - 4;
  const duration = 5600;

  const animation = wheelRotor.animate(
    [
      { transform: `rotate(${currentRotation}deg)`, offset: 0 },
      { transform: `rotate(${currentRotation + 220}deg)`, offset: 0.18, easing: "cubic-bezier(0.2, 0, 0.8, 1)" },
      { transform: `rotate(${overshoot}deg)`, offset: 0.88, easing: "cubic-bezier(0.08, 0.82, 0.18, 1)" },
      { transform: `rotate(${settleBack}deg)`, offset: 0.96, easing: "ease-out" },
      { transform: `rotate(${endRotation}deg)`, offset: 1 },
    ],
    {
      duration,
      fill: "forwards",
    }
  );

  animation.onfinish = () => {
    currentRotation = endRotation % 360;
    wheelRotor.style.transform = `rotate(${currentRotation}deg)`;
    animation.cancel();

    window.setTimeout(() => {
      finishSpin(gifts[selectedIndex]);
    }, 550);
  };
}

async function finishSpin(gift) {
  isSpinning = false;
  spinButton.disabled = false;
  wheelRotor.classList.add("is-idle");

  showResult(gift);
  await sendResult(gift);
}

function showResult(gift) {
  giftResult.textContent = gift;
  resultModal.hidden = false;
}

async function sendResult(gift) {
  const time = new Date().toLocaleString("ru-RU", {
    dateStyle: "long",
    timeStyle: "short",
  });

  try {
    const response = await fetch("/api/send-result", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ gift, time }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.ok) {
      throw new Error(data.error || "Telegram request failed");
    }

    statusNode.textContent = "";
  } catch (error) {
    statusNode.textContent = "Не удалось отправить уведомление, но подарок выбран";
  }
}

function closeModal() {
  resultModal.hidden = true;
}

document.querySelectorAll("[data-close-modal]").forEach((button) => {
  button.addEventListener("click", closeModal);
});

spinButton.addEventListener("click", spinWheel);
window.addEventListener("resize", resizeCanvasForDisplay);

resizeCanvasForDisplay();
wheelRotor.classList.add("is-idle");
