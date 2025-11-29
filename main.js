"use strict";

/**
 * Couch Fitness main JavaScript file
 * Implements logic for:
 * - User data input and validation
 * - Exercise filtering by location and intensity
 * - Routine assignment by day (Monday to Saturday)
 * - Countdown timer and stopwatch for routines
 * - Muscle group training log with localStorage persistence
 * - UI updates and event handling
 */

/** Exercises dataset with scientific basis and focus on muscle groups.
 * Each exercise has:
 * - name: string
 * - muscleGroup: string (chest, back, legs, shoulders, arms, core)
 * - location: "home" | "gym"
 * - baseDurationSeconds: number (recommended work time per set/exercise)
 * - description: string (scientific rationale)
 */
const exercises = [
  {
    name: "Flexiones de brazo",
    muscleGroup: "chest",
    location: "home",
    baseDurationSeconds: 45,
    description:
      "Ejercicio basado en el trabajo efectivo del pectoral mayor, activando fibras musculares superficiales y profundas, promoviendo hipertrofia y resistencia.",
  },
  {
    name: "Sentadillas sin peso",
    muscleGroup: "legs",
    location: "home",
    baseDurationSeconds: 60,
    description:
      "Ejercicio fundamental para activar cuádriceps, glúteos y isquiotibiales, mejorando fuerza y estabilidad articular sin necesidad de equipamiento.",
  },
  {
    name: "Plancha abdominal",
    muscleGroup: "core",
    location: "home",
    baseDurationSeconds: 60,
    description:
      "Activación isométrica del core, fortaleciendo músculos profundos que mejoran postura y estabilidad lumbar.",
  },
  {
    name: "Remo con banda elástica",
    muscleGroup: "back",
    location: "home",
    baseDurationSeconds: 45,
    description:
      "Ejercicio para fortalecer dorsales y romboides, importante para la salud postural y equilibrio muscular de la espalda.",
  },
  {
    name: "Elevaciones laterales con mancuernas",
    muscleGroup: "shoulders",
    location: "gym",
    baseDurationSeconds: 40,
    description:
      "Ejercicio orientado a trabajar deltoides medios, mejorando ancho y definición de hombros.",
  },
  {
    name: "Press de banca",
    muscleGroup: "chest",
    location: "gym",
    baseDurationSeconds: 50,
    description:
      "Ejercicio compuesto clave para hipertrofia del pectoral, involucrando tríceps y deltoides anteriores.",
  },
  {
    name: "Peso muerto",
    muscleGroup: "back",
    location: "gym",
    baseDurationSeconds: 60,
    description:
      "Ejercicio multiarticular que fortalece cadena posterior, incluyendo erectores espinales, glúteos y isquiotibiales.",
  },
  {
    name: "Curl de bíceps con barra",
    muscleGroup: "arms",
    location: "gym",
    baseDurationSeconds: 40,
    description:
      "Ejercicio aislado que maximiza la activación del bíceps braquial para hipertrofia y definición.",
  },
  {
    name: "Zancadas con peso",
    muscleGroup: "legs",
    location: "gym",
    baseDurationSeconds: 50,
    description:
      "Mejora fuerza unilateral y equilibrio, trabajando cuádriceps, glúteos e isquiotibiales.",
  },
  {
    name: "Dips en paralelas",
    muscleGroup: "arms",
    location: "home",
    baseDurationSeconds: 40,
    description:
      "Ejercicio efectivo para tríceps y pectorales inferiores, accesible sin equipamiento pesado.",
  },
  {
    name: "Crunch abdominal",
    muscleGroup: "core",
    location: "home",
    baseDurationSeconds: 30,
    description:
      "Ejercicio clásico para activar el recto abdominal, complementando la estabilidad del core.",
  },
  {
    name: "Press militar con barra",
    muscleGroup: "shoulders",
    location: "gym",
    baseDurationSeconds: 50,
    description:
      "Ejercicio compuesto para fortalecer hombros y parte superior del pecho, promoviendo fuerza funcional.",
  },
];

/**
 * Músculos principales para referencia de la app
 * y colores en UI.
 */
const muscleGroupsColors = {
  chest: "muscle-chest",
  back: "muscle-back",
  legs: "muscle-legs",
  shoulders: "muscle-shoulders",
  arms: "muscle-arms",
  core: "muscle-core",
};

