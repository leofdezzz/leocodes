/* ─────────────────────────────────────────────────────────────
   PARA AÑADIR UN PROYECTO SOLO TIENES QUE TOCAR ESTE ARCHIVO.

   Copia un bloque { ... }, pégalo donde quieras y cambia los textos.

   Obligatorio:  nombre, texto
   Opcional:     hecho    tecnologías, separadas por comas
                 enlaces  { "Texto del enlace": "https://..." }
                 archivo  nombre del archivo del que sale el código
                 codigo   String.raw`...` con el fragmento
                          (sin acentos graves ni ${ } dentro)
                 imagen   "img/captura.webp"
                 alt      descripción de la imagen
                 demo     "cohete", "presencia", "sombrilla" o "granja"
   ───────────────────────────────────────────────────────────── */

window.PERFIL = {
  correo: "", // si lo rellenas, aparece en la ventana de contacto
  github: "https://github.com/leofdezzz",
};

window.PROYECTOS = [
  {
    nombre: "qtask",
    texto: "Convierte un portátil que ya no usas en una segunda pantalla para tus tareas, tu concentración y el estado de tu PC. Escribes una tarea en cualquier terminal, en el navegador o en el móvil y aparece al momento. Todo queda en un archivo de tu disco, sin cuenta.",
    hecho: "Rust, Ratatui, SQLite",
    enlaces: {
      "Web de qtask": "https://leofdezzz.github.io/qtask/",
      "Código": "https://github.com/leofdezzz/qtask",
    },
    imagen: "img/qtask.webp",
    alt: "qtask en el navegador de un PC y en la terminal de un portátil",
    archivo: "src/date.rs",
    codigo: String.raw`/// 'today' is a parameter so the result does not depend on the clock.
pub fn parse(input: &str, today: NaiveDate) -> Result<NaiveDate, String> {
    let input = input.trim().to_lowercase();

    let date = match input.as_str() {
        "today" | "hoy" => Some(today),
        "tomorrow" | "mañana" | "manana" => today.checked_add_days(Days::new(1)),
        other => parse_offset(other, today)
            .or_else(|| parse_weekday(other, today))
            .or_else(|| parse_slashes(other, today))
            .or_else(|| NaiveDate::parse_from_str(other, "%Y-%m-%d").ok()),
    };

    // Four-digit years only: "26-12-30" would otherwise mean the year 26.
    date.filter(|date| (1000..=9999).contains(&date.year()))
        .ok_or_else(|| format!("expected {FORMATS}"))
}`,
  },
  {
    nombre: "voice-assistant",
    texto: "Asistente de voz para Linux con Hyprland. Pulsas Alt+Z, hablas y te responde en voz alta con un panel sobre el escritorio. Un servicio en segundo plano detecta cada transcripción y lanza el asistente.",
    hecho: "Python, GTK3, Wayland, systemd, Piper",
    enlaces: { "Código": "https://github.com/leofdezzz/voice-assistant" },
    archivo: "voice-pipeline",
    codigo: String.raw`def launch_assistant(text):
    env = os.environ.copy()
    env.setdefault("WAYLAND_DISPLAY", "wayland-1")
    env.setdefault("DISPLAY", ":0")
    env["GDK_BACKEND"] = "wayland"

    try:
        subprocess.Popen(
            [SCRIPT_PATH, text],
            env=env,
            start_new_session=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        log.info("Launched voice-assistant for: %s", text[:80])
        return True
    except Exception as e:
        log.error("Failed to launch voice-assistant: %s", e)
        return False`,
  },
  {
    nombre: "tvc-system",
    texto: "Un cohete de modelismo que se endereza solo. Un sensor mide cuánto se inclina y dos servos giran la tobera para corregirlo, mientras el navegador muestra el cohete en 3D.",
    hecho: "C++, ESP32, MPU6050",
    enlaces: { "Código": "https://github.com/leofdezzz/TVC-System" },
    demo: "cohete",
    archivo: "gimbal.cpp",
    codigo: String.raw`float PIDController::compute(float setpoint, float input) {
    unsigned long now = micros();
    float dt = (now - lastTime) / 1000000.0f;
    if (dt < 0.0005f && lastTime != 0) return 0;
    if (lastTime == 0) { lastTime = now; return 0; }
    lastTime = now;

    float error = setpoint - input;
    if (fabsf(error) < deadband) {
        error = 0;
        integral *= 0.9f;
    }

    integral += error * dt;
    if (integral > iLimit) integral = iLimit;
    if (integral < -iLimit) integral = -iLimit;

    float derivative = (error - lastError) / dt;
    lastError = error;

    float output = kp * error + ki * integral + kd * derivative;
    if (output > maxOut) output = maxOut;
    if (output < -maxOut) output = -maxOut;
    return output;
}`,
  },
  {
    nombre: "presence-detector",
    texto: "Detecta si hay alguien en una habitación sin cámara. Dos placas se envían paquetes WiFi; cuando una persona se cruza, deforma la señal y se enciende un LED.",
    hecho: "C, ESP32, WiFi CSI, ESP-NOW",
    enlaces: { "Código": "https://github.com/leofdezzz/PresenceDetector" },
    demo: "presencia",
    archivo: "detector/main/app_main.c",
    codigo: String.raw`switch (s_ctx.state) {
case STATE_IDLE:
case STATE_COOLDOWN:
    if (ssd > threshold) {
        s_ctx.confirm_count++;
        if (s_ctx.confirm_count >= PRESENCE_CONFIRM) {
            bool was_cooldown = (s_ctx.state == STATE_COOLDOWN);
            if (was_cooldown && s_ctx.cooldown_timer) {
                esp_timer_stop(s_ctx.cooldown_timer);
            }
            s_ctx.state = STATE_PRESENCE;
            if (!s_ctx.led_on) {
                led_on();
                s_ctx.led_on = true;
                ESP_LOGI(TAG, ">>> PRESENCE DETECTED! LED ON <<<");
            }
            s_ctx.confirm_count = 0;
        }
    } else {
        s_ctx.confirm_count = 0;
    }
    break;`,
  },
  {
    nombre: "sombrilla-solar",
    texto: "Una sombrilla que calcula dónde está el sol y se inclina hacia él, de modo que la sombra cae siempre en el mismo sitio.",
    hecho: "Python, ESP32-C3, Three.js",
    enlaces: { "Código": "https://github.com/leofdezzz/solar-shadow-system" },
    demo: "sombrilla",
    archivo: "simulacion_solar.py",
    codigo: String.raw`def actuator_angles(sun_az, sun_el):
    """
    Calcula los ángulos de los actuadores para el mecanismo de BRAZO INCLINABLE.

    Args:
        sun_az : Azimut solar en grados (0=Norte, 90=Este)
        sun_el : Elevación solar en grados (0=horizonte, 90=cénit)

    Returns:
        (stepper_az_deg, servo_tilt_deg)
        stepper_az : Rotación del stepper en azimut   [0–360°]
        servo_tilt : Inclinación del servo desde vert [0–87°]
    """
    stepper_az  = sun_az % 360
    servo_tilt  = 90.0 - sun_el          # 0° = brazo vertical, 90° = horizontal
    servo_tilt  = max(0.0, min(87.0, servo_tilt))   # límite mecánico seguro
    return stepper_az, servo_tilt`,
  },
  {
    nombre: "granja-flotante",
    texto: "Simulador de aerogeneradores que flotan y se recolocan para no quitarse el viento unos a otros. Usa el modelo de estela Jensen/Park.",
    hecho: "JavaScript, Canvas",
    enlaces: {
      "Abrir el simulador": "https://leofdezzz.github.io/Simulador-Sistema-Flotante/",
      "Código": "https://github.com/leofdezzz/Simulador-Sistema-Flotante",
    },
    demo: "granja",
    archivo: "sim.jsx",
    codigo: String.raw`/** Single-turbine Jensen wake deficit at point (px,py). */
function wakeDeficit(turbine, axis, flow, px, py) {
  const p = turbinePos(turbine);
  const dx = px - p.x;
  const dy = py - p.y;
  // distance along flow (downstream)
  const ds = dx * flow.x + dy * flow.y;
  if (ds <= 0) return 0;
  // perpendicular distance
  const perpX = dx - ds * flow.x;
  const perpY = dy - ds * flow.y;
  const r = Math.hypot(perpX, perpY);
  const R = CFG.ROTOR_R + CFG.WAKE_K * ds;
  if (r > R * 1.8) return 0;
  const base = (2 * CFG.WAKE_A) / Math.pow(1 + (CFG.WAKE_K * ds) / CFG.ROTOR_R, 2);
  const gauss = Math.exp(-2 * Math.pow(r / R, 2));
  return base * gauss;
}`,
  },
  {
    nombre: "secondbrain",
    texto: "Dejas un documento en una carpeta y el sistema lo lee, extrae los conceptos y los conecta en un grafo. Para responder a una pregunta combina cuatro búsquedas distintas sobre todo lo que has guardado.",
    hecho: "Python, FastAPI, OCR, RAG",
    enlaces: { "Código": "https://github.com/leofdezzz/secondbrain" },
    archivo: "src/services/rag/knowledge_searcher.py",
    codigo: String.raw`def search(self, analysis: QueryAnalysis, max_results: int = 10) -> RetrievedContext:
    semantic_results = self._semantic_search(analysis, max_results)
    lexical_results = self._lexical_search(analysis, max_results)
    graph_results = self._graph_search(analysis, max_results)
    exact_results = self._exact_search(analysis, max_results)

    combined = self._combine_and_rank(
        semantic_results, lexical_results, graph_results, exact_results
    )`,
  },
  {
    nombre: "studyos",
    texto: "Pasa fotos de apuntes a mano a notas de Obsidian enlazadas entre sí, y permite preguntar sobre ellas. Está en desarrollo.",
    hecho: "Python, Next.js, PostgreSQL, pgvector",
    enlaces: { "Código": "https://github.com/leofdezzz/StudyOS" },
    archivo: "backend/app/relations/__init__.py",
    codigo: String.raw`def inject_links(markdown: str, source: Note, notes: list[Note], db: Session) -> str:
    # Remove the old artificial relationship block once. Existing wikilinks,
    # code blocks and inline code are protected from all further rewriting.
    markdown = OLD_BLOCK.sub("\n", markdown).rstrip() + "\n"
    concepts = concepts_for(db, source, notes)
    parts = PROTECTED.split(markdown)
    for index in range(0, len(parts), 2):
        parts[index] = link_segment(parts[index], concepts)
    return "".join(parts)`,
  },
];