/**
 * Intensidad y sus factores multiplicadores para duración
 * easy: 0.75
 * normal: 1
 * intense: 1.25
 */
const intensityFactors = {
  easy: 0.75,
  normal: 1,
  intense: 1.25,
};

/**
 * Días de rutina y músculos asignados científicamente
 * para un entrenamiento balanceado y óptimo.
 * Domingo es descanso.
 */
const routinePlan = {
  Monday: ["chest", "arms"],
  Tuesday: ["legs", "core"],
  Wednesday: ["back", "shoulders"],
  Thursday: ["chest", "arms"],
  Friday: ["legs", "core"],
  Saturday: ["back", "shoulders"],
  Sunday: [], // Descanso
};

/**
 * Estado de la app para datos del usuario y configuraciones.
 */
const appState = {
  userData: {
    weight: null,
    height: null,
    age: null,
  },
  location: null, // "home" | "gym"
  intensity: null, // "easy" | "normal" | "intense"
  trainingHours: null, // número positivo decimal
  currentDay: "Monday",
  routineExercises: [], // ejercicios filtrados para el día y configuración
  timerRunning: false,
  countdownSeconds: 3,
  stopwatchIntervalId: null,
  stopwatchSeconds: 0,
};

/**
 * LocalStorage keys
 */
const STORAGE_KEYS = {
  userData: "couchFitnessUserData",
  settings: "couchFitnessSettings",
  muscleLog: "couchFitnessMuscleLog",
};

/**
 * Helper: formatear segundos a mm:ss
 * @param {number} totalSeconds
 * @returns {string} mm:ss
 */
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

/**
 * Guarda datos del usuario en appState y localStorage
 * @param {object} data
 */
function saveUserData(data) {
  appState.userData = data;
  localStorage.setItem(STORAGE_KEYS.userData, JSON.stringify(data));
}

/**
 * Guarda configuración (location, intensity, hours) y localStorage
 * @param {object} settings
 */
function saveSettings(settings) {
  appState.location = settings.location;
  appState.intensity = settings.intensity;
  appState.trainingHours = settings.trainingHours;
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

/**
 * Carga datos de usuario de localStorage si hay
 */
function loadUserData() {
  const dataStr = localStorage.getItem(STORAGE_KEYS.userData);
  if (dataStr) {
    try {
      const data = JSON.parse(dataStr);
      if (data.weight && data.height && data.age) {
        appState.userData = data;
        return data;
      }
    } catch {
      // Ignorar parse error
    }
  }
  return null;
}

/**
 * Carga configuraciones de localStorage si hay
 */
function loadSettings() {
  const settingsStr = localStorage.getItem(STORAGE_KEYS.settings);
  if (settingsStr) {
    try {
      const settings = JSON.parse(settingsStr);
      if (
        ["home", "gym"].includes(settings.location) &&
        ["easy", "normal", "intense"].includes(settings.intensity) &&
        typeof settings.trainingHours === "number" &&
        settings.trainingHours > 0
      ) {
        appState.location = settings.location;
        appState.intensity = settings.intensity;
        appState.trainingHours = settings.trainingHours;
        return settings;
      }
    } catch {
      // Ignorar error
    }
  }
  return null;
}

/**
 * Filtra ejercicios por músculos del día, lugar y ajusta duración según intensidad
 * @param {string} day - nombre dia en inglés
 * @param {string} location - 'home' | 'gym'
 * @param {string} intensity - 'easy' | 'normal' | 'intense'
 * @returns {Array} ejercicios filtrados con duración ajustada
 */
function filterExercises(day, location, intensity) {
  if (!routinePlan[day]) return [];

  const musclesToday = routinePlan[day];
  if (musclesToday.length === 0) return [];

  const factor = intensityFactors[intensity] || 1;

  // Filtrar por músculos y lugar
  const filtered = exercises.filter(
    (ex) =>
      musclesToday.includes(ex.muscleGroup) &&
      ex.location === location
  );

  // Ajustar duración
  const adjusted = filtered.map((ex) => ({
    ...ex,
    adjustedDurationSeconds: Math.max(10, Math.round(ex.baseDurationSeconds * factor)),
  }));

  return adjusted;
}

/**
 * Actualiza la lista de ejercicios en DOM para el día actual
 */
function updateRoutineDisplay() {
  const day = appState.currentDay;
  const routineDayEl = document.getElementById("routine-day");
  const exerciseListEl = document.getElementById("exercise-list");
  const timerContainer = document.getElementById("timer-container");
  const countdownContainer = document.getElementById("countdown-container");
  const countdownText = document.getElementById("countdown-text");

  routineDayEl.textContent = day === "Sunday" ? "Domingo (Descanso)" : translateDay(day);

  if (day === "Sunday") {
    exerciseListEl.innerHTML = `<li>Descanso: No hay rutina programada para este día.</li>`;
    timerContainer.hidden = true;
    countdownContainer.hidden = true;
    stopStopwatch();
    resetStopwatchDisplay();
    return;
  }

  if (!appState.location || !appState.intensity) {
    exerciseListEl.innerHTML = `<li>Por favor selecciona lugar de entrenamiento e intensidad para mostrar la rutina.</li>`;
    timerContainer.hidden = true;
    countdownContainer.hidden = true;
    stopStopwatch();
    resetStopwatchDisplay();
    return;
  }

  const exercisesToday = filterExercises(day, appState.location, appState.intensity);
  appState.routineExercises = exercisesToday;

  if (exercisesToday.length === 0) {
    exerciseListEl.innerHTML = `<li>No hay ejercicios disponibles para el lugar e intensidad seleccionados para este día.</li>`;
    timerContainer.hidden = true;
    countdownContainer.hidden = true;
    stopStopwatch();
    resetStopwatchDisplay();
    return;
  }

  // Construir la lista con info y etiquetas
  const intensityClass = `intensity-${appState.intensity}`;
  exerciseListEl.innerHTML = exercisesToday
    .map(
      (ex) => `
    <li tabindex="0" aria-label="Ejercicio ${ex.name}, músculo ${ex.muscleGroup}, duración aproximada ${formatTime(ex.adjustedDurationSeconds)} minutos">
      <span class="exercise-name">${ex.name} <span class="${intensityClass}">${capitalize(appState.intensity)}</span></span>
      <span class="muscle-group ${muscleGroupsColors[ex.muscleGroup]}">${capitalize(ex.muscleGroup)}</span>
      <p class="exercise-duration">Duración: ${formatTime(ex.adjustedDurationSeconds)}</p>
      <p class="exercise-description">${ex.description}</p>
    </li>`
    )
    .join("");

  timerContainer.hidden = false;
  countdownContainer.hidden = true;
  stopStopwatch();
  resetStopwatchDisplay();
}

/**
 * Traduce nombre de día en inglés a español para UI
 * @param {string} dayInEnglish
 * @returns {string}
 */
function translateDay(dayInEnglish) {
  const map = {
    Monday: "Lunes",
    Tuesday: "Martes",
    Wednesday: "Miércoles",
    Thursday: "Jueves",
    Friday: "Viernes",
    Saturday: "Sábado",
    Sunday: "Domingo",
  };
  return map[dayInEnglish] || dayInEnglish;
}

/**
 * Capitaliza la primera letra de una palabra
 * @param {string} str
 * @returns {string}
 */
function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Manejador para cambio de pestaña de día
 * @param {Event} evt
 */
function handleTabClick(evt) {
  const clickedButton = evt.target;
  if (!clickedButton.classList.contains("tab-button")) return;

  const selectedDay = clickedButton.dataset.day;
  if (!selectedDay || selectedDay === appState.currentDay) return;

  // Actualizar estado y UI tabs
  appState.currentDay = selectedDay;
  updateActiveTab(selectedDay);
  updateRoutineDisplay();
  updateMuscleLogTable();
  stopStopwatch();
  resetStopwatchDisplay();
  resetCountdown();
}

/**
 * Actualiza las pestañas visualmente para destacar la activa
 * @param {string} selectedDay
 */
function updateActiveTab(selectedDay) {
  const tabButtons = document.querySelectorAll(".tab-button");
  tabButtons.forEach((btn) => {
    if (btn.dataset.day === selectedDay) {
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      btn.focus();
    } else {
      btn.classList.remove("active");
      btn.setAttribute("aria-selected", "false");
    }
  });
}

/**
 * Inicializa formulario de datos del usuario con valores guardados
 */
function initUserDataForm() {
  const form = document.getElementById("user-data-form");
  const messageEl = document.getElementById("user-data-message");
  const data = loadUserData();

  if (data) {
    form.weight.value = data.weight;
    form.height.value = data.height;
    form.age.value = data.age;
    messageEl.textContent = "Datos cargados correctamente.";
  } else {
    messageEl.textContent = "";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    // Validar entradas
    const weight = parseFloat(form.weight.value);
    const height = parseFloat(form.height.value);
    const age = parseInt(form.age.value, 10);

    if (
      isNaN(weight) ||
      weight < 20 ||
      weight > 300 ||
      isNaN(height) ||
      height < 50 ||
      height > 250 ||
      isNaN(age) ||
      age < 10 ||
      age > 100
    ) {
      messageEl.textContent =
        "Por favor ingresa valores válidos para peso, altura y edad.";
      messageEl.style.color = "#d63031";
      return;
    }

    saveUserData({ weight, height, age });
    messageEl.textContent = "Datos guardados correctamente.";
    messageEl.style.color = "#218c74";
  });
}

/**
 * Inicializa formulario de configuración con valores guardados
 */
function initSettingsForm() {
  const form = document.getElementById("settings-form");
  const messageEl = document.getElementById("settings-message");
  const settings = loadSettings();

  if (settings) {
    const locationRadio = form.querySelector(
      `input[name="location"][value="${settings.location}"]`
    );
    if (locationRadio) locationRadio.checked = true;

    const intensityRadio = form.querySelector(
      `input[name="intensity"][value="${settings.intensity}"]`
    );
    if (intensityRadio) intensityRadio.checked = true;

    form["training-hours"].value = settings.trainingHours;
    messageEl.textContent = "Configuración cargada correctamente.";
    messageEl.style.color = "#218c74";
  } else {
    messageEl.textContent = "";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const location = form.location.value;
    const intensity = form.intensity.value;
    const trainingHours = parseFloat(form["training-hours"].value);

    if (
      !["home", "gym"].includes(location) ||
      !["easy", "normal", "intense"].includes(intensity) ||
      isNaN(trainingHours) ||
      trainingHours < 0.5 ||
      trainingHours > 5
    ) {
      messageEl.textContent =
        "Por favor selecciona lugar, intensidad y horas de entrenamiento válidas.";
      messageEl.style.color = "#d63031";
      return;
    }

    saveSettings({ location, intensity, trainingHours });
    messageEl.textContent = "Configuración guardada correctamente.";
    messageEl.style.color = "#218c74";

    // Actualizar rutina y UI
    updateRoutineDisplay();
  });
}

/**
 * Control del cronómetro y cuenta regresiva
 */
const countdownContainer = document.getElementById("countdown-container");
const countdownText = document.getElementById("countdown-text");
const timerContainer = document.getElementById("timer-container");
const stopwatchDisplay = document.getElementById("stopwatch");
const startBtn = document.getElementById("start-routine-btn");
const pauseBtn = document.getElementById("pause-routine-btn");
const resetBtn = document.getElementById("reset-routine-btn");

let countdownTimerId = null;

/**
 * Resetea el texto y estado del countdown y oculta contenedor
 */
function resetCountdown() {
  appState.countdownSeconds = 3;
  countdownText.textContent = "";
  countdownContainer.hidden = true;
  clearTimeout(countdownTimerId);
}

/**
 * Inicia la cuenta regresiva 3-2-1 antes de iniciar cronómetro
 */
function startCountdown() {
  if (appState.timerRunning) return; // No reiniciar si ya corre

  countdownContainer.hidden = false;
  timerContainer.querySelector("#stopwatch").textContent = "00:00";
  pauseBtn.disabled = true;
  resetBtn.disabled = true;
  startBtn.disabled = true;

  function tick() {
    if (appState.countdownSeconds > 0) {
      countdownText.textContent = appState.countdownSeconds;
      appState.countdownSeconds -= 1;
      countdownTimerId = setTimeout(tick, 1000);
    } else {
      countdownText.textContent = "¡Comenzamos!";
      setTimeout(() => {
        countdownContainer.hidden = true;
        startStopwatch();
        pauseBtn.disabled = false;
        resetBtn.disabled = false;
        startBtn.disabled = true;
      }, 1000);
    }
  }
  tick();
}

/**
 * Inicia el cronómetro para la rutina
 */
function startStopwatch() {
  if (appState.timerRunning) return;
  appState.timerRunning = true;

  appState.stopwatchIntervalId = setInterval(() => {
    appState.stopwatchSeconds++;
    stopwatchDisplay.textContent = formatTime(appState.stopwatchSeconds);
  }, 1000);
}

/**
 * Detiene el cronómetro
 */
function stopStopwatch() {
  if (!appState.timerRunning) return;
  clearInterval(appState.stopwatchIntervalId);
  appState.timerRunning = false;
}

/**
 * Reinicia el cronómetro a cero
 */
function resetStopwatchDisplay() {
  appState.stopwatchSeconds = 0;
  stopwatchDisplay.textContent = "00:00";
  pauseBtn.disabled = true;
  resetBtn.disabled = true;
  startBtn.disabled = false;
}

/**
 * Actualiza tabla de registro de músculos entrenados en localStorage y UI
 */
function updateMuscleLogTable() {
  const tbody = document.querySelector("#muscle-log-table tbody");
  tbody.innerHTML = "";
  const log = loadMuscleLog();

  // Mostrar para cada día (Monday-Saturday), Domingo con mensaje descanso
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  days.forEach((day) => {
    const tr = document.createElement("tr");
    const tdDay = document.createElement("td");
    tdDay.textContent = translateDay(day);
    tr.appendChild(tdDay);

    const tdMuscles = document.createElement("td");
    if (day === "Sunday") {
      tdMuscles.textContent = "Día de descanso";
    } else {
      const muscles = log[day];
      if (muscles && muscles.length > 0) {
        tdMuscles.textContent = muscles.map(capitalize).join(", ");
      } else {
        tdMuscles.textContent = "No registrado";
      }
    }
    tr.appendChild(tdMuscles);
    tbody.appendChild(tr);
  });
}

/**
 * Guarda en localStorage el log de músculos entrenados
 * @param {object} log - { dayName: [muscleGroup, ...], ... }
 */
function saveMuscleLog(log) {
  localStorage.setItem(STORAGE_KEYS.muscleLog, JSON.stringify(log));
}

/**
 * Carga log de músculos entrenados desde localStorage
 * @returns {object} log
 */
function loadMuscleLog() {
  const logStr = localStorage.getItem(STORAGE_KEYS.muscleLog);
  if (!logStr) return {};
  try {
    const log = JSON.parse(logStr);
    if (typeof log === "object" && log !== null) return log;
  } catch {
    // Ignorar error parse
  }
  return {};
}

/**
 * Registra músculos entrenados en el día actual basado en rutina
 */
function registerMusclesTrained() {
  if (appState.currentDay === "Sunday") return; // no registra descanso

  const log = loadMuscleLog();
  const musclesToday = routinePlan[appState.currentDay] || [];

  // Guardar sin duplicados
  log[appState.currentDay] = Array.from(new Set(musclesToday));

  saveMuscleLog(log);
  updateMuscleLogTable();
}

/**
 * Maneja eventos de botones del cronómetro
 */
function initTimerButtons() {
  startBtn.addEventListener("click", () => {
    startCountdown();
  });

  pauseBtn.addEventListener("click", () => {
    if (appState.timerRunning) {
      stopStopwatch();
      pauseBtn.textContent = "Continuar";
    } else {
      startStopwatch();
      pauseBtn.textContent = "Pausar";
    }
  });

  resetBtn.addEventListener("click", () => {
    stopStopwatch();
    resetStopwatchDisplay();
    pauseBtn.textContent = "Pausar";
    registerMusclesTrained();
  });
}

/**
 * Inicializa evento para limpiar registro de músculos
 */
function initClearLogButton() {
  const btn = document.getElementById("clear-log-btn");
  btn.addEventListener("click", () => {
    if (confirm("¿Seguro que deseas limpiar todo el registro de músculos entrenados?")) {
      localStorage.removeItem(STORAGE_KEYS.muscleLog);
      updateMuscleLogTable();
    }
  });
}

/**
 * Inicializa tabs para selección de día
 */
function initTabs() {
  const nav = document.querySelector(".tabs");
  nav.addEventListener("click", handleTabClick);
}

/**
 * Inicializa la app cargando datos y configuraciones
 */
function initApp() {
  initUserDataForm();
  initSettingsForm();
  initTabs();
  initTimerButtons();
  initClearLogButton();

  // Si hay settings, mostrar rutina inicialmente
  if (appState.location && appState.intensity) {
    updateRoutineDisplay();
  }

  updateMuscleLogTable();
}

document.addEventListener("DOMContentLoaded", () => {
  initApp();
});
