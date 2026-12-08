/*
  ==========================================================
  AXOBIOT - Tamagotchi de ajolote (KAPLAY v4000)  · Versión 3
  ==========================================================
  QUÉ HACE:
    Cuidas a un ajolote virtual que vive en una pecera.
    Si no lo alimentas, no limpias su agua o no lo saludas,
    se pone triste y se puede enfermar.

  CÓMO SE JUEGA (todo pasa en la pecera):
    · "Alimentar" (tecla 1): le sueltas un bocado.
    · Click sobre el ajolote o "Saludar" (tecla 2): se pone feliz.
    · Click sobre las manchas de suciedad: limpias el agua
      (solo funciona dentro de la pecera).
    · MONEDAS: cae una moneda en la pecera cada 15 minutos.
      Si saludas al ajolote 3 veces, la siguiente cae a los 5 minutos.
      Haz click en la moneda para recogerla.
    · "Tienda" (tecla 3): compras sombreros y decoraciones.

  QUÉ APRENDEMOS:
    Escenas, componentes, tags, colisiones, clicks, temporizadores,
    tweens (animaciones), partículas, contadores y
    sprites hechos con código.
*/

// ===== 1. CONFIGURACIÓN DEL JUEGO =====
// El juego "piensa" en 480 x 360 (formato 4:3). La pantalla del tamagotchi
// es 800 x 600, que es EXACTAMENTE el mismo formato (4:3): ahí se ve
// a pantalla completa, sin barras, todo 1.67 veces más grande.
// En pantallas de otro formato (16:9, celular...) se agregan barras a los lados.

// ===== ANCHO QUE SE ADAPTA A LA PANTALLA =====
// El alto del juego siempre es 360. El ANCHO cambia según la forma de la pantalla:
//   800 x 600 (4:3)  → 480 de ancho (como siempre)
//   800 x 480 (5:3)  → 600 de ancho (¡llena toda la pantalla, sin barras!)
//   1920 x 1080 (16:9) → 640 de ancho (el máximo)
// La pecera se estira a lo ancho; las demás pantallas se quedan centradas.
const ALTO_JUEGO = 360;
function calcularAnchoJuego() {
  const forma = (window.innerWidth / window.innerHeight) || (4 / 3);
  const formaLimitada = Math.min(16 / 9, Math.max(4 / 3, forma));
  return Math.round((ALTO_JUEGO * formaLimitada) / 2) * 2; // número par
}
const ANCHO_JUEGO = calcularAnchoJuego();
const CENTRO_X = ANCHO_JUEGO / 2;
const ESTIRAR_X = ANCHO_JUEGO / 480; // cuánto más ancha es la pecera que la original

// ⚡ OPTIMIZACIÓN: RESOLUCIÓN INTERNA
// Pintar millones de píxeles es lo más pesado para la tarjeta de video.
// Los celulares tienen pantallas "densas" (2 o 3 píxeles reales por cada punto):
// ahí NO pintamos a 3x, sino a lo que haga falta para que el juego mida
// como máximo 800 de ancho (la resolución del tamagotchi). Se ve igual de nítido.
// ⚠️ Nunca bajamos de 1 (el tamaño real de la pantalla): con menos,
// KAPLAY dibuja las letras tan chiquitas que se rompen.
const ANCHO_MAXIMO_DIBUJO = 800; // la resolución nativa del tamagotchi
function calcularDensidadDePixeles() {
  const densidadPantalla = window.devicePixelRatio || 1;
  // Qué tan ancha se ve el área del juego (4:3) en esta pantalla
  const anchoDelJuego = Math.min(window.innerWidth, window.innerHeight * ANCHO_JUEGO / ALTO_JUEGO) || ANCHO_JUEGO;
  return Math.max(1, Math.min(densidadPantalla, ANCHO_MAXIMO_DIBUJO / anchoDelJuego));
}

// kaplay() enciende el motor del juego.
const k = kaplay({
  // ⚡ OPTIMIZACIÓN: global: false evita llenar el navegador de variables sueltas.
  global: false,
  width: ANCHO_JUEGO,  // tamaño "interno" del juego (el ancho se adapta, ver arriba)
  height: ALTO_JUEGO,
  letterbox: true,     // se adapta a cualquier pantalla sin deformarse
  crisp: true,         // pixel art nítido, sin verse borroso
  background: [24, 32, 48],
  pixelDensity: calcularDensidadDePixeles(), // ver arriba
  // ⚡ OPTIMIZACIÓN: máximo 60 cuadros por segundo. En pantallas de 120 o 144 Hz
  // no tiene caso trabajar el doble: a la vista se ve igual.
  maxFPS: 60,

  // Una COLISIÓN es cuando dos objetos se tocan, como dos carritos chocones.
  // ⚡ OPTIMIZACIÓN: "sap" revisa los objetos de izquierda a derecha.
  // Sirve porque el ajolote nada de lado a lado y choca con las paredes laterales.
  broadPhaseCollisionAlgorithm: "sap",
  // ⚡ OPTIMIZACIÓN: "box" es el más rápido, y sirve porque
  // todas nuestras áreas son rectángulos (no hay círculos).
  narrowPhaseCollisionAlgorithm: "box",
});

// Al agrandar el dibujo, que se vean píxeles nítidos (no borrosos)
k.canvas.style.imageRendering = "pixelated";

// ===== 1b. MODO LIGERO (para dispositivos lentos) =====
// "auto": el juego se mide solo; si va lento (menos de 40 cuadros por segundo)
//         apaga los adornos (rayos de luz, partículas, ondas del agua...).
// true:   siempre ligero.   false: siempre con todos los efectos.
const MODO_LIGERO = "auto";
let modoLigero = MODO_LIGERO === true;

if (MODO_LIGERO === "auto") vigilarVelocidad();
function vigilarVelocidad() {
  const MINIMO_FPS = 40;
  let anterior = performance.now();
  let suma = 0;
  let cuadros = 0;
  let vecesLento = 0;
  function medir(ahora) {
    const delta = ahora - anterior;
    anterior = ahora;
    // Ignoramos pausas largas (pestaña escondida, el juego cargando...)
    if (!document.hidden && delta < 250) {
      suma += delta;
      cuadros++;
    }
    // Cada ~3 segundos revisamos el promedio
    if (suma >= 3000) {
      const fps = (1000 * cuadros) / suma;
      vecesLento = fps < MINIMO_FPS ? vecesLento + 1 : 0;
      suma = 0;
      cuadros = 0;
      // Dos revisiones seguidas lentas = este dispositivo necesita el modo ligero
      if (vecesLento >= 2) {
        modoLigero = true;
        console.info("Axobiot: modo ligero activado (" + Math.round(fps) + " FPS).");
        return; // ya no hace falta seguir midiendo
      }
    }
    requestAnimationFrame(medir);
  }
  requestAnimationFrame(medir);
}

// ===== 1c. DESPERTAR EL AUDIO =====
// Los navegadores no dejan sonar nada hasta que el jugador toca la pantalla,
// da click o presiona una tecla: el audio empieza "dormido" (suspended).
// KAPLAY solo lo despierta para la música en streaming (loadMusic),
// NO para los sonidos normales (loadSound), así que lo despertamos nosotros.
// ⚠️ Sin esto, en una compu o celular normal NO se escucha ningún sonido.
function despertarAudio() {
  if (k.audioCtx.state !== "running") {
    k.audioCtx.resume().catch(() => {});
  }
}
// "true" = escuchamos el evento antes que nadie. Se queda siempre activo
// por si el celular vuelve a dormir el audio (por ejemplo, al recibir una llamada).
for (const evento of ["pointerdown", "pointerup", "touchend", "keydown", "click"]) {
  window.addEventListener(evento, despertarAudio, true);
}

// ===== 2. DATOS DEL JUEGO =====
// Las necesidades del ajolote viven en un objeto simple, como una libreta.
// Así no se borran al cambiar de escena.
// ⚡ OPTIMIZACIÓN: un objeto simple es más ligero que un objeto del juego.
const necesidadesIniciales = {
  alimentado: 80,  // 100 = panza llena, 0 = muy hambriento
  animo: 80,       // 100 = muy contento, 0 = muy aburrido
  manchas: 2,      // cuántas manchas de suciedad hay en el agua
  salud: 100,
};
const datosJuego = {
  ...necesidadesIniciales,
  monedas: 0,
  comprados: [],              // ids de lo que ya compraste
  sombreroPuesto: null,       // id del sombrero que trae puesto (o null)
  decoracionesPuestas: [],    // ids de las decoraciones en la pecera
  arenaPuesta: "dorada",      // color de la arena de la pecera
  aguaPuesta: "azul",         // color del agua de la pecera
  // --- Plantas de monedas ---
  // id de la planta → { nivel (1 a 3), monedas (listas para cosechar), segundos (para la siguiente) }
  plantas: {},
  // --- Secretos ---
  bufonDesbloqueado: false,   // easter egg de las cartas
  manosVistas: [],            // qué manos de cartas ya sacaste (colección)
  paginasLeidas: [],          // qué páginas del libro ya leíste
  vioFantasma: false,         // easter egg de 1 en 100,000
  // --- Monedas que caen en la pecera ---
  segundosMoneda: 0,          // segundos que llevamos esperando la siguiente moneda
  saludosParaMoneda: 0,       // saludos dados durante esta espera (máximo 3)
  monedasEnPecera: 0,         // monedas que cayeron y aún no recoges
  // --- Reloj ---
  segundosMancha: 0,          // segundos desde la última mancha
  ultimaVez: Date.now(),      // fecha y hora de la última vez que pusimos todo al día
  // --- Días y logros ---
  segundosVivo: 0,            // cuánto tiempo lleva vivo este ajolote
  recordDias: 1,              // el ajolote que más días ha vivido
  logros: [],                 // ids de los logros que ya ganaste
  comidasDadas: 0,            // cuántas veces ha comido (en total)
  comidasProbadas: [],        // qué tipos de comida ha probado
  saludosTotales: 0,
  monedasRecogidas: 0,
  mejorMinijuego: 0,          // récord de bocados en "Atrapa la comida"
  mejorLimpia: 0,             // récord de basura sacada en "Limpia el canal"
  mejorMemorama: 0,           // récord de "Memorama" (menos movimientos = mejor; 0 = sin récord)
  minijuegoPerfecto: false,   // ¿terminó el minijuego sin tocar basura?
  nivelBasura: 1,             // el siguiente nivel de "Eliminar basura" (1 a 20)
  nivelCarpas: 1,             // siguiente nivel de "Escapa de las carpas" (16 = ganaste todos)
  dificultad: "normal",       // dificultad de los minijuegos (ver DIFICULTADES)
  // --- Tu ajolote ---
  nombre: null,               // null = todavía no tiene nombre (se elige al empezar)
  color: "rosa",              // id de COLORES_AJOLOTE
  segundosBuenCuidado: 0,     // tiempo bien cuidado: con esto CRECE
  etapaVista: "larva",        // la última etapa que le mostramos al jugador
  // --- Más ajolotes en la pecera ---
  companeros: [],             // los otros ajolotes: { nombre, color, segundosBuenCuidado }
  // --- Objetivo e instrucciones ---
  misionActual: 0,            // en qué misión vas (MISIONES.length = ¡todas cumplidas!)
  partidasJugadas: 0,         // minijuegos terminados (cuenta para una misión)
  vioInstrucciones: false,    // ¿ya vio la pantalla "Cómo jugar"?
  santuarioCompleto: false,   // ¿ya cumplió el objetivo final?
  celebrarSantuario: false,   // hay que hacer la fiesta del santuario en la pecera
};

// Si el ajolote se enferma, reiniciamos sus necesidades,
// pero NO las monedas ni lo comprado (¡eso ya te lo ganaste!).
function reiniciarNecesidades() {
  Object.assign(datosJuego, necesidadesIniciales);
  datosJuego.segundosMancha = 0;
  datosJuego.segundosVivo = 0; // un ajolote nuevo empieza en el día 1
  datosJuego.segundosBuenCuidado = 0; // y empieza como larva
  datosJuego.etapaVista = "larva";
  datosJuego.nombre = null;    // al nuevo ajolote le pondrás nombre y color otra vez
  datosJuego.ultimaVez = Date.now();
  guardarPartida();
}

// ===== MÁS AJOLOTES EN LA PECERA =====
// Tu ajolote puede tener compañeros (se adoptan en la tienda).
// Máximo 4 ajolotes en total, para que la pecera no se vea amontonada.
// (En la vida real tampoco hay que llenar una pecera: necesitan espacio.)
const MAXIMO_COMPANEROS = 3;               // + el tuyo = 4 ajolotes
const PRECIOS_ADOPCION = [15, 25, 35];     // el 2.º, el 3.º y el 4.º ajolote

// ===== 2b. EL TIEMPO PASA AUNQUE NO ESTÉS =====
// Como un tamagotchi de verdad: usamos el RELOJ REAL del dispositivo.
// Las reglas están en horas reales (cámbialas para hacerlo más fácil o difícil).
const HORAS_PARA_TENER_HAMBRE = 6;     // la comida baja de 100 a 0 en 6 horas
const HORAS_PARA_ABURRIRSE = 8;        // el ánimo baja de 100 a 0 en 8 horas
const MINUTOS_ENTRE_MANCHAS = 45;      // cada 45 minutos el agua se ensucia
const MAXIMO_MANCHAS = 7;
const HORAS_PARA_ENFERMARSE = 12;      // mal cuidado, pierde toda la salud en 12 horas
const HORAS_PARA_CURARSE = 4;          // bien cuidado, recupera toda la salud en 4 horas
const MAXIMO_MONEDAS_EN_PECERA = 5;    // no se juntan más monedas sin recoger

// Tiempos de las monedas.
const MINUTOS_MONEDA_NORMAL = 15;
const MINUTOS_MONEDA_RAPIDA = 5;
const SALUDOS_PARA_ACELERAR = 3;

// ===== DIFICULTAD DE LOS MINIJUEGOS =====
// Se elige en el menú de minijuegos. Mientras más difícil, todo va más rápido
// pero ganas MÁS monedas (las monedas del juego se multiplican).
// velocidad = qué tan rápido va todo · monedas = por cuánto se multiplican
const DIFICULTADES = [
  { id: "facil",   nombre: "Fácil",   velocidad: 0.75, monedas: 1,   color: [110, 220, 120],
    descripcion: "Fácil: todo va más lento. Monedas normales (x1)." },
  { id: "normal",  nombre: "Normal",  velocidad: 1,    monedas: 1.5, color: [255, 200, 80],
    descripcion: "Normal: la velocidad de siempre. Monedas x1.5" },
  { id: "dificil", nombre: "Difícil", velocidad: 1.3,  monedas: 2,   color: [255, 110, 110],
    descripcion: "Difícil: ¡todo va más rápido! Monedas x2" },
];
function dificultadActual() {
  return DIFICULTADES.find((d) => d.id === datosJuego.dificultad) || DIFICULTADES[1];
}
// En los juegos de niveles (que ya se ponen difíciles solos) el cambio es más suave
function velocidadNiveles() {
  return 1 + (dificultadActual().velocidad - 1) * 0.6;
}
// Monedas del juego multiplicadas por la dificultad (si ganaste algo, mínimo 1)
function monedasConDificultad(monedas) {
  if (monedas <= 0) return 0;
  return Math.max(1, Math.round(monedas * dificultadActual().monedas));
}

// Minijuego "Atrapa la comida"
const SEGUNDOS_MINIJUEGO = 30;
const VIDAS_MINIJUEGO = 3;
const PUNTOS_POR_MONEDA = 10;     // cada 10 bocados atrapados = 1 moneda
const COMIDA_PARA_JUGAR = 20;     // necesita al menos esta comida para jugar
const COMIDA_QUE_GASTA_JUGAR = 10; // jugar da hambre
const ANIMO_POR_JUGAR = 25;       // jugar lo pone contento

// Minijuego "Limpia el canal"
const SEGUNDOS_LIMPIA = 30;
const VIDAS_LIMPIA = 3;
const BASURAS_POR_MONEDA = 8;     // cada 8 basuras = 1 moneda

// Minijuego "Memorama": monedas según cuántos movimientos usaste
const PAREJAS_MEMORAMA = 6;
function monedasMemorama(movimientos) {
  if (movimientos <= 10) return 3;
  if (movimientos <= 14) return 2;
  return 1;
}

// 💡 Para PROBAR rápido, cambia VELOCIDAD_DEL_TIEMPO a 60:
// así 1 minuto real = 1 hora del juego. Antes de entregar, regrésalo a 1.
const VELOCIDAD_DEL_TIEMPO = 1;

// ===== PLANTAS DE MONEDAS =====
// 4 plantas de acuario de verdad. Se compran en la tienda, se plantan en la pecera
// y dan monedas con el tiempo (aunque el juego esté cerrado). Tócalas para cosechar.
// Cada una tiene un RANGO: mientras más alto, más monedas da en cada cosecha.
// Y cada una se puede mejorar hasta el nivel 3 (crece y da más seguido).
// niveles[n]: minutos = cada cuánto da · maximo = cuántas monedas guarda · precio = lo que cuesta llegar a ese nivel
const RANGOS = {
  comun:      { nombre: "Común",      color: [176, 196, 206] },
  rara:       { nombre: "Rara",       color: [96, 176, 255] },
  epica:      { nombre: "Épica",      color: [196, 120, 255] },
  legendaria: { nombre: "Legendaria", color: [255, 196, 60] },
};
const PLANTAS = [
  { id: "musgo", nombre: "Musgo de Java", rango: "comun", x: 345, monedasPorCosecha: 1,
    niveles: [{ minutos: 20, maximo: 3, precio: 5 }, { minutos: 15, maximo: 5, precio: 8 }, { minutos: 10, maximo: 8, precio: 12 }],
    dato: "Se pega a troncos y piedras y casi no necesita luz." },
  { id: "colaZorro", nombre: "Cola de zorro", rango: "rara", x: 422, monedasPorCosecha: 2,
    niveles: [{ minutos: 25, maximo: 4, precio: 10 }, { minutos: 20, maximo: 6, precio: 15 }, { minutos: 15, maximo: 10, precio: 22 }],
    dato: "Crece muy rápido y sus hojitas finas parecen plumas." },
  { id: "anubias", nombre: "Anubias", rango: "epica", x: 268, monedasPorCosecha: 3,
    niveles: [{ minutos: 30, maximo: 6, precio: 18 }, { minutos: 25, maximo: 9, precio: 26 }, { minutos: 20, maximo: 12, precio: 36 }],
    dato: "Hojas gruesas y brillantes. Crece lento, pero es muy resistente." },
  { id: "espada", nombre: "Espada amazónica", rango: "legendaria", x: 150, monedasPorCosecha: 5,
    niveles: [{ minutos: 40, maximo: 10, precio: 30 }, { minutos: 30, maximo: 15, precio: 42 }, { minutos: 25, maximo: 25, precio: 60 }],
    dato: "Viene del río Amazonas: sus hojas largas forman una gran roseta." },
];
const NIVEL_MAXIMO_PLANTA = 3;

// ¿Cuántas plantas tienes plantadas?
function plantasPlantadas() {
  return PLANTAS.filter((planta) => datosJuego.plantas[planta.id]).length;
}

// --- Cómo se ve cada planta (dibujada con código para que se parezca a la real) ---
// Se dibuja con la base en (0, 0), creciendo hacia arriba. "escala" = qué tan grande.
// Medidas de cada planta (en escala 1): para la zona que se toca y las monedas.
const MEDIDAS_PLANTA = {
  musgo:     { alto: 24, ancho: 50 },
  colaZorro: { alto: 82, ancho: 44 },
  anubias:   { alto: 40, ancho: 50 },
  espada:    { alto: 78, ancho: 74 },
};
const COLORES_PLANTA = {
  espada1: k.rgb(58, 148, 66), espada2: k.rgb(92, 184, 86), espadaVena: k.rgb(176, 230, 156), peciolo: k.rgb(76, 140, 62),
  zorro1: k.rgb(96, 190, 70), zorro2: k.rgb(136, 216, 98), zorroTallo: k.rgb(66, 134, 58),
  anubias1: k.rgb(30, 96, 48), anubias2: k.rgb(44, 120, 60), anubiasVena: k.rgb(96, 160, 100), anubiasBrillo: k.rgb(150, 200, 150),
  rizoma: k.rgb(92, 104, 58), roca: k.rgb(108, 110, 120), rocaClara: k.rgb(140, 142, 152),
  madera: k.rgb(106, 72, 42), maderaClara: k.rgb(138, 96, 58),
  musgo: [k.rgb(38, 94, 40), k.rgb(56, 118, 50), k.rgb(76, 140, 60), k.rgb(102, 162, 74)],
};
const posPlantaA = k.vec2(0, 0);
const posPlantaB = k.vec2(0, 0);

// Un número "al azar" que siempre es el mismo para el mismo i (así el musgo no cambia de forma)
function azarDe(i) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Hoja ovalada que sale de (x, y) con un ángulo (0 = hacia arriba, en grados)
function dibujarHoja(x, y, angulo, largo, ancho, color, colorVena) {
  k.pushTransform();
  k.pushTranslate(k.vec2(x, y));
  k.pushRotate(angulo);
  posPlantaA.x = 0;
  posPlantaA.y = -largo / 2;
  k.drawEllipse({ pos: posPlantaA, radiusX: ancho / 2, radiusY: largo / 2, color });
  if (colorVena) {
    posPlantaA.y = -largo * 0.08;
    posPlantaB.x = 0;
    posPlantaB.y = -largo * 0.92;
    k.drawLine({ p1: posPlantaA, p2: posPlantaB, width: 1, color: colorVena, opacity: 0.85 });
  }
  k.popTransform();
}

function linea(x1, y1, x2, y2, ancho, color) {
  posPlantaA.x = x1; posPlantaA.y = y1;
  posPlantaB.x = x2; posPlantaB.y = y2;
  k.drawLine({ p1: posPlantaA, p2: posPlantaB, width: ancho, color });
}

function dibujarPlanta(id, escala, t) {
  const c = COLORES_PLANTA;
  if (id === "espada") {
    // ESPADA AMAZÓNICA: roseta de hojas largas en forma de lanza, con tallitos (pecíolos)
    // que salen todos del centro y se abren como abanico.
    const hojas = 9;
    for (let i = 0; i < hojas; i++) {
      const lado = i / (hojas - 1) - 0.5;                // -0.5 (izquierda) a 0.5 (derecha)
      const angulo = lado * 130 + Math.sin(t * 1.1 + i) * 3;
      const largoTallo = (14 + (1 - Math.abs(lado) * 1.4) * 16) * escala;
      const rad = angulo * Math.PI / 180;
      const fx = Math.sin(rad) * largoTallo;
      const fy = -Math.cos(rad) * largoTallo;
      linea(0, 0, fx, fy, 1.6, c.peciolo);
      const largoHoja = (30 + (1 - Math.abs(lado) * 1.2) * 22) * escala;
      dibujarHoja(fx, fy, angulo, largoHoja, 9 * escala, i % 2 ? c.espada1 : c.espada2, c.espadaVena);
    }
  } else if (id === "colaZorro") {
    // COLA DE ZORRO: tallos altos y delgados llenos de hojitas finas como agujas,
    // en "pisos" alrededor del tallo: se ve como un plumero esponjado.
    const tallos = 4;
    const paso = modoLigero ? 7 : 4.5;
    for (let n = 0; n < tallos; n++) {
      const baseX = (n - (tallos - 1) / 2) * 9 * escala;
      const alto = (62 + azarDe(n + 3) * 22) * escala;
      const curva = Math.sin(t * 1.3 + n * 1.7) * 6 * escala;
      let antX = baseX;
      let antY = 0;
      for (let y = 0; y <= alto; y += paso) {
        const avance = y / alto;
        const x = baseX + curva * avance * avance;
        linea(antX, -antY, x, -y, 1.4, c.zorroTallo);
        antX = x;
        antY = y;
        if (y < 6) continue;
        const aguja = (8 - avance * 4) * escala;      // más cortas hacia la punta
        const color = (Math.floor(y / paso) + n) % 2 ? c.zorro1 : c.zorro2;
        linea(x, -y, x - aguja, -y - aguja * 0.35, 1, color);
        linea(x, -y, x + aguja, -y - aguja * 0.35, 1, color);
        linea(x, -y, x - aguja * 0.6, -y - aguja * 0.8, 1, color);
        linea(x, -y, x + aguja * 0.6, -y - aguja * 0.8, 1, color);
      }
    }
  } else if (id === "anubias") {
    // ANUBIAS: amarrada a una piedra; un rizoma (tallo grueso acostado) del que salen
    // hojas anchas, gruesas, verde oscuro y brillantes.
    posPlantaA.x = 0; posPlantaA.y = -6 * escala;
    k.drawEllipse({ pos: posPlantaA, radiusX: 22 * escala, radiusY: 8 * escala, color: c.roca });
    posPlantaA.x = -6 * escala; posPlantaA.y = -9 * escala;
    k.drawEllipse({ pos: posPlantaA, radiusX: 9 * escala, radiusY: 3 * escala, color: c.rocaClara });
    linea(-16 * escala, -12 * escala, 16 * escala, -11 * escala, 4 * escala, c.rizoma);
    const hojas = 6;
    for (let i = 0; i < hojas; i++) {
      const lado = i / (hojas - 1) - 0.5;
      const x = lado * 28 * escala;
      const angulo = lado * 110 + Math.sin(t * 0.9 + i * 1.3) * 2;
      const rad = angulo * Math.PI / 180;
      const largoTallo = 6 * escala;
      const fx = x + Math.sin(rad) * largoTallo;
      const fy = -12 * escala - Math.cos(rad) * largoTallo;
      linea(x, -12 * escala, fx, fy, 1.6, c.rizoma);
      const largo = (22 + (1 - Math.abs(lado)) * 6) * escala;
      dibujarHoja(fx, fy, angulo, largo, 14 * escala, i % 2 ? c.anubias1 : c.anubias2, c.anubiasVena);
      // brillo de la hoja (son cerosas)
      dibujarHoja(fx + Math.sin(rad) * largo * 0.35, fy - Math.cos(rad) * largo * 0.35, angulo - 8, largo * 0.35, 3 * escala, c.anubiasBrillo, null);
    }
  } else {
    // MUSGO DE JAVA: un pedazo de tronco cubierto de musgo: muchas hojitas diminutas
    // que forman "nubes" esponjosas, con hilitos que flotan.
    posPlantaA.x = -24 * escala; posPlantaA.y = -9 * escala;
    k.drawRect({ pos: posPlantaA, width: 48 * escala, height: 9 * escala, radius: 4 * escala, color: c.madera });
    posPlantaA.x = -18 * escala; posPlantaA.y = -7 * escala;
    k.drawRect({ pos: posPlantaA, width: 30 * escala, height: 2 * escala, color: c.maderaClara });
    const puntos = modoLigero ? 50 : 110;
    for (let i = 0; i < puntos; i++) {
      const x = (azarDe(i) - 0.5) * 50 * escala;
      const montana = 1 - Math.abs(x / (25 * escala)); // más alto en medio
      const y = -8 * escala - azarDe(i + 500) * (6 + montana * 14) * escala;
      const tam = (1.5 + azarDe(i + 900) * 2) * escala;
      posPlantaA.x = x + Math.sin(t * 1.5 + i) * 0.6;
      posPlantaA.y = y;
      k.drawRect({ pos: posPlantaA, width: tam, height: tam, color: c.musgo[i % 4] });
    }
    for (let i = 0; i < 5; i++) {
      const x = (azarDe(i + 40) - 0.5) * 40 * escala;
      const y = -18 * escala;
      linea(x, y, x + Math.sin(t * 1.2 + i) * 4, y - (6 + azarDe(i + 60) * 6) * escala, 1, c.musgo[2]);
    }
  }
}

// ===== COLORES DE LA PECERA (se compran en la tienda) =====
const ARENAS = {
  dorada:    { arena: [222, 196, 140], oscura: [196, 168, 112], clara: [240, 222, 178] },
  blanca:    { arena: [236, 233, 224], oscura: [206, 202, 192], clara: [252, 252, 246] },
  volcanica: { arena: [62, 58, 68],    oscura: [40, 37, 46],    clara: [96, 92, 104] },
  rosa:      { arena: [240, 188, 200], oscura: [214, 158, 172], clara: [252, 216, 224] },
};
const AGUAS = {
  azul:       { arriba: [95, 180, 220],  abajo: [38, 108, 165] },
  turquesa:   { arriba: [90, 214, 210],  abajo: [26, 128, 140] },
  xochimilco: { arriba: [112, 172, 122], abajo: [38, 94, 70] },
  morada:     { arriba: [156, 136, 224], abajo: [58, 42, 128] },
};

// ¿Cuántos segundos hay que esperar para la siguiente moneda?
function segundosDeEspera() {
  const minutos = datosJuego.saludosParaMoneda >= SALUDOS_PARA_ACELERAR
    ? MINUTOS_MONEDA_RAPIDA
    : MINUTOS_MONEDA_NORMAL;
  return minutos * 60;
}

// Avanza el mundo del ajolote "segundos" hacia adelante.
// Es la MISMA regla si estás mirando o si el dispositivo estuvo apagado.
function simular(segundos) {
  const horas = segundos / 3600;
  datosJuego.segundosVivo += segundos;
  // Con más ajolotes en la pecera, la comida se acaba un poco más rápido
  const hambre = 1 + 0.2 * datosJuego.companeros.length;
  datosJuego.alimentado = Math.max(0, datosJuego.alimentado - horas * 100 * hambre / HORAS_PARA_TENER_HAMBRE);
  datosJuego.animo = Math.max(0, datosJuego.animo - horas * 100 / HORAS_PARA_ABURRIRSE);

  // El agua se ensucia poco a poco
  datosJuego.segundosMancha += segundos;
  while (datosJuego.segundosMancha >= MINUTOS_ENTRE_MANCHAS * 60) {
    datosJuego.segundosMancha -= MINUTOS_ENTRE_MANCHAS * 60;
    datosJuego.manchas = Math.min(MAXIMO_MANCHAS, datosJuego.manchas + 1);
  }

  // Las plantas dan monedas (aunque el juego esté cerrado)
  for (const planta of PLANTAS) {
    const mia = datosJuego.plantas[planta.id];
    if (!mia) continue;
    const nivel = planta.niveles[mia.nivel - 1];
    if (mia.monedas >= nivel.maximo) {
      mia.segundos = 0; // llena: espera a que la cosechen
      continue;
    }
    mia.segundos += segundos;
    while (mia.segundos >= nivel.minutos * 60 && mia.monedas < nivel.maximo) {
      mia.segundos -= nivel.minutos * 60;
      mia.monedas = Math.min(nivel.maximo, mia.monedas + planta.monedasPorCosecha);
    }
  }

  // Caen monedas
  datosJuego.segundosMoneda += segundos;
  while (datosJuego.segundosMoneda >= segundosDeEspera()) {
    datosJuego.segundosMoneda -= segundosDeEspera();
    datosJuego.saludosParaMoneda = 0;
    datosJuego.monedasEnPecera = Math.min(MAXIMO_MONEDAS_EN_PECERA, datosJuego.monedasEnPecera + 1);
  }

  // Si está mal cuidado pierde salud; si está bien, se recupera
  const limpieza = calcularLimpieza();
  if (datosJuego.alimentado <= 0 || limpieza < 30) {
    datosJuego.salud -= horas * 100 / HORAS_PARA_ENFERMARSE;
  } else if (datosJuego.alimentado > 50 && limpieza > 60) {
    datosJuego.salud += horas * 100 / HORAS_PARA_CURARSE;
  }
  datosJuego.salud = Math.max(0, Math.min(100, datosJuego.salud));

  // CRECER: solo cuenta el tiempo en que está bien cuidado
  if (datosJuego.alimentado >= 30 && limpieza >= 55 && datosJuego.animo >= 30) {
    datosJuego.segundosBuenCuidado += segundos;
    // Los compañeros viven en la misma agua: también crecen
    for (const companero of datosJuego.companeros) companero.segundosBuenCuidado += segundos;
  }
}

// ===== 2c. CRECIMIENTO =====
// Los ajolotes nacen como larvas chiquitas (casi sin patas)
// y van creciendo. Aquí crece con los DÍAS BIEN CUIDADO.
const DIAS_PARA_JOVEN = 1;
const DIAS_PARA_ADULTO = 3;
// forma = qué dibujo usa; escala = qué tan grande se ve;
// sombrero y boca = dónde quedan (en píxeles del dibujo).
const ETAPAS = {
  larva:  { nombre: "Larva",  forma: "larva",  escala: 3, sombrero: [2, -2], boca: [5.5, 0.7] },
  joven:  { nombre: "Joven",  forma: "adulto", escala: 2.3, sombrero: [4, -3], boca: [7.3, 1.3] },
  adulto: { nombre: "Adulto", forma: "adulto", escala: 3,   sombrero: [4, -3], boca: [7.3, 1.3] },
};

// ¿En qué etapa va un ajolote que lleva "segundos" bien cuidado?
function etapaDe(segundos) {
  const dias = segundos / 86400;
  if (dias >= DIAS_PARA_ADULTO) return "adulto";
  if (dias >= DIAS_PARA_JOVEN) return "joven";
  return "larva";
}

// La etapa de TU ajolote (el principal)
function etapaActual() {
  return etapaDe(datosJuego.segundosBuenCuidado);
}

// ¿Cuántas horas de buen cuidado le faltan para crecer? (null si ya es adulto)
function horasParaCrecer() {
  const etapa = etapaActual();
  if (etapa === "adulto") return null;
  const meta = (etapa === "larva" ? DIAS_PARA_JOVEN : DIAS_PARA_ADULTO) * 86400;
  return Math.ceil((meta - datosJuego.segundosBuenCuidado) / 3600);
}

// ===== 2d. DÍA Y NOCHE =====
// La pecera sigue la hora REAL del dispositivo: de noche se oscurece,
// entra luz de luna y brilla el plancton.
// Dato real: los ajolotes son más activos de noche (y prefieren poca luz).
// 💡 Para PROBAR: pon una hora en HORA_DE_PRUEBA (22 = noche, 18.5 = atardecer).
//    Antes de entregar, regrésalo a null.
const HORA_DE_PRUEBA = null;

function horaDelDia() {
  if (HORA_DE_PRUEBA !== null) return HORA_DE_PRUEBA;
  const ahora = new Date();
  return ahora.getHours() + ahora.getMinutes() / 60;
}

// 0 = pleno día, 1 = noche cerrada (y entre medio al atardecer y al amanecer)
function factorNoche() {
  const h = horaDelDia();
  if (h >= 7 && h < 18) return 0;
  if (h >= 18 && h < 20) return (h - 18) / 2;   // atardece
  if (h >= 5 && h < 7) return 1 - (h - 5) / 2;  // amanece
  return 1;
}

// Qué tan "naranja" está el cielo (atardecer y amanecer)
function factorAtardecer() {
  const h = horaDelDia();
  const cercania = (centro, ancho) => Math.max(0, 1 - Math.abs(h - centro) / ancho);
  return Math.max(cercania(18.7, 1.4), cercania(6, 1.2));
}

// El nombre del sprite según su color y su etapa. Ej: "ajolote-dorado-larva"
function spriteAjolote(color = datosJuego.color, etapa = etapaActual()) {
  return "ajolote-" + color + "-" + ETAPAS[etapa].forma;
}

// El nombre de tu ajolote (o "Tu ajolote" si todavía no tiene)
function nombreAjolote() {
  return datosJuego.nombre || "Tu ajolote";
}

// Mira el reloj real y aplica todo el tiempo que pasó desde la última vez.
// Si el dispositivo estuvo apagado 5 horas, aquí pasan esas 5 horas de golpe.
// Devuelve cuántos segundos pasaron.
function ponerAlDia() {
  const ahora = Date.now();
  let pendientes = (ahora - datosJuego.ultimaVez) / 1000 * VELOCIDAD_DEL_TIEMPO;
  datosJuego.ultimaVez = ahora;
  if (pendientes <= 0 || datosJuego.salud <= 0) return 0; // reloj atrasado o ya enfermo
  const total = pendientes;
  // Lo hacemos en pasitos de 1 minuto, para que el orden de las cosas sea correcto
  // (por ejemplo: primero se acaba la comida, DESPUÉS empieza a perder salud).
  while (pendientes > 0 && datosJuego.salud > 0) {
    const paso = Math.min(60, pendientes);
    simular(paso);
    pendientes -= paso;
  }
  return total;
}

// --- Guardar y cargar la partida ---
// localStorage es una "cajita" del navegador que NO se borra al cerrar el juego
// ni al apagar el dispositivo. Guardamos datosJuego como texto (JSON).
const CLAVE_GUARDADO = "axobiot-partida";

function guardarPartida() {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(datosJuego));
  } catch (error) {
    // Si el navegador no deja guardar, el juego sigue funcionando igual
  }
}

function cargarPartida() {
  try {
    const texto = localStorage.getItem(CLAVE_GUARDADO);
    if (!texto) return;
    const guardado = JSON.parse(texto);
    // Partidas de antes de que existiera el crecimiento:
    // contamos todo su tiempo de vida para que no vuelva a ser larva.
    if (!("segundosBuenCuidado" in guardado)) {
      guardado.segundosBuenCuidado = guardado.segundosVivo || 0;
      guardado.etapaVista = null; // se calcula abajo
    }
    // Partidas con el árbol de monedas de antes: se vuelve Musgo de Java del nivel parecido
    if (!guardado.plantas && guardado.arbolNivel > 0) {
      const nivel = Math.min(NIVEL_MAXIMO_PLANTA, Math.ceil(guardado.arbolNivel * 3 / 5));
      guardado.plantas = { musgo: { nivel, monedas: Math.min(guardado.monedasArbol || 0, PLANTAS[0].niveles[nivel - 1].maximo), segundos: 0 } };
    }
    Object.assign(datosJuego, guardado);
    if (!datosJuego.etapaVista) datosJuego.etapaVista = etapaActual();
  } catch (error) {
    // Partida dañada o sin permiso: empezamos de nuevo
  }
}

// ¿En qué día de vida va el ajolote? (empieza en el día 1)
function diasVivo() {
  return Math.floor(datosJuego.segundosVivo / 86400) + 1;
}

// Convierte segundos en texto: 12000 → "3 h 20 min"
function formatoAusencia(segundos) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  return (horas > 0 ? horas + " h " : "") + minutos + " min";
}

// Al abrir el juego: cargamos y aplicamos el tiempo que estuvimos fuera
cargarPartida();
const segundosFuera = ponerAlDia();
guardarPartida();

// Cada segundo ponemos todo al día y guardamos, en cualquier escena.
// setInterval es un reloj del navegador, independiente de KAPLAY.
// ⚡ OPTIMIZACIÓN: guardamos cada 5 segundos (no cada segundo): menos escrituras
// en la memoria del dispositivo. Igual se guarda al cerrar y al comprar/jugar.
let segundosSinGuardar = 0;
setInterval(() => {
  ponerAlDia();
  revisarLogros();
  revisarMisiones();
  segundosSinGuardar++;
  if (segundosSinGuardar >= 5) {
    segundosSinGuardar = 0;
    guardarPartida();
  }
}, 1000);
// Si apagan la pantalla o cierran el juego, guardamos justo antes
document.addEventListener("visibilitychange", guardarPartida);
window.addEventListener("pagehide", guardarPartida);

// Convierte segundos en texto de reloj: 125 → "2:05"
function formatoReloj(segundos) {
  const total = Math.max(0, Math.ceil(segundos));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  return minutos + ":" + (resto < 10 ? "0" : "") + resto;
}

// La limpieza depende de cuántas manchas hay
function calcularLimpieza() {
  return Math.max(0, 100 - datosJuego.manchas * 15);
}

// Medidas de la pecera
const PECERA = { izq: 20, der: ANCHO_JUEGO - 20, arriba: 64, abajo: 300 };
const ARENA_Y = 280;

// Revisa si un punto (como el mouse) está dentro de la pecera
function estaEnPecera(punto) {
  return punto.x > PECERA.izq && punto.x < PECERA.der &&
         punto.y > PECERA.arriba && punto.y < PECERA.abajo;
}

// ===== 3. CATÁLOGO DE LA TIENDA =====
// Cada artículo es una "ficha" con sus datos.
// Para agregar uno nuevo: dibuja su sprite (sección 4) y agrega su ficha aquí.
// tipo: "sombrero" (uno a la vez), "decoracion" (varias), "arena" y "agua" (uno a la vez).
// precio 0 = ya lo tienes desde el principio. "secreto: true" = no sale en la tienda
// hasta que lo desbloqueas.
const ARTICULOS = [
  // Sombreros
  { id: "fiesta",   nombre: "Gorro fiesta",  tipo: "sombrero",   precio: 2 },
  { id: "mono",     nombre: "Moño",          tipo: "sombrero",   precio: 2 },
  { id: "gorra",    nombre: "Gorra",         tipo: "sombrero",   precio: 3 },
  { id: "copa",     nombre: "Sombrero copa", tipo: "sombrero",   precio: 3 },
  { id: "flores",   nombre: "Corona flores", tipo: "sombrero",   precio: 4 },
  { id: "corona",   nombre: "Corona",        tipo: "sombrero",   precio: 5 },
  { id: "charro",   nombre: "Sombrero",      tipo: "sombrero",   precio: 6 },
  { id: "bufon",    nombre: "Gorro bufón",   tipo: "sombrero",   precio: 0, secreto: true },
  // Decoraciones (x = dónde va en la pecera)
  { id: "piedraLuna", nombre: "Piedra luna", tipo: "decoracion", precio: 2, x: 42 * ESTIRAR_X },
  { id: "concha",   nombre: "Concha",        tipo: "decoracion", precio: 2, x: 205 * ESTIRAR_X },
  { id: "tronco",   nombre: "Tronco",        tipo: "decoracion", precio: 2, x: 300 * ESTIRAR_X },
  { id: "coral",    nombre: "Coral",         tipo: "decoracion", precio: 3, x: 250 * ESTIRAR_X },
  { id: "cofre",    nombre: "Cofre",         tipo: "decoracion", precio: 3, x: 400 * ESTIRAR_X },
  { id: "ancla",    nombre: "Ancla",         tipo: "decoracion", precio: 4, x: 355 * ESTIRAR_X },
  { id: "castillo", nombre: "Castillo",      tipo: "decoracion", precio: 5, x: 105 * ESTIRAR_X },
  { id: "baraja",   nombre: "Baraja",        tipo: "decoracion", precio: 0, x: 428 * ESTIRAR_X, secreto: true },
  { id: "trofeoSantuario", nombre: "Trofeo santuario", tipo: "decoracion", precio: 0, x: 182 * ESTIRAR_X, secreto: true },
  // Arena
  { id: "dorada",    nombre: "Arena dorada",    tipo: "arena", precio: 0 },
  { id: "blanca",    nombre: "Arena blanca",    tipo: "arena", precio: 3 },
  { id: "rosa",      nombre: "Arena rosa",      tipo: "arena", precio: 4 },
  { id: "volcanica", nombre: "Arena volcánica", tipo: "arena", precio: 5 },
  // Agua
  { id: "azul",       nombre: "Agua azul",       tipo: "agua", precio: 0 },
  { id: "turquesa",   nombre: "Agua turquesa",   tipo: "agua", precio: 4 },
  { id: "xochimilco", nombre: "Agua Xochimilco", tipo: "agua", precio: 5 },
  { id: "morada",     nombre: "Agua morada",     tipo: "agua", precio: 6 },
];

// ¿Ya es tuyo? (lo compraste, o es gratis desde el principio)
function loTienes(articulo) {
  return articulo.precio === 0 || datosJuego.comprados.includes(articulo.id);
}

// ===== 4. SPRITES HECHOS CON CÓDIGO =====
// Cada letra es un píxel de color, como un dibujo en papel cuadriculado.
// El punto "." es transparente. Puedes editar las letras para cambiar el dibujo.
const PALETA = {
  P: "#ffadc6", // rosa (cuerpo)
  L: "#ffd6e2", // rosa clarito (panza)
  R: "#e0507f", // rosa fuerte (branquias y mejillas)
  K: "#2b1d2b", // negro (ojos, boca, puerta)
  W: "#ffffff", // blanco (brillos)
  A: "#7fd4ff", // azul claro (lágrima, gema)
  Z: "#e5383b", // rojo (gusano de sangre, gema, bandera)
  Y: "#ffe66d", // amarillo
  G: "#52b788", // verde (hojas)
  M: "#7f4f24", // café oscuro
  C: "#d4a373", // café claro
  I: "#e9c46a", // madera clarita
  D: "#5a6b3a", // verde sucio (mancha)
  E: "#8a9a5b", // verde sucio claro
  H: "#ff5c8a", // corazón
  O: "#ffd23f", // oro
  Q: "#e09f1f", // oro oscuro
  S: "#b8c0c8", // gris metal
  T: "#d62828", // rojo (banda del sombrero)
  B: "#4cc9f0", // azul gorro
  N: "#222222", // negro sombrero
  X: "#8d99ae", // piedra
  J: "#5c677d", // piedra oscura
  F: "#d98b8b", // lombriz
  U: "#a0525a", // anillos de la lombriz
  V: "#ff9a5c", // artemia (camarón pequeñito)
};

// Convierte el dibujo de letras en una imagen.
// "cuadros" es una lista de dibujos; se ponen uno junto a otro
// para hacer una animación (como las hojas de un folioscopio).
// "paleta" permite pintar el MISMO dibujo con otros colores
// (así hacemos los ajolotes de colores sin dibujarlos otra vez).
function crearImagenPixel(cuadros, paleta = PALETA) {
  const alto = cuadros[0].length;
  const ancho = Math.max(...cuadros[0].map((fila) => fila.length));
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho * cuadros.length;
  lienzo.height = alto;
  const pincel = lienzo.getContext("2d");

  cuadros.forEach((cuadro, numero) => {
    cuadro.forEach((fila, y) => {
      for (let x = 0; x < fila.length; x++) {
        const color = paleta[fila[x]];
        if (color) {
          pincel.fillStyle = color;
          pincel.fillRect(numero * ancho + x, y, 1, 1);
        }
      }
    });
  });
  return lienzo.toDataURL();
}

// --- Ajolote: 4 cuadros (nadar 1, nadar 2, feliz, triste) ---
const ajoloteNadar1 = [
  "...........R.R.R....",
  "............RRR.....",
  "..........PPPPPPPP..",
  ".........PPPPPPPPPP.",
  ".........PPPPPPKWPP.",
  "PP.......PPPPPPKKPPP",
  "PPP.PPPPPPPPPPPPPPPP",
  ".PPPPPPPPPPPPPPPPKKP",
  "..PPLLLLLLLLPPPPPPP.",
  "...PPPPPPPPPPPPPPPP.",
  "....PP..PP..RRR.....",
  "....P...P..R.R.R....",
];
const ajoloteNadar2 = [
  "...........R.R.R....",
  "............RRR.....",
  "..........PPPPPPPP..",
  ".........PPPPPPPPPP.",
  ".........PPPPPPKWPP.",
  ".........PPPPPPKKPPP",
  ".PP.PPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPKKP",
  "PP.PLLLLLLLLPPPPPPP.",
  "...PPPPPPPPPPPPPPPP.",
  ".....PP..PP.RRR.....",
  ".....P...P.R.R.R....",
];
const ajoloteFeliz = [
  "...........R.R.R....",
  "............RRR.....",
  "..........PPPPPPPP..",
  ".........PPPPPPPPPP.",
  ".........PPPPPPKPPP.",
  "PP.......PPPPPKPKPPP",
  "PPP.PPPPPPPPPRRPPPPP",
  ".PPPPPPPPPPPPPPPKKKP",
  "..PPLLLLLLLLPPPPPPP.",
  "...PPPPPPPPPPPPPPPP.",
  "....PP..PP..RRR.....",
  "....P...P..R.R.R....",
];
const ajoloteTriste = [
  "...........R.R.R....",
  "............RRR.....",
  "..........PPPPPPPP..",
  ".........PPPPPPPPPP.",
  ".........PPPPPPKWPP.",
  "PP.......PPPPPPKKPPP",
  "PPP.PPPPPPPPPPPAPPPP",
  ".PPPPPPPPPPPPPPPPPKP",
  "..PPLLLLLLLLPPPPPKP.",
  "...PPPPPPPPPPPPPPPP.",
  "....PP..PP..RRR.....",
  "....P...P..R.R.R....",
];

// --- Comida ---
// Los ajolotes son CARNÍVOROS: no comen fruta.
// Se tragan entera su comida porque sus dientes no sirven para masticar.
// Lombriz de tierra: la mejor comida para un ajolote.
const dibujoLombriz = [
  "..FFUF.......",
  ".FFFFFF......",
  "FF....FF...FF",
  "F......FUFFFF",
  "........FFF..",
];
// Gusano de sangre: una larva roja de mosquito.
const dibujoGusanoSangre = [
  "ZZ...........",
  ".TZZ.....ZZ..",
  "...ZZT.TZZ.ZZ",
  ".....ZZZ.....",
];
// Artemia: un camarón chiquitito de agua salada.
const dibujoArtemia = [
  "....VV...",
  "K.VVVVV..",
  ".VVVWVVVV",
  "..VVVVV.V",
  "...V.V.V.",
];

// --- Suciedad ---
const dibujoMancha = [
  "..DDD...",
  ".DEEDD..",
  "DDEDDDD.",
  "DDDDDEDD",
  ".DDEDDDD",
  "..DDDDD.",
  "...DD...",
];

// --- Corazón y moneda ---
const dibujoCorazon = [
  ".HH.HH.",
  "HHHHHHH",
  "HHHHHHH",
  ".HHHHH.",
  "..HHH..",
  "...H...",
];
const dibujoMoneda = [
  "..QQQQ..",
  ".QOOOOQ.",
  "QOWOOOOQ",
  "QOWOQOOQ",
  "QOOOQOOQ",
  "QOOOOOOQ",
  ".QOOOOQ.",
  "..QQQQ..",
];

// --- Sombreros ---
const dibujoFiesta = [
  "...H...",
  "..HHH..",
  "...B...",
  "..BYB..",
  "..BBB..",
  ".BYBBB.",
  ".BBBYB.",
  "BYBBBBB",
  "BBBBBYB",
];
const dibujoCopa = [
  "..NNNNNN..",
  "..NNNNNN..",
  "..NNNNNN..",
  "..NNNNNN..",
  "..TTTTTT..",
  "NNNNNNNNNN",
];
const dibujoCorona = [
  "O...O...O",
  "OO.OOO.OO",
  "OOOOOOOOO",
  "OZOOAOOZO",
  "OOOOOOOOO",
  "QQQQQQQQQ",
];

// --- Basura (para el minijuego) ---
// En Xochimilco, donde viven los ajolotes, la basura en el agua
// es uno de sus peores enemigos.
const dibujoBasura = [
  ".S...S.",
  ".S...S.",
  "SSSSSSS",
  "SWSSSSS",
  "SWSSSJS",
  "SSSSJSS",
  "SSSSSSS",
  ".SSSSS.",
];

// --- Migajas (partículas al comer) ---
// Es blanca para poder pintarla del color de cada comida.
const dibujoMiga = [
  "WW",
  "WW",
];

// --- Trofeo (logros) ---
const dibujoTrofeo = [
  "OOOOOOOOO",
  "QOOWOOOOQ",
  "Q.OWOOO.Q",
  ".QOOOOOQ.",
  "...OOO...",
  "....O....",
  "...OOO...",
  "..QQQQQ..",
];

// --- Estrella (calificación de los minijuegos) ---
const dibujoEstrella = [
  "....O....",
  "...OOO...",
  "OOOOWOOOO",
  ".OOOOOOO.",
  "..OOOOO..",
  ".OOOQOOO.",
  ".OQ...QO.",
  "Q.......Q",
];

// --- Trajinera: las lanchas de colores de Xochimilco ---
const dibujoTrajinera = [
  "..ZZZZYYYYBBBBGGGGHHHH..",
  "..Z..................H..",
  "..Z..................H..",
  "MMMMMMMMMMMMMMMMMMMMMMMM",
  ".MCCCCCCCCCCCCCCCCCCCCM.",
  "..MMMMMMMMMMMMMMMMMMMM..",
];

// --- Sombreros nuevos ---
const dibujoMono = [
  "HH...HH",
  "HHH.HHH",
  ".HHRHH.",
  "HHH.HHH",
  "HH...HH",
];
const dibujoGorra = [
  "...BBBB....",
  "..BBBBBB...",
  "..BBWBBB...",
  "..BBBBBBBBB",
];
const dibujoCharro = [
  "....MMM....",
  "...MCCCM...",
  "...MYYYM...",
  ".MMMMMMMMM.",
  "MCCCCCCCCCM",
  ".MMMMMMMMM.",
];
const dibujoFlores = [
  "H.Y.H.Y.H",
  "HGYGHGYGH",
  ".GGGGGGG.",
];
// Gorro de bufón: SECRETO (se gana con el easter egg de las cartas)
const dibujoBufon = [
  "O...O...O",
  "Z...Y...B",
  "ZZ.YYY.BB",
  ".ZZYYYBB.",
  ".ZZZYBBB.",
  "OOOOOOOOO",
];

// --- Palos de la baraja (para el easter egg de cartas) ---
const dibujoCorazonCarta = [
  ".ZZ.ZZ.",
  "ZZZZZZZ",
  "ZZZZZZZ",
  ".ZZZZZ.",
  "..ZZZ..",
  "...Z...",
];
const dibujoDiamante = [
  "...Z...",
  "..ZZZ..",
  ".ZZZZZ.",
  "ZZZZZZZ",
  ".ZZZZZ.",
  "..ZZZ..",
  "...Z...",
];
const dibujoTrebol = [
  "..KKK..",
  "..KKK..",
  "KKKKKKK",
  "KKKKKKK",
  "...K...",
  "..KKK..",
];
const dibujoPica = [
  "...K...",
  "..KKK..",
  ".KKKKK.",
  "KKKKKKK",
  "...K...",
  "..KKK..",
];
// Baraja: decoración SECRETA (sale si sacas Póker o mejor)
const dibujoBaraja = [
  "..WWWWWW.",
  ".WWWWWWZW",
  "WWWWWWWWW",
  "WZWWWWWWW",
  "WWWWWWWWW",
  "WWWWWZWWW",
  "SSSSSSSSS",
];
// Libro (botón del libro de datos y leyendas)
const dibujoLibro = [
  "MMMMMMMMW",
  "MCCCCCCMW",
  "MCYYYYCMW",
  "MCCCCCCMW",
  "MCYYYYCMW",
  "MCCCCCCMW",
  "MMMMMMMMW",
];

// --- Carpa (para "Escapa de las carpas"): 2 cuadros, mueve la cola ---
// La carpa NO es de Xochimilco: la trajeron de otro lado y se come
// los huevos y las crías de los ajolotes.
const dibujoCarpa1 = [
  "..........MMMMMM......",
  "........MMCCCCCCMM....",
  "MM....MMCCCICCCCCCMM..",
  "MCM.MMCCCCCICCCCKWCCM.",
  "MCCMCCCCCCCCICCCKKCCCM",
  "MCCMCCCCCCCCICCCCCCCKM",
  "MCM.MMCCCCCICCCCCCCCM.",
  "MM....MMCCCCCCCCCMMM..",
  "........MMCCCCCMM.M...",
  "..........MMMMM..M....",
];
const dibujoCarpa2 = [
  "..........MMMMMM......",
  "........MMCCCCCCMM....",
  "......MMCCCICCCCCCMM..",
  ".MM.MMCCCCCICCCCKWCCM.",
  "MCCMCCCCCCCCICCCKKCCCM",
  "MCCMCCCCCCCCICCCCCCCKM",
  ".MM.MMCCCCCICCCCCCCCM.",
  "......MMCCCCCCCCCMMM..",
  "........MMCCCCCMM..M..",
  "..........MMMMM...M...",
];
// --- Basura del canal (3 cuadros): llanta, lata y botella ---
const dibujoLlanta = [
  "...NNNN...",
  ".NNJJJJNN.",
  ".NJJ..JJN.",
  "NJJ....JJN",
  "NJ......JN",
  "NJ......JN",
  "NJJ....JJN",
  ".NJJ..JJN.",
  ".NNJJJJNN.",
  "...NNNN...",
];
const dibujoLata = [
  "..........",
  "..........",
  "SSSSSSSSS.",
  "STTTTTTTSS",
  "STWTTYTTSS",
  "STTTTYTTSS",
  "STTTTTTTSS",
  "SSSSSSSSS.",
  "..........",
  "..........",
];
const dibujoBotella = [
  "..........",
  "..........",
  "..AAAAAA..",
  ".AWAAAAAAS",
  "AAWAAAAAAS",
  "AAAAAAAAAS",
  ".AAAAAAAAS",
  "..AAAAAA..",
  "..........",
  "..........",
];

// --- Decoraciones nuevas ---
const dibujoConcha = [
  "...LLL...",
  "..LHLHL..",
  ".LHLHLHL.",
  "LHLHLHLHL",
  "LLLLLLLLL",
  "...LLL...",
];
const dibujoCoral = [
  "R...R...R",
  "R.R.R.R.R",
  "RRR.RRR.R",
  ".RR..R.RR",
  "..RR.RRR.",
  "...RRR...",
  "....R....",
  "...RRR...",
];
const dibujoAncla = [
  "...SSS...",
  "...S.S...",
  "...SSS...",
  "....S....",
  ".SSSSSSS.",
  "....S....",
  "S...S...S",
  "SS..S..SS",
  ".SSSSSSS.",
  "...SSS...",
];
const dibujoPiedraLuna = [
  "..XXXX...",
  ".XXJXXX..",
  "XXXXXAXX.",
  "XJXXXXXXX",
  "XXXXXJXXX",
  ".XXXXXXX.",
];

// --- Decoraciones de la pecera ---
const dibujoTronco = [
  "......G.........",
  ".MMMMMMMMMMMMMM.",
  "MIIMCCCCCCCCCCCM",
  "MIMICCMCCCCMCCCM",
  "MIIMCCCCCCCCCCCM",
  ".MMMMMMMMMMMMMM.",
];
const dibujoCofre = [
  ".MMMMMMMM.",
  "MCCCCCCCCM",
  "MCCCCCCCCM",
  "MMMMOOMMMM",
  "MCCCOOCCCM",
  "MCCCCCCCCM",
  "MMMMMMMMMM",
];
const dibujoCastillo = [
  "X.X...Z...X.X",
  "XXX...J...XXX",
  "XJX.X.X.X.XJX",
  "XXXXXXXXXXXXX",
  "XJXXXXXXXXXJX",
  "XXXXXKKKXXXXX",
  "XXXXKKKKKXXXX",
  "XJXXKKKKKXXJX",
  "XXXXKKKKKXXXX",
];

// --- Larva: 4 cuadros (nadar 1, nadar 2, feliz, triste) ---
// Las larvas de ajolote son chiquitas, de cabeza grande
// y al principio solo tienen las patas de adelante.
const larvaNadar1 = [
  "........R.R...",
  "......PPPPPP..",
  ".....PPPPPKWP.",
  "PP..PPPPPPKKPP",
  ".PPPPPPPPPPPKP",
  "..PPLLLLLPPPP.",
  "........P.....",
  "........P.....",
];
const larvaNadar2 = [
  "........R.R...",
  "......PPPPPP..",
  ".....PPPPPKWP.",
  "....PPPPPPKKPP",
  "PPPPPPPPPPPPKP",
  "P.PPLLLLLPPPP.",
  ".........P....",
  ".........P....",
];
const larvaFeliz = [
  "........R.R...",
  "......PPPPPP..",
  ".....PPPPPKPP.",
  "PP..PPPPPKPKPP",
  ".PPPPPPPPRPPPP",
  "..PPLLLLLPPKK.",
  "........P.....",
  "........P.....",
];
const larvaTriste = [
  "........R.R...",
  "......PPPPPP..",
  ".....PPPPPKWP.",
  "PP..PPPPPPKKPP",
  ".PPPPPPPPPAPPP",
  "..PPLLLLLPPPK.",
  "........P.....",
  "........P.....",
];

// --- Colores de ajolote (¡existen de verdad!) ---
// Cada color solo cambia algunas letras de la PALETA.
const COLORES_AJOLOTE = [
  { id: "rosa", nombre: "Leucístico", dato: "Rosado con ojos oscuros", paleta: {} },
  { id: "salvaje", nombre: "Salvaje", dato: "Café verdoso, como en Xochimilco",
    paleta: { P: "#6b7a45", L: "#8d9a62", R: "#4b5a30", W: "#e6d36a" } },
  { id: "dorado", nombre: "Dorado", dato: "Albino dorado: amarillo y ojos claros",
    paleta: { P: "#f2c14e", L: "#fbe3a0", R: "#f08a5d", K: "#c0605a", W: "#ffffff" } },
  { id: "melanoide", nombre: "Melanoide", dato: "Casi negro y sin brillos",
    paleta: { P: "#3a3440", L: "#4f4858", R: "#5a4a66", K: "#111014", W: "#3a3440" } },
];

// ===== 5. CARGAR LOS SPRITES =====
// sliceX: 4 = la imagen tiene 4 cuadros, uno junto a otro.
k.loadSprite("ajolote",
  crearImagenPixel([ajoloteNadar1, ajoloteNadar2, ajoloteFeliz, ajoloteTriste]),
  {
    sliceX: 4,
    anims: {
      nadar: { from: 0, to: 1, loop: true, speed: 3 },
      feliz: 2,
      triste: 3,
    },
  },
);
// --- Parpadeo: el mismo dibujo con el ojo cerrado ---
// En vez de dibujarlo otra vez, "cerramos" el ojo con código:
// la parte de arriba del ojo (K = negro, W = brillo) se pinta del color del cuerpo,
// y la línea de abajo (KK) queda como el párpado cerrado.
function cerrarOjo(cuadro, filaDelOjo) {
  return cuadro.map((fila, y) => (y === filaDelOjo ? fila.replace("KW", "PP") : fila));
}
const ajoloteParpadeo = cerrarOjo(ajoloteNadar1, 4);
const larvaParpadeo = cerrarOjo(larvaNadar1, 2);

// Un sprite por cada color y forma: "ajolote-rosa-larva", "ajolote-dorado-adulto", ...
// Cuadros: 0-1 nadar, 2 feliz, 3 triste, 4 parpadeo
const FORMAS_AJOLOTE = {
  larva: [larvaNadar1, larvaNadar2, larvaFeliz, larvaTriste, larvaParpadeo],
  adulto: [ajoloteNadar1, ajoloteNadar2, ajoloteFeliz, ajoloteTriste, ajoloteParpadeo],
};
for (const color of COLORES_AJOLOTE) {
  for (const forma in FORMAS_AJOLOTE) {
    k.loadSprite("ajolote-" + color.id + "-" + forma,
      crearImagenPixel(FORMAS_AJOLOTE[forma], { ...PALETA, ...color.paleta }),
      {
        sliceX: 5,
        anims: {
          nadar: { from: 0, to: 1, loop: true, speed: 3 },
          feliz: 2,
          triste: 3,
          parpadeo: 4,
        },
      },
    );
  }
}
const dibujosSimples = {
  lombriz: dibujoLombriz, gusanoSangre: dibujoGusanoSangre, artemia: dibujoArtemia,
  mancha: dibujoMancha, basura: dibujoBasura, miga: dibujoMiga, trofeo: dibujoTrofeo,
  estrella: dibujoEstrella, trajinera: dibujoTrajinera,
  mono: dibujoMono, gorra: dibujoGorra, charro: dibujoCharro, flores: dibujoFlores, bufon: dibujoBufon,
  concha: dibujoConcha, coral: dibujoCoral, ancla: dibujoAncla, piedraLuna: dibujoPiedraLuna,
  corazonCarta: dibujoCorazonCarta, diamante: dibujoDiamante, trebol: dibujoTrebol, pica: dibujoPica,
  baraja: dibujoBaraja, libro: dibujoLibro, trofeoSantuario: dibujoTrofeo,
  corazon: dibujoCorazon, moneda: dibujoMoneda,
  fiesta: dibujoFiesta, copa: dibujoCopa, corona: dibujoCorona,
  tronco: dibujoTronco, cofre: dibujoCofre, castillo: dibujoCastillo,
};
for (const nombre in dibujosSimples) {
  k.loadSprite(nombre, crearImagenPixel([dibujosSimples[nombre]]));
}

// Sprites con varios cuadros (para Escapa de las carpas)
k.loadSprite("carpa", crearImagenPixel([dibujoCarpa1, dibujoCarpa2]), {
  sliceX: 2,
  anims: { nadar: { from: 0, to: 1, loop: true, speed: 6 } },
});
k.loadSprite("basuraCanal", crearImagenPixel([dibujoLlanta, dibujoLata, dibujoBotella]), { sliceX: 3 });

// ===== 5b. SONIDOS =====
// Los audios van DENTRO de este archivo (al final, en sonidoComerDatos()
// y sonidoClickDatos()), así funcionan igual en KAPLAYGROUND, en la compu
// y en el celular, sin tener que subir archivos aparte.
//
// Los decodificamos nosotros con try/catch: si el navegador no puede
// leer un audio, el juego sigue funcionando, solo que sin ese sonido.
// (Si se lo diéramos directo a loadSound y fallara, se detendría TODO el juego.)
//
// 💡 Para agregar un sonido nuevo:
//    1. Pon su audio al final, en una función como sonidoClickDatos().
//    2. Cárgalo aquí abajo:  cargarSonido("nombre", tuFuncionDatos());
//    3. Tócalo donde quieras: sonar("nombre");
const sonidosListos = {};
let avisoAusenciaMostrado = false; // el "Estuviste fuera..." sale solo una vez
let avisoNocheMostrado = false;    // el dato de la noche sale solo una vez

// "fuentes" puede ser UNA fuente o una LISTA: se prueban en orden hasta
// que una funcione. Cada fuente es el audio incrustado (data:...) o una ruta/link.
// Con recortar: true se quitan los silencios de las orillas
// (el mp3 los agrega, y en un loop se oiría un huequito).
// Devuelve true si se cargó.
async function cargarSonido(nombre, fuentes, { recortar = false } = {}) {
  const lista = (Array.isArray(fuentes) ? fuentes : [fuentes]).filter(Boolean);
  const problemas = [];
  for (const fuente of lista) {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    const contexto = new Contexto();
    try {
      const respuesta = await fetch(fuente);
      if (!respuesta.ok) throw new Error("no se encontró el archivo (" + respuesta.status + ")");
      const bytes = await respuesta.arrayBuffer();
      let audio = await contexto.decodeAudioData(bytes);
      if (recortar) audio = quitarSilencioOrillas(audio);
      k.loadSound(nombre, audio); // ya decodificado: no puede fallar
      sonidosListos[nombre] = true;
      return true;
    } catch (error) {
      // Guardamos el motivo en texto (si no, la consola solo muestra {})
      const cual = fuente.startsWith("data:") ? "audio incrustado" : fuente;
      problemas.push(cual + " → " + ((error && (error.message || error.name)) || String(error)));
    } finally {
      contexto.close();
    }
  }
  console.warn("No se pudo cargar el sonido '" + nombre + "'. El juego sigue sin él.\n" + problemas.join("\n"));
  return false;
}

// Toca un sonido SOLO si se pudo cargar (si no, no pasa nada)
function sonar(nombre, opciones) {
  if (sonidosListos[nombre]) k.play(nombre, opciones);
}

// El click: cada vez suena un poquito más agudo o más grave (detune),
// así no se siente repetitivo.
function sonarClick() {
  sonar("click", { volume: 0.6, detune: k.rand(-150, 150) });
}

cargarSonido("comer", sonidoComerDatos()); // 1.5 s, 7 mordidas
cargarSonido("click", sonidoClickDatos()); // "pop" de burbuja para botones

// Quita el silencio del principio y del final de un audio ya decodificado
function quitarSilencioOrillas(audio) {
  const muestras = audio.getChannelData(0);
  const casiNada = 0.0005;
  let inicio = 0;
  let fin = muestras.length - 1;
  while (inicio < fin && Math.abs(muestras[inicio]) < casiNada) inicio++;
  while (fin > inicio && Math.abs(muestras[fin]) < casiNada) fin--;
  const largo = fin - inicio + 1;
  const nuevo = new AudioBuffer({ length: largo, numberOfChannels: audio.numberOfChannels, sampleRate: audio.sampleRate });
  for (let canal = 0; canal < audio.numberOfChannels; canal++) {
    nuevo.copyToChannel(audio.getChannelData(canal).subarray(inicio, fin + 1), canal);
  }
  return nuevo;
}

// ===== 5c. MÚSICA DE LOS MINIJUEGOS =====
// Empieza al entrar al menú de minijuegos, sigue sonando (en loop) mientras
// juegas y cambias de minijuego, y se detiene al volver a la pecera.
//
// La canción pesa mucho para ir dentro de este archivo, así que se busca
// en varios lugares (ver MUSICA_EN_GITHUB y cargarMusicaMinijuegos abajo).
// Si no encuentra ninguno, el juego funciona igual, sin música.
const VOLUMEN_MUSICA = 0.45;
let musicaMinijuegos = null;   // la canción sonando (o null)
let quiereMusica = false;      // ¿estamos en los minijuegos?
let musicaCargando = false;

// Dónde buscar la canción, en orden:
//   1. musica.js pegado aparte (opcional, sirve sin internet en KAPLAYGROUND)
//   2. el archivo junto al juego (versión del celular / GitHub Pages)
//   3. directo del repositorio de GitHub (así KAPLAYGROUND la tiene sin pegar nada;
//      necesita internet). El número largo es la versión exacta del archivo.
const MUSICA_EN_GITHUB = [
  "https://raw.githubusercontent.com/Nose21w/Axobiot/399927d1f1cf87c2cc11d3de5ecb8a329829f5ce/sonidos/tema-minijuegos.mp3",
  "https://cdn.jsdelivr.net/gh/Nose21w/Axobiot@399927d1f1cf87c2cc11d3de5ecb8a329829f5ce/sonidos/tema-minijuegos.mp3",
];

async function cargarMusicaMinijuegos() {
  if (musicaCargando) return; // solo se carga una vez
  musicaCargando = true;
  // globalThis = "lo que es visible desde todos los archivos"
  const pegada = typeof globalThis.temaMinijuegosDatos === "function"
    ? globalThis.temaMinijuegosDatos()
    : null;
  await cargarSonido("temaMinijuegos", [
    pegada,
    "sonidos/tema-minijuegos.mp3",
    ...MUSICA_EN_GITHUB,
  ], { recortar: true });
  // Si ya entraste a los minijuegos mientras cargaba, que empiece
  if (quiereMusica) empezarMusicaMinijuegos();
}

function empezarMusicaMinijuegos() {
  quiereMusica = true;
  if (!sonidosListos.temaMinijuegos) {
    cargarMusicaMinijuegos();
    return;
  }
  if (musicaMinijuegos) return; // ya está sonando: que siga, no la reiniciamos
  musicaMinijuegos = k.play("temaMinijuegos", { loop: true, volume: VOLUMEN_MUSICA });
}

function detenerMusicaMinijuegos() {
  quiereMusica = false;
  if (musicaMinijuegos) {
    musicaMinijuegos.stop();
    musicaMinijuegos = null;
  }
}
// En qué segundo suena cada mordida y qué tan fuerte (0 a 1).
// Los medimos del audio: así la animación va al RITMO del sonido.
const MORDIDAS = [
  { tiempo: 0.13, fuerza: 0.75 },
  { tiempo: 0.33, fuerza: 0.77 },
  { tiempo: 0.50, fuerza: 0.52 },
  { tiempo: 0.73, fuerza: 0.38 },
  { tiempo: 0.93, fuerza: 0.37 },
  { tiempo: 1.12, fuerza: 0.53 },
  { tiempo: 1.34, fuerza: 0.80 },
];
const DURACION_COMER = 1.5; // lo mismo que dura el audio

// Colores y tamaños que usamos seguido (se crean una sola vez)
// ⚡ OPTIMIZACIÓN: crear colores y vectores una vez y reutilizarlos
// evita trabajo extra en cada fotograma.
const COLOR_TEXTO = k.rgb(255, 255, 255);
const COLOR_TEXTO_OSCURO = k.rgb(60, 40, 20);
const COLOR_DORADO = k.rgb(255, 210, 63);
const ESCALA_2 = k.vec2(2, 2);
const ESCALA_3 = k.vec2(3, 3);

// ===== 6. FUNCIONES FÁBRICA =====
// Una función fábrica es como un molde de galletas:
// cada vez que la usas, te da las piezas para un objeto nuevo.

// Un componente es como una pieza de LEGO: le da una habilidad al objeto.
// Un tag (como "mancha") es una etiqueta con nombre, como la de una mochila.
const crearMancha = (x, y) => [
  k.sprite("mancha"),
  k.pos(x, y),
  k.anchor("center"),
  k.scale(0),       // empieza en 0 y "brota" (ver agregarMancha)
  k.area(),         // área = la "zona que se puede tocar" (para el click)
  k.opacity(0.85),
  k.timer(),
  "mancha",
  {
    tam: 0,                  // tamaño base (lo animamos con tween)
    fase: k.rand(0, 6),
    limpiando: false,
    // Tiembla un poquito, como algo blandito flotando
    update() {
      const temblor = Math.sin(k.time() * 2.5 + this.fase) * 0.06;
      this.scale = k.vec2(this.tam * (1 + temblor), this.tam * (1 - temblor));
    },
  },
];

// Las comidas que le podemos dar (la que cae se elige al azar)
// "colores" son los colores de sus migajas (los mismos del dibujo).
const COMIDAS = [
  { sprite: "lombriz", nombre: "una lombriz", colores: [PALETA.F, PALETA.U] },
  { sprite: "gusanoSangre", nombre: "un gusano de sangre", colores: [PALETA.Z, PALETA.T] },
  { sprite: "artemia", nombre: "una artemia", colores: [PALETA.V, PALETA.V] },
];

const crearBocado = (x, comida) => [
  k.sprite(comida.sprite),
  k.pos(x, PECERA.arriba + 10),
  k.anchor("center"),
  k.scale(2.5),
  // isSensor: true = "avísame cuando toque algo".
  // En v4000, sin esto (o sin body()) NO se detectan colisiones.
  k.area({ isSensor: true }),
  k.z(5),           // enfrente del ajolote: se ve cómo se la mete a la boca
  "bocado",
  {
    nombre: comida.nombre,   // para decir qué se comió
    tipo: comida.sprite,     // para el logro "Dieta variada"
    colores: comida.colores.map((hex) => k.rgb(hex)), // para las migajas
    comiendo: false,         // ¿ya se la está comiendo?
  },
];

// Pared invisible: el ajolote "rebota" al tocarla
const crearPared = (x, lado) => [
  k.rect(10, PECERA.abajo - PECERA.arriba),
  k.pos(x, PECERA.arriba),
  k.area({ isSensor: true }),
  k.opacity(0),     // invisible
  "pared",
  { lado },         // guardamos si es la pared "izquierda" o "derecha"
];

// Moneda que cae en la pecera. Se recoge con un click.
// Gira y brilla. Para que girar no cambie la zona que se toca,
// la zona es un cuadro invisible y la moneda se dibuja aparte en draw().
const ESCALA_MONEDA = 2.5;
const crearMoneda = (x, y) => [
  k.rect(20, 20),
  k.opacity(0),     // el cuadro no se ve: solo sirve para tocarla
  k.pos(x, y),
  k.anchor("center"),
  k.area(),         // para poder darle click
  k.z(10),
  "moneda",
  {
    fase: k.rand(0, 6),
    velocidadY: 0,
    quieta: false,
    recogida: false,
    draw() {
      const t = k.time() * 3 + this.fase;
      // Girar = hacerla angosta y ancha (como una moneda que da vueltas)
      const giro = Math.max(0.2, Math.abs(Math.cos(t)));
      k.drawSprite({ sprite: "moneda", anchor: "center", scale: k.vec2(ESCALA_MONEDA * giro, ESCALA_MONEDA), opacity: 1 });
      // Destello en forma de cruz que aparece de vez en cuando
      const destello = Math.pow(Math.max(0, Math.sin(t * 0.5)), 12);
      if (destello > 0.05) {
        k.drawRect({ pos: POS_DESTELLO, width: 2, height: 10 * destello, anchor: "center", color: COLOR_TEXTO, opacity: destello });
        k.drawRect({ pos: POS_DESTELLO, width: 10 * destello, height: 2, anchor: "center", color: COLOR_TEXTO, opacity: destello });
      }
    },
  },
];
const POS_DESTELLO = k.vec2(6, -7);

// ⚡ OPTIMIZACIÓN: TEXTOS QUE SE DIBUJAN EN CADA CUADRO
// k.drawText() acomoda el texto letra por letra CADA vez (60 veces por segundo).
// textoRapido() lo acomoda solo cuando el texto CAMBIA (por ejemplo el reloj,
// una vez por segundo) y el resto del tiempo reusa el que ya tenía.
// "id" es un nombre único para cada texto de la pantalla.
const textosGuardados = new Map();
function textoRapido(id, opciones) {
  const c = opciones.color;
  const clave = opciones.text + "|" + opciones.size + "|" + (c ? c.r + "," + c.g + "," + c.b : "") + "|" + (opciones.anchor || "");
  let guardado = textosGuardados.get(id);
  if (!guardado || guardado.clave !== clave) {
    guardado = { clave, formateado: k.formatText(opciones) };
    textosGuardados.set(id, guardado);
  }
  k.drawFormattedText(guardado.formateado);
}

// Burbujita que sube moviéndose de lado y revienta al llegar arriba.
// "empuje" le da un empujón inicial (para que salgan disparadas al limpiar).
const crearBurbujita = (x, y, tam = 2.5, empuje = k.vec2(0, 0)) => [
  k.circle(tam),
  k.pos(x, y),
  k.color(200, 240, 255),
  k.opacity(0.7),
  k.outline(1, k.rgb(255, 255, 255)),
  k.z(4),
  {
    fase: k.rand(0, 6),
    empuje,
    update() {
      this.empuje = this.empuje.scale(0.93); // el agua la va frenando
      const subir = -26 - tam * 5;            // las grandes suben más rápido
      const ladeo = Math.sin(k.time() * 6 + this.fase) * 12;
      this.pos = this.pos.add((this.empuje.x + ladeo) * k.dt(), (this.empuje.y + subir) * k.dt());
      if (this.pos.y < PECERA.arriba + 6) this.destroy(); // ¡pop! llegó a la superficie
    },
  },
];

// Texto que sube y se desvanece (por ejemplo "+1 moneda")
const crearTextoFlotante = (texto, x, y, color) => [
  k.text(texto, { size: 16 }),
  k.pos(x, y),
  k.anchor("center"),
  k.color(color),
  k.opacity(1),
  k.move(k.UP, 40),             // sube solito
  k.lifespan(0.8, { fade: 0.4 }), // vive 0.8 s y luego se desvanece
  k.z(100),
];

// Botón con texto. Funciona con click o con el dedo en pantalla táctil.
// Al tocarlo se "apachurra" y rebota: así se siente que respondió.
function crearBoton(texto, x, y, ancho, accion) {
  const boton = k.add([
    k.rect(ancho, 32, { radius: 8 }),
    k.pos(x, y),
    k.anchor("center"),
    k.color(255, 200, 80),
    k.outline(3, k.rgb(120, 70, 20)),
    k.area(),
    k.scale(1),
    k.timer(),
  ]);
  // El texto es "hijo" del botón: se mueve junto con él.
  boton.add([
    k.text(texto, { size: 14 }),
    k.anchor("center"),
    k.color(COLOR_TEXTO_OSCURO),
  ]);
  boton.onClick(() => {
    sonarClick();
    apachurrar(boton);
    accion();
  });
  return boton;
}

// Animación de "apachurrón": se hace chiquito y rebota a su tamaño.
// Sirve para cualquier objeto con scale() y timer().
function apachurrar(objeto, cuanto = 0.85) {
  objeto.tween(k.vec2(cuanto * 1.06, cuanto), k.vec2(1), 0.3, (escala) => { objeto.scale = escala; }, k.easings.easeOutElastic);
}

// ===== 6c. TRANSICIONES ENTRE ESCENAS =====
// En vez de cambiar de golpe, la pantalla se oscurece (como un telón),
// cambia de escena y se vuelve a aclarar.
const COLOR_TELON = k.rgb(12, 20, 34);
let cambiandoEscena = false;

// Usa irA("escena") en lugar de k.go("escena"). También puedes mandarle
// datos a la escena: irA("nuevoAjolote", { adoptar: true })
function irA(nombre, ...datos) {
  if (cambiandoEscena) return; // si ya se está cambiando, no lo repetimos
  cambiandoEscena = true;
  const telon = k.add([k.rect(k.width(), k.height()), k.pos(0, 0), k.color(COLOR_TELON), k.opacity(0), k.z(1000), k.fixed()]);
  k.tween(0, 1, 0.16, (valor) => { telon.opacity = valor; }).onEnd(() => {
    cambiandoEscena = false;
    k.go(nombre, ...datos);
  });
}

// Las pantallas diseñadas de 480 de ancho (tienda, menús, minijuegos...)
// se quedan centradas: movemos la CÁMARA para que su centro (240)
// quede en medio de la pantalla, aunque la pantalla sea más ancha.
function centrarDiseno480() {
  k.setCamPos(240, ALTO_JUEGO / 2);
}

// Usa escena("nombre", () => {...}) en lugar de k.scene(...):
// es lo mismo, pero al entrar la pantalla aparece poco a poco.
function escena(nombre, construir) {
  k.scene(nombre, (...datos) => {
    cambiandoEscena = false;
    k.setCamPos(CENTRO_X, ALTO_JUEGO / 2); // cámara normal (cada escena puede moverla)
    construir(...datos);
    // fixed() = no se mueve con la cámara: siempre tapa toda la pantalla
    const telon = k.add([k.rect(k.width(), k.height()), k.pos(0, 0), k.color(COLOR_TELON), k.opacity(1), k.z(1000), k.fixed()]);
    k.tween(1, 0, 0.28, (valor) => { telon.opacity = valor; }).onEnd(() => telon.destroy());
  });
}

// ===== 6b. LOGROS =====
// Cada logro es una "ficha" con una pregunta: cumple() dice si ya lo ganaste.
// Para agregar uno nuevo, solo agrega otra ficha a la lista.
// Cada logro te regala 1 moneda.
const LOGROS = [
  { id: "primeraComida", nombre: "¡Ñam!", descripcion: "Dale de comer por primera vez",
    cumple: () => datosJuego.comidasDadas >= 1 },
  { id: "dietaVariada", nombre: "Dieta variada", descripcion: "Que pruebe las 3 comidas",
    cumple: () => datosJuego.comidasProbadas.length >= COMIDAS.length },
  { id: "buenDiente", nombre: "Buen diente", descripcion: "Dale de comer 25 veces",
    cumple: () => datosJuego.comidasDadas >= 25 },
  { id: "aguaCristalina", nombre: "Agua cristalina", descripcion: "Deja la pecera sin manchas",
    cumple: () => datosJuego.manchas === 0 },
  { id: "amigos", nombre: "Mejores amigos", descripcion: "Salúdalo 20 veces",
    cumple: () => datosJuego.saludosTotales >= 20 },
  { id: "primeraMoneda", nombre: "Ahorrador", descripcion: "Recoge una moneda de la pecera",
    cumple: () => datosJuego.monedasRecogidas >= 1 },
  { id: "elegante", nombre: "¡Qué elegante!", descripcion: "Ponle un sombrero",
    cumple: () => datosJuego.sombreroPuesto !== null },
  { id: "decorador", nombre: "Decorador", descripcion: "Pon 3 decoraciones",
    cumple: () => datosJuego.decoracionesPuestas.length >= 3 },
  { id: "cazador", nombre: "Cazador", descripcion: "20 bocados en Atrapa la comida",
    cumple: () => datosJuego.mejorMinijuego >= 20 },
  { id: "ceroBasura", nombre: "Cero basura", descripcion: "Minijuego sin tocar basura",
    cumple: () => datosJuego.minijuegoPerfecto },
  { id: "guardian", nombre: "Guardián del canal", descripcion: "Saca 25 basuras en Limpia el canal",
    cumple: () => datosJuego.mejorLimpia >= 25 },
  { id: "memoria", nombre: "Buena memoria", descripcion: "Memorama en 10 movimientos o menos",
    cumple: () => datosJuego.mejorMemorama > 0 && datosJuego.mejorMemorama <= 10 },
  { id: "joven", nombre: "¡Está creciendo!", descripcion: "Que llegue a joven",
    cumple: () => etapaActual() !== "larva" },
  { id: "adulto", nombre: "¡Ya es adulto!", descripcion: "Que llegue a adulto",
    cumple: () => etapaActual() === "adulto" },
  { id: "lagoLimpio", nombre: "Lago limpio", descripcion: "Pasa el nivel 5 de Eliminar basura",
    cumple: () => datosJuego.nivelBasura > 5 },
  { id: "nadador", nombre: "Más rápido que una carpa", descripcion: "Pasa el nivel 5 de las carpas",
    cumple: () => datosJuego.nivelCarpas > 5 },
  { id: "reyCanal", nombre: "Rey del canal", descripcion: "Gana los 15 niveles de carpas",
    cumple: () => datosJuego.nivelCarpas > NIVEL_FINAL_CARPAS },
  { id: "granjero", nombre: "Jardinero acuático", descripcion: "Planta las 4 plantas",
    cumple: () => plantasPlantadas() >= PLANTAS.length },
  { id: "legendaria", nombre: "¡Legendaria!", descripcion: "Espada amazónica al nivel 3",
    cumple: () => (datosJuego.plantas.espada || {}).nivel >= NIVEL_MAXIMO_PLANTA },
  { id: "comodin", nombre: "Comodín", descripcion: "Encontraste la mano secreta", secreto: true,
    cumple: () => datosJuego.bufonDesbloqueado },
  { id: "manoLegendaria", nombre: "Mano legendaria", descripcion: "Sacaste una flor imperial", secreto: true,
    cumple: () => datosJuego.manosVistas.includes("flor") },
  { id: "coleccionManos", nombre: "Tahúr", descripcion: "Sacaste las 10 manos de cartas", secreto: true,
    cumple: () => datosJuego.manosVistas.length >= MANOS_DE_CARTAS.length },
  { id: "lector", nombre: "Ratón de biblioteca", descripcion: "Lee todo el libro del ajolote",
    cumple: () => datosJuego.paginasLeidas.length >= LIBRO.length },
  { id: "fantasma", nombre: "¿Lo viste?", descripcion: "Algo muy raro pasó en la pecera...", secreto: true,
    cumple: () => datosJuego.vioFantasma },
  { id: "pecerallena", nombre: "Casa llena", descripcion: "Ten 4 ajolotes en la pecera",
    cumple: () => datosJuego.companeros.length >= MAXIMO_COMPANEROS },
  { id: "santuario", nombre: "Santuario", descripcion: "Cumple las 7 misiones del objetivo",
    cumple: () => datosJuego.santuarioCompleto },
  { id: "dia3", nombre: "3 días juntos", descripcion: "Cuídalo hasta el día 3",
    cumple: () => diasVivo() >= 3 },
  { id: "dia7", nombre: "Una semana", descripcion: "Cuídalo hasta el día 7",
    cumple: () => diasVivo() >= 7 },
  { id: "dia30", nombre: "Un mes", descripcion: "Cuídalo hasta el día 30",
    cumple: () => diasVivo() >= 30 },
];

// Revisa todos los logros y gana los que ya se cumplieron
function revisarLogros() {
  datosJuego.recordDias = Math.max(datosJuego.recordDias, diasVivo());
  if (datosJuego.salud <= 0) return; // no se ganan logros con el ajolote enfermo
  for (const logro of LOGROS) {
    if (!datosJuego.logros.includes(logro.id) && logro.cumple()) {
      datosJuego.logros.push(logro.id);
      datosJuego.monedas++;
      guardarPartida();
      mostrarAvisoLogro(logro);
    }
  }
}

// Letrero que baja desde arriba: "🏆 ¡Logro! ..."
// Si salen varios juntos, se acomodan uno debajo del otro.
function mostrarAvisoLogro(logro) {
  const lugar = k.get("avisoLogro").length;
  const aviso = k.add([
    k.rect(300, 42, { radius: 8 }),
    k.pos(k.getCamPos().x, -30),
    k.anchor("center"),
    k.color(60, 45, 20),
    k.outline(3, COLOR_DORADO),
    k.opacity(1),
    k.lifespan(3, { fade: 0.5 }),
    k.timer(),
    "avisoLogro",
  ]);
  aviso.add([k.sprite("trofeo"), k.pos(-128, 0), k.anchor("center"), k.scale(3), k.opacity(1)]);
  aviso.add([k.text("¡Logro! " + logro.nombre, { size: 14 }), k.pos(-105, -9), k.anchor("left"), k.color(COLOR_DORADO), k.opacity(1)]);
  aviso.add([k.text(logro.descripcion + "  +1 moneda", { size: 10 }), k.pos(-105, 9), k.anchor("left"), k.opacity(1)]);
  // Los hijos no se desvanecen solos: copian la transparencia del letrero
  aviso.onUpdate(() => {
    for (const hijo of aviso.children) hijo.opacity = aviso.opacity;
  });
  // Baja con un rebote
  const centro = k.getCamPos().x; // en medio de la pantalla, esté donde esté la cámara
  aviso.tween(-30, 95 + lugar * 48, 0.5, (y) => { aviso.pos = k.vec2(centro, y); }, k.easings.easeOutBack);
}

// ===== 6d. EL OBJETIVO: MISIONES =====
// La meta del juego: crear un SANTUARIO con 4 ajolotes adultos y felices.
// Para llegar hay misiones, una tras otra. Cada una da monedas.
// cumple() = ¿ya se cumplió?  progreso() = cuánto llevas (texto corto, opcional)
const MISIONES = [
  { nombre: "Conócelo", descripcion: "Ponle nombre a tu ajolote", premio: 2,
    pista: "Se elige al empezar el juego",
    cumple: () => !!datosJuego.nombre },
  { nombre: "Agua limpia", descripcion: "Deja la pecera sin manchas", premio: 3,
    pista: "Toca las manchas del agua para limpiarlas",
    cumple: () => datosJuego.manchas === 0 },
  { nombre: "A jugar", descripcion: "Termina 3 minijuegos", premio: 5,
    pista: "Botón Jugar (4). Necesita algo de comida",
    cumple: () => datosJuego.partidasJugadas >= 3,
    progreso: () => Math.min(3, datosJuego.partidasJugadas) + "/3" },
  { nombre: "Jardinero", descripcion: "Planta tu primera planta", premio: 5,
    pista: "Tienda (3), pestaña Plantas",
    cumple: () => plantasPlantadas() > 0 },
  { nombre: "Un amigo", descripcion: "Adopta otro ajolote", premio: 5,
    pista: "Tienda (3), pestaña Ajolotes",
    cumple: () => datosJuego.companeros.length >= 1 },
  { nombre: "Gran ajolote", descripcion: "Que tu ajolote llegue a adulto", premio: 8,
    pista: "Crece cuando la pecera está bien cuidada",
    cumple: () => etapaActual() === "adulto",
    progreso: () => ETAPAS[etapaActual()].nombre },
  { nombre: "Santuario", descripcion: "Ten 4 ajolotes adultos", premio: 30,
    pista: "¡El objetivo final! Premio: un trofeo dorado",
    cumple: () => ajolotesAdultos() >= MAXIMO_COMPANEROS + 1,
    progreso: () => ajolotesAdultos() + "/" + (MAXIMO_COMPANEROS + 1) + " adultos" },
];

// ¿Cuántos ajolotes adultos hay en la pecera? (el tuyo + los compañeros)
function ajolotesAdultos() {
  let adultos = etapaActual() === "adulto" ? 1 : 0;
  for (const companero of datosJuego.companeros) {
    if (etapaDe(companero.segundosBuenCuidado) === "adulto") adultos++;
  }
  return adultos;
}

// La misión que toca ahora (o null si ya las cumpliste todas)
function misionDeAhora() {
  return MISIONES[datosJuego.misionActual] || null;
}

// Revisa si ya cumpliste la misión de ahora (se llama cada segundo).
// Solo avanza UNA por vez, para que veas cada letrero.
function revisarMisiones() {
  // Solo en la pecera: así el letrero no tapa la ayuda, la tienda ni los minijuegos
  if (k.getSceneName() !== "acuario") return;
  const mision = misionDeAhora();
  if (!mision || datosJuego.salud <= 0 || !mision.cumple()) return;
  datosJuego.misionActual++;
  datosJuego.monedas += mision.premio;
  if (datosJuego.misionActual >= MISIONES.length) {
    // ¡OBJETIVO CUMPLIDO! Premio especial: un trofeo dorado para la pecera
    datosJuego.santuarioCompleto = true;
    datosJuego.celebrarSantuario = true;
    if (!datosJuego.comprados.includes("trofeoSantuario")) datosJuego.comprados.push("trofeoSantuario");
    if (!datosJuego.decoracionesPuestas.includes("trofeoSantuario")) datosJuego.decoracionesPuestas.push("trofeoSantuario");
  }
  guardarPartida();
  mostrarAvisoMision(mision);
}

// Letrero de "¡Misión cumplida!" (baja igual que el de los logros)
function mostrarAvisoMision(mision) {
  const lugar = k.get("avisoLogro").length;
  const aviso = k.add([
    k.rect(300, 42, { radius: 8 }),
    k.pos(k.getCamPos().x, -30),
    k.anchor("center"),
    k.color(24, 70, 74),
    k.outline(3, k.rgb(120, 240, 210)),
    k.opacity(1),
    k.lifespan(3.2, { fade: 0.5 }),
    k.timer(),
    "avisoLogro",
  ]);
  aviso.add([k.sprite("estrella"), k.pos(-128, 0), k.anchor("center"), k.scale(3), k.opacity(1)]);
  aviso.add([k.text("¡Misión cumplida!", { size: 14 }), k.pos(-105, -9), k.anchor("left"), k.color(120, 240, 210), k.opacity(1)]);
  aviso.add([k.text(mision.nombre + "  ·  +" + mision.premio + " monedas", { size: 11 }), k.pos(-105, 9), k.anchor("left"), k.opacity(1)]);
  aviso.onUpdate(() => {
    for (const hijo of aviso.children) hijo.opacity = aviso.opacity;
  });
  const centro = k.getCamPos().x;
  aviso.tween(-30, 95 + lugar * 48, 0.5, (y) => { aviso.pos = k.vec2(centro, y); }, k.easings.easeOutBack);
}

// ===== 7. ESCENA DE INICIO =====
// Una escena es como un cuarto de una casa:
// cada cuarto tiene sus propias cosas.
escena("inicio", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  detenerMusicaMinijuegos();

  // Fondo: burbujas que suben (varias, a distintas velocidades)
  const burbujasFondo = Array.from({ length: 14 }, (_, i) => ({
    x: 20 + i * 33, vel: 20 + (i * 37) % 30, fase: i * 1.3, radio: 2 + (i % 3),
  }));
  const posBurbujaFondo = k.vec2(0, 0);
  const colorBurbujaFondo = k.rgb(120, 170, 220);
  k.add([
    k.z(-1),
    {
      draw() {
        for (const b of modoLigero ? burbujasFondo.slice(0, 6) : burbujasFondo) {
          posBurbujaFondo.x = b.x + Math.sin(k.time() * 1.5 + b.fase) * 6;
          posBurbujaFondo.y = 370 - ((k.time() * b.vel + b.fase * 40) % 390);
          k.drawCircle({ pos: posBurbujaFondo, radius: b.radio, color: colorBurbujaFondo, opacity: 0.35 });
        }
      },
    },
  ]);

  // Título: cada letra es un objeto que sube y baja, como una ola
  const TITULO = "AXOBIOT";
  [...TITULO].forEach((letra, i) => {
    const x = 240 + (i - (TITULO.length - 1) / 2) * 34;
    k.add([
      k.text(letra, { size: 48 }),
      k.pos(x, 80),
      k.anchor("center"),
      k.color(255, 173, 198),
      { update() { this.pos = k.vec2(x, 80 + Math.sin(k.time() * 3 - i * 0.6) * 7); } },
    ]);
  });

  // Si ya tienes ajolote, sale TU ajolote; si no, uno rosa. Nada de lado a lado.
  const tieneAjolote = datosJuego.nombre && datosJuego.salud > 0;
  const etapa = ETAPAS[etapaActual()];
  k.add([
    k.sprite(tieneAjolote ? spriteAjolote() : "ajolote", { anim: "nadar" }),
    k.pos(240, 180),
    k.anchor("center"),
    k.scale(tieneAjolote ? etapa.escala * 1.7 : 5),
    {
      update() {
        const t = k.time() * 0.8;
        this.pos = k.vec2(240 + Math.sin(t) * 70, 180 + Math.sin(t * 2.3) * 6);
        this.flipX = Math.cos(t) < 0; // mira hacia donde nada
      },
    },
  ]);
  if (tieneAjolote) {
    k.add([k.text(datosJuego.nombre + " te está esperando", { size: 16 }), k.pos(240, 245), k.anchor("center"), k.color(COLOR_DORADO)]);
  }
  k.add([k.text("Toca o presiona ESPACIO para empezar", { size: 18 }), k.pos(240, 290), k.anchor("center")]);

  function empezar() {
    // Si se enfermó mientras no estabas, vamos directo a la despedida
    if (datosJuego.salud <= 0) irA("despedida");
    // Si todavía no tiene nombre, primero lo conoces
    else if (!datosJuego.nombre) irA("nuevoAjolote");
    else irA("acuario");
  }
  k.onKeyPress("space", empezar);
  k.onMousePress(empezar);
});

// ===== 7a. EASTER EGGS =====

// --- Guiño a los juegos de cartas (como Balatro) ---
// Toca 5 veces seguidas el contador de monedas: sale una MANO DE CARTAS al azar.
// Las cartas que cuentan suman fichas, luego se multiplica por el "mult".
// A veces sale un COMODÍN que duplica el multiplicador.
// Las cartas, el comodín y los números son nuestros (es un guiño, no una copia).

// Las 10 manos: "peso" = qué tan seguido sale (más alto = más común).
// "premio" = monedas la PRIMERA vez que la sacas (para tu colección).
const MANOS_DE_CARTAS = [
  { id: "cartaAlta",     nombre: "Carta alta",          peso: 15, fichas: 4,   mult: 1,  premio: 1 },
  { id: "par",           nombre: "¡Par!",               peso: 20, fichas: 12,  mult: 2,  premio: 1 },
  { id: "doblePar",      nombre: "¡Doble par!",         peso: 16, fichas: 22,  mult: 2,  premio: 2 },
  { id: "trio",          nombre: "¡Trío!",              peso: 13, fichas: 32,  mult: 3,  premio: 2 },
  { id: "escalera",      nombre: "¡Escalera!",          peso: 10, fichas: 38,  mult: 4,  premio: 3 },
  { id: "color",         nombre: "¡Color!",             peso: 9,  fichas: 40,  mult: 4,  premio: 3 },
  { id: "full",          nombre: "¡Full!",              peso: 7,  fichas: 48,  mult: 5,  premio: 4 },
  { id: "poker",         nombre: "¡Póker!",             peso: 4,  fichas: 66,  mult: 6,  premio: 6 },
  { id: "escaleraColor", nombre: "¡Escalera de color!", peso: 2,  fichas: 90,  mult: 8,  premio: 8 },
  { id: "flor",          nombre: "¡Flor imperial!",     peso: 1,  fichas: 120, mult: 10, premio: 10 },
];
const PALOS = ["corazonCarta", "diamante", "trebol", "pica"];
const RANGOS_CARTA = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const PROBABILIDAD_COMODIN = 0.2;

// Elige una mano al azar respetando los pesos (las raras salen menos)
function elegirMano() {
  const total = MANOS_DE_CARTAS.reduce((suma, m) => suma + m.peso, 0);
  let tiro = Math.random() * total;
  for (const mano of MANOS_DE_CARTAS) {
    tiro -= mano.peso;
    if (tiro < 0) return mano;
  }
  return MANOS_DE_CARTAS[0];
}

// Arma las 5 cartas de esa mano. "cuenta" = si esa carta suma fichas.
function armarCartas(mano) {
  const palo = () => PALOS[Math.floor(Math.random() * 4)];
  const n = (indice) => RANGOS_CARTA[indice];
  // Rangos distintos al azar que NO formen escalera
  const rangosSueltos = (cuantos, evitar = []) => {
    let lista;
    do {
      const libres = RANGOS_CARTA.map((_, i) => i).filter((i) => !evitar.includes(i));
      lista = [];
      while (lista.length < cuantos) {
        const i = libres.splice(Math.floor(Math.random() * libres.length), 1)[0];
        lista.push(i);
      }
      lista.sort((a, b) => a - b);
    } while (cuantos === 5 && lista[4] - lista[0] === 4);
    return lista;
  };
  const carta = (indice, p, cuenta) => ({ rango: n(indice), palo: p, cuenta });
  const mismoPalo = palo();
  const r = Math.floor(Math.random() * 13);
  let r2 = Math.floor(Math.random() * 12);
  if (r2 >= r) r2++; // otro rango distinto
  switch (mano.id) {
    case "flor":
      return [8, 9, 10, 11, 12].map((i) => carta(i, mismoPalo, true));
    case "escaleraColor": {
      const inicio = Math.floor(Math.random() * 8); // 2 al 9
      return [0, 1, 2, 3, 4].map((d) => carta(inicio + d, mismoPalo, true));
    }
    case "escalera": {
      const inicio = Math.floor(Math.random() * 9);
      const palos = [0, 1, 2, 3, 4].map(() => palo());
      if (palos.every((p) => p === palos[0])) palos[4] = PALOS[(PALOS.indexOf(palos[0]) + 1) % 4];
      return [0, 1, 2, 3, 4].map((d) => carta(inicio + d, palos[d], true));
    }
    case "color":
      return rangosSueltos(5).map((i) => carta(i, mismoPalo, true));
    case "poker":
      return [...PALOS.map((p) => carta(r, p, true)), carta(r2, palo(), false)];
    case "full":
      return [carta(r, PALOS[0], true), carta(r, PALOS[1], true), carta(r, PALOS[2], true), carta(r2, PALOS[0], true), carta(r2, PALOS[3], true)];
    case "trio":
      return [carta(r, PALOS[0], true), carta(r, PALOS[1], true), carta(r, PALOS[2], true), ...rangosSueltos(2, [r]).map((i) => carta(i, palo(), false))];
    case "doblePar":
      return [carta(r, PALOS[0], true), carta(r, PALOS[2], true), carta(r2, PALOS[1], true), carta(r2, PALOS[3], true), ...rangosSueltos(1, [r, r2]).map((i) => carta(i, palo(), false))];
    case "par":
      return [carta(r, PALOS[1], true), carta(r, PALOS[3], true), ...rangosSueltos(3, [r]).map((i) => carta(i, palo(), false))];
    default: { // carta alta: solo cuenta la más alta
      const sueltos = rangosSueltos(5);
      const palos = sueltos.map(() => palo());
      if (palos.every((p) => p === palos[0])) palos[0] = PALOS[(PALOS.indexOf(palos[0]) + 1) % 4];
      return sueltos.map((i, j) => carta(i, palos[j], j === 4));
    }
  }
}

// Cuántas fichas vale una carta: A = 11, J/Q/K = 10, las demás su número
function fichasDeCarta(rango) {
  if (rango === "A") return 11;
  if (["J", "Q", "K"].includes(rango)) return 10;
  return Number(rango);
}

function manoDeCartas() {
  if (k.get("cartas").length) return; // ya está saliendo
  const centro = k.getCamPos();
  const hayComodin = Math.random() < PROBABILIDAD_COMODIN; // ¿sale el comodín esta vez?
  const mano = elegirMano();
  const cartas = armarCartas(mano).map((c) => ({ ...c, pos: k.vec2(centro.x, 440), angulo: 0, brinco: 0 }));
  // Revolvemos el orden para que no salgan siempre acomodadas
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }
  if (hayComodin) cartas.push({ comodin: true, pos: k.vec2(centro.x, 440), angulo: 0, brinco: 0 });

  const capa = k.add([k.rect(k.width(), k.height()), k.pos(0, 0), k.color(8, 14, 30), k.opacity(0), k.fixed(), k.z(400), k.timer(), "cartas"]);
  capa.tween(0, 0.82, 0.3, (v) => { capa.opacity = v; });

  const blancoCarta = k.rgb(250, 247, 238);
  const moradoComodin = k.rgb(92, 52, 140);
  const rojoCarta = k.rgb(214, 40, 70);
  const negroCarta = k.rgb(34, 30, 44);
  const bordeCarta = k.rgb(40, 36, 50);
  const bordeCuenta = COLOR_DORADO;
  const posRangoArriba = k.vec2(-16, -25);
  const posRangoAbajo = k.vec2(16, 25);
  const posTextoComodin = k.vec2(0, 22);
  const ORIGEN = k.vec2(0, 0);
  const ESCALA_PALO = k.vec2(2.6);
  let mostrarBordes = false;
  k.add([
    k.z(401),
    "cartas",
    {
      draw() {
        for (const c of cartas) {
          // Cada carta se dibuja movida y girada como un grupo
          k.pushTransform();
          k.pushTranslate(c.pos.add(0, -c.brinco));
          k.pushRotate(c.angulo);
          if (c.comodin) {
            // El comodín: carta morada con el gorro de bufón
            k.drawRect({ pos: ORIGEN, width: 46, height: 66, anchor: "center", radius: 5, color: moradoComodin, outline: { width: 2, color: COLOR_DORADO } });
            k.drawSprite({ sprite: "bufon", pos: ORIGEN, anchor: "center", scale: ESCALA_3 });
            k.drawText({ text: "x2", pos: posTextoComodin, size: 11, color: COLOR_DORADO, anchor: "center" });
          } else {
            const rojo = c.palo === "corazonCarta" || c.palo === "diamante";
            const brilla = mostrarBordes && c.cuenta;
            k.drawRect({ pos: ORIGEN, width: 46, height: 66, anchor: "center", radius: 5, color: blancoCarta, outline: { width: brilla ? 3 : 2, color: brilla ? bordeCuenta : bordeCarta } });
            k.drawText({ text: c.rango, pos: posRangoArriba, size: 14, color: rojo ? rojoCarta : negroCarta, anchor: "center" });
            k.drawText({ text: c.rango, pos: posRangoAbajo, size: 14, color: rojo ? rojoCarta : negroCarta, anchor: "center" });
            k.drawSprite({ sprite: c.palo, pos: ORIGEN, anchor: "center", scale: ESCALA_PALO });
          }
          k.popTransform();
        }
      },
    },
  ]);

  // 1) Las cartas suben y se abren en abanico
  const total = cartas.length;
  cartas.forEach((c, i) => {
    capa.wait(0.15 + i * 0.1, () => {
      sonarClick();
      const desde = c.pos;
      const lugar = i - (total - 1) / 2;
      const hasta = k.vec2(centro.x + lugar * 52, 168 + Math.abs(lugar) * 7);
      capa.tween(0, 1, 0.35, (v) => {
        c.pos = desde.lerp(hasta, v);
        c.angulo = lugar * 8 * v;
      }, k.easings.easeOutBack);
    });
  });

  // Textos que van saliendo (con un "pop")
  function textoPop(texto, y, tam, color, retraso, x = centro.x) {
    capa.wait(retraso, () => {
      const t = k.add([k.text(texto, { size: tam, align: "center" }), k.pos(x, y), k.anchor("center"), k.color(color), k.scale(0), k.timer(), k.z(402), "cartas"]);
      t.tween(0, 1, 0.3, (v) => { t.scale = k.vec2(v); }, k.easings.easeOutBack);
    });
  }
  const azul = k.rgb(90, 180, 255);
  const rojo = k.rgb(255, 90, 90);
  let momento = 0.25 + total * 0.1 + 0.3;
  textoPop(mano.nombre, 78, 26, COLOR_DORADO, momento);
  capa.wait(momento, () => { mostrarBordes = true; sonarClick(); });

  // 2) Cada carta que cuenta brinca y suma sus fichas
  let fichas = mano.fichas;
  momento += 0.45;
  for (const c of cartas) {
    if (c.comodin || !c.cuenta) continue;
    const valor = fichasDeCarta(c.rango);
    fichas += valor;
    capa.wait(momento, () => {
      sonarClick();
      capa.tween(0, 1, 0.25, (v) => { c.brinco = Math.sin(v * Math.PI) * 14; });
      const chip = k.add([k.text("+" + valor, { size: 13 }), k.pos(c.pos.x, c.pos.y - 48), k.anchor("center"), k.color(azul), k.opacity(1), k.move(k.UP, 30), k.lifespan(0.6, { fade: 0.3 }), k.z(403), "cartas"]);
    });
    momento += 0.18;
  }
  // 3) Fichas × multiplicador (y el comodín duplica)
  const mult = mano.mult * (hayComodin ? 2 : 1);
  const resultado = fichas * mult;
  momento += 0.15;
  textoPop(fichas + " fichas", 252, 18, azul, momento);
  momento += 0.3;
  textoPop("x " + mano.mult + " mult", 274, 18, rojo, momento);
  if (hayComodin) {
    momento += 0.35;
    const comodin = cartas[cartas.length - 1];
    capa.wait(momento, () => {
      sonarClick();
      capa.tween(0, 1, 0.3, (v) => { comodin.brinco = Math.sin(v * Math.PI) * 20; });
    });
    textoPop("¡Comodín! x2", 274, 14, COLOR_DORADO, momento, centro.x + 110);
  }
  momento += 0.4;
  textoPop("= " + resultado, 304, 30, COLOR_DORADO, momento);
  capa.wait(momento, () => {
    sonarClick();
    if (MANOS_DE_CARTAS.indexOf(mano) >= 6 || hayComodin) lanzarConfeti();
  });

  // 4) Premios: la primera vez de cada mano (colección), el gorro y la baraja
  momento += 0.45;
  const premios = [];
  if (!datosJuego.manosVistas.includes(mano.id)) {
    datosJuego.manosVistas.push(mano.id);
    datosJuego.monedas += mano.premio;
    premios.push("¡Mano nueva! +" + mano.premio + (mano.premio === 1 ? " moneda" : " monedas") + "  (" + datosJuego.manosVistas.length + "/" + MANOS_DE_CARTAS.length + ")");
  }
  if (!datosJuego.bufonDesbloqueado) {
    datosJuego.bufonDesbloqueado = true;
    if (!datosJuego.comprados.includes("bufon")) datosJuego.comprados.push("bufon");
    premios.push("¡Ganaste el Gorro de bufón!");
  }
  if (MANOS_DE_CARTAS.indexOf(mano) >= 7 && !datosJuego.comprados.includes("baraja")) {
    datosJuego.comprados.push("baraja");
    premios.push("¡Ganaste la decoración Baraja!");
  }
  if (premios.length) {
    guardarPartida();
    textoPop(premios.join("\n"), 116, 13, COLOR_TEXTO, momento);
    capa.wait(momento + 0.3, revisarLogros);
  }

  // Al final todo se desvanece
  capa.wait(momento + 2.4, () => {
    for (const cosa of k.get("cartas")) cosa.destroy();
  });
}

// --- El ajolote fantasma (1 en 100,000) ---
// Muy, muy rara vez, al entrar a la pecera, se oscurece todo, las luces
// parpadean y cruza un ajolote fantasma. Nada de sustos de golpe: solo misterio.
// 💡 Para PROBARLO pon PROBABILIDAD_FANTASMA = 1 (y regrésalo a 1 / 100000).
const PROBABILIDAD_FANTASMA = 1 / 100000;
function aparecerFantasma() {
  const capa = k.add([k.rect(k.width(), k.height()), k.pos(0, 0), k.color(4, 6, 16), k.opacity(0), k.fixed(), k.z(300), k.timer()]);
  // Las luces parpadean y se va oscureciendo
  capa.tween(0, 0.75, 1.2, (v) => { capa.opacity = v * (0.75 + Math.random() * 0.25); });
  const fantasma = k.add([
    k.sprite("ajolote-rosa-adulto", { frame: 0 }),
    k.pos(PECERA.izq - 40, 170),
    k.anchor("center"),
    k.scale(3.5),
    k.color(220, 235, 255),
    k.opacity(0),
    k.z(301),
    k.timer(),
  ]);
  const susurro = k.add([k.text("...", { size: 16 }), k.pos(CENTRO_X, 250), k.anchor("center"), k.color(200, 215, 255), k.opacity(0), k.z(301)]);
  capa.wait(1, () => {
    // Cruza despacio, flotando
    fantasma.tween(0, 1, 5, (v) => {
      fantasma.pos = k.vec2(PECERA.izq - 40 + v * (PECERA.der - PECERA.izq + 80), 170 + Math.sin(v * 12) * 10);
      fantasma.opacity = 0.45 * Math.sin(v * Math.PI); // aparece y desaparece
      susurro.opacity = 0.7 * Math.sin(v * Math.PI);
    });
  });
  capa.wait(6.2, () => {
    datosJuego.vioFantasma = true;
    guardarPartida();
    revisarLogros();
    capa.tween(capa.opacity, 0, 1, (v) => { capa.opacity = v; }).onEnd(() => {
      capa.destroy();
      fantasma.destroy();
      susurro.destroy();
    });
  });
}

// ===== 7b. ESCENA: TU NUEVO AJOLOTE (nombre y color) =====
// Ponerle nombre y elegir su color hace que se sienta TUYO.
// Para escribir usamos una caja de texto del navegador (<input>) escondida:
// así en el celular sale el teclado de la pantalla.
// Convierte un toque del navegador a coordenadas del juego (480 x 360).
// Con letterbox el juego se agranda y se centra dentro del canvas.
function puntoDelJuego(evento) {
  const cuadro = k.canvas.getBoundingClientRect();
  const escala = Math.min(cuadro.width / k.width(), cuadro.height / k.height());
  const sobraX = (cuadro.width - k.width() * escala) / 2;
  const sobraY = (cuadro.height - k.height() * escala) / 2;
  // toWorld: además tomamos en cuenta dónde está la cámara
  return k.toWorld(k.vec2(
    (evento.clientX - cuadro.left - sobraX) / escala,
    (evento.clientY - cuadro.top - sobraY) / escala,
  ));
}

const NOMBRES_AL_AZAR = ["Atl", "Xochi", "Axo", "Tlali", "Mochi", "Nube", "Kiki", "Lolo", "Chimal", "Rosita", "Pancho", "Meztli"];

// También sirve para ADOPTAR un compañero: irA("nuevoAjolote", { adoptar: true })
escena("nuevoAjolote", (opciones = {}) => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  const adoptando = !!opciones.adoptar;
  const precioAdopcion = PRECIOS_ADOPCION[datosJuego.companeros.length];
  // Al adoptar, sugerimos un color distinto al de tu ajolote
  const coloresUsados = [datosJuego.color, ...datosJuego.companeros.map((c) => c.color)];
  const coloresLibres = COLORES_AJOLOTE.filter((c) => !coloresUsados.includes(c.id));
  const sugerencias = coloresLibres.length ? coloresLibres : COLORES_AJOLOTE;
  let colorElegido = adoptando
    ? sugerencias[Math.floor(Math.random() * sugerencias.length)].id
    : datosJuego.color;
  let nombre = "";

  k.add([k.text(adoptando ? "¡Adopta un ajolote!" : "¡Conoce a tu ajolote!", { size: 24 }), k.pos(240, 22), k.anchor("center"), k.color(COLOR_DORADO)]);
  if (adoptando) {
    k.add([k.text("Cuesta " + precioAdopcion + " monedas · tienes " + datosJuego.monedas, { size: 11 }), k.pos(240, 42), k.anchor("center"), k.color(190, 205, 225)]);
  }

  // Vista previa: una larva (todos empiezan así) del color elegido
  const vista = k.add([
    k.sprite(spriteAjolote(colorElegido, "larva"), { anim: "nadar" }),
    k.pos(240, 72),
    k.anchor("center"),
    k.scale(4.5),
  ]);

  // --- Colores ---
  const textoDato = k.add([k.text("", { size: 12 }), k.pos(240, 196), k.anchor("center"), k.color(190, 205, 225)]);
  const muestras = COLORES_AJOLOTE.map((color, i) => {
    const muestra = k.add([
      k.rect(104, 66, { radius: 10 }),
      k.pos(66 + i * 116, 150),
      k.anchor("center"),
      k.color(40, 60, 90),
      k.outline(3, k.rgb(70, 90, 120)),
      k.area(),
      k.scale(1),
      k.timer(),
    ]);
    muestra.add([k.sprite(spriteAjolote(color.id, "larva"), { frame: 0 }), k.pos(0, -8), k.anchor("center"), k.scale(2.5)]);
    muestra.add([k.text(color.nombre, { size: 11 }), k.pos(0, 20), k.anchor("center")]);
    muestra.onClick(() => {
      sonarClick();
      apachurrar(muestra, 0.9);
      elegirColor(color.id);
    });
    return { muestra, color };
  });
  function elegirColor(id) {
    colorElegido = id;
    vista.use(k.sprite(spriteAjolote(colorElegido, "larva"), { anim: "nadar" }));
    for (const { muestra, color } of muestras) {
      muestra.outline.color = color.id === id ? COLOR_DORADO : k.rgb(70, 90, 120);
      if (color.id === id) textoDato.text = color.dato;
    }
  }
  elegirColor(colorElegido);
  // Con el teclado: flechas para cambiar de color
  k.onKeyPress("left", () => {
    const i = COLORES_AJOLOTE.findIndex((c) => c.id === colorElegido);
    elegirColor(COLORES_AJOLOTE[(i + COLORES_AJOLOTE.length - 1) % COLORES_AJOLOTE.length].id);
  });
  k.onKeyPress("right", () => {
    const i = COLORES_AJOLOTE.findIndex((c) => c.id === colorElegido);
    elegirColor(COLORES_AJOLOTE[(i + 1) % COLORES_AJOLOTE.length].id);
  });

  // --- Nombre ---
  const textoAviso = k.add([k.text("", { size: 13 }), k.pos(240, 288), k.anchor("center"), k.color(255, 150, 150)]);
  const caja = k.add([
    k.rect(230, 36, { radius: 8 }),
    k.pos(205, 246),
    k.anchor("center"),
    k.color(230, 240, 250),
    k.outline(3, k.rgb(120, 160, 210)),
    k.area(),
  ]);
  const textoNombre = caja.add([k.text("", { size: 18 }), k.anchor("center"), k.color(COLOR_TEXTO_OSCURO)]);
  crearBoton("Al azar", 385, 246, 100, () => ponerNombre(k.choose(NOMBRES_AL_AZAR)));

  // La caja de texto real del navegador (invisible)
  const entrada = document.createElement("input");
  entrada.maxLength = 12;
  entrada.autocomplete = "off";
  entrada.setAttribute("aria-label", "Nombre de tu ajolote");
  // font-size 16px: así el iPhone no hace zoom al escribir
  entrada.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;";
  document.body.appendChild(entrada);
  entrada.addEventListener("input", () => {
    nombre = entrada.value;
    textoAviso.text = "";
  });
  entrada.addEventListener("keydown", (evento) => {
    if (evento.key === "Enter") listo();
    if (evento.key === "Escape" && adoptando) irA("tienda", { pestana: "ajolotes" });
  });
  // El celular solo abre el teclado si el foco se pide DURANTE el toque,
  // por eso escuchamos el toque directo en el canvas del juego.
  // (No sirve caja.isHovering(): KAPLAY lo calcula una vez por cuadro,
  // y en el instante del toque todavía no se entera.)
  function alTocar(evento) {
    if (caja.hasPoint(puntoDelJuego(evento))) entrada.focus();
  }
  k.canvas.addEventListener("pointerup", alTocar);
  // En la compu, puedes escribir de una vez
  if (!window.matchMedia("(pointer: coarse)").matches) entrada.focus();

  function ponerNombre(texto) {
    entrada.value = texto;
    nombre = texto;
    textoAviso.text = "";
  }

  // Al salir de esta escena, quitamos la caja de texto
  k.onSceneLeave(() => {
    entrada.remove();
    k.canvas.removeEventListener("pointerup", alTocar);
    // Le regresamos el teclado al juego (si no, las teclas dejan de funcionar)
    k.canvas.focus();
  });

  // El nombre con un cursor que parpadea
  k.onUpdate(() => {
    const cursor = document.activeElement === entrada && Math.floor(k.time() * 2) % 2 === 0 ? "|" : "";
    textoNombre.text = nombre ? nombre + cursor : (cursor || "Toca para escribir");
    textoNombre.color = nombre ? COLOR_TEXTO_OSCURO : k.rgb(140, 150, 165);
  });

  function listo() {
    const limpio = nombre.trim();
    if (!limpio) {
      textoAviso.text = "¡Ponle un nombre! (o toca \"Al azar\")";
      return;
    }
    if (adoptando) {
      // Un compañero nuevo llega a la pecera (empieza como larva)
      if (datosJuego.companeros.length >= MAXIMO_COMPANEROS) { irA("acuario"); return; }
      if (datosJuego.monedas < precioAdopcion) {
        textoAviso.text = "Te faltan monedas para adoptarlo";
        return;
      }
      datosJuego.monedas -= precioAdopcion;
      datosJuego.companeros.push({ nombre: limpio, color: colorElegido, segundosBuenCuidado: 0 });
      guardarPartida();
      revisarLogros();
      irA("acuario", { bienvenida: limpio });
      return;
    }
    datosJuego.nombre = limpio;
    datosJuego.color = colorElegido;
    guardarPartida();
    // La primera vez te explicamos cómo se juega
    irA(datosJuego.vioInstrucciones ? "acuario" : "ayuda");
  }
  if (adoptando) {
    crearBoton("¡Adoptar!", 300, 330, 160, listo);
    crearBoton("Cancelar", 130, 330, 120, () => irA("tienda", { pestana: "ajolotes" }));
  } else {
    crearBoton("¡Listo!", 240, 330, 160, listo);
  }
});

// ===== 8. ESCENA DEL ACUARIO (juego principal) =====
escena("acuario", (opciones = {}) => {
  detenerMusicaMinijuegos(); // al volver a la pecera, se apaga
  cargarMusicaMinijuegos();  // la vamos cargando para que esté lista al jugar
  // ¿Nunca ha visto cómo se juega? (partidas de antes de que existiera la ayuda)
  if (!datosJuego.vioInstrucciones) {
    irA("ayuda");
    return;
  }

  // --- Fondo de la pecera (¡vivo!) ---
  // ⚡ OPTIMIZACIÓN: en vez de crear muchos objetos (agua, rayos de luz, plantas,
  // piedritas, partículas, burbujas, decoraciones), UN solo objeto los dibuja a todos.
  // z(-1) lo pone hasta atrás, como el fondo de un escenario.
  const ANCHO_PECERA = PECERA.der - PECERA.izq;
  const ALTO_AGUA = ARENA_Y - PECERA.arriba;
  const posAgua = k.vec2(PECERA.izq, PECERA.arriba);
  const posArena = k.vec2(PECERA.izq, ARENA_Y);
  const posTemporal = k.vec2(0, 0); // se reutiliza para dibujar muchas cosas
  const colorBurbuja = k.rgb(200, 240, 255);
  const colorVidrio = k.rgb(190, 230, 255);
  // Arena y agua del color que elegiste en la tienda
  const arenaElegida = ARENAS[datosJuego.arenaPuesta] || ARENAS.dorada;
  const aguaElegida = AGUAS[datosJuego.aguaPuesta] || AGUAS.azul;
  const colorArena = k.rgb(...arenaElegida.arena); // "..." reparte la lista [r, g, b]
  const colorArenaOscura = k.rgb(...arenaElegida.oscura);
  const colorArenaClara = k.rgb(...arenaElegida.clara);
  const colorPlanta = k.rgb(70, 160, 90);
  const colorPlanta2 = k.rgb(90, 185, 105);
  const colorBlanco = k.rgb(255, 255, 255);
  const colorPlancton = k.rgb(120, 255, 230);
  const colorNoche = k.rgb(8, 16, 48);
  const colorAtardecer = k.rgb(255, 140, 80);
  // Agua: [arriba, abajo] de día y de noche (se mezclan según la hora)
  const aguaDia = [k.rgb(...aguaElegida.arriba), k.rgb(...aguaElegida.abajo)];
  const aguaNoche = [k.rgb(30, 55, 105), k.rgb(10, 22, 55)];
  const rayoDia = k.rgb(255, 250, 215);
  const rayoNoche = k.rgb(170, 195, 255);
  const FRANJAS_AGUA = 8;
  const colores = { clave: null, franjas: [], rayo: null, mota: null }; // colores ya calculados

  // Números "al azar" que siempre salen iguales (semilla fija),
  // así las piedritas no cambian de lugar cada vez que entras.
  let semilla = 7;
  const azarFijo = (a, b) => {
    semilla = (semilla * 16807) % 2147483647;
    return a + (b - a) * (semilla / 2147483647);
  };
  // ⚡ Las piedritas y partículas son cuadritos (pixel art): los círculos
  // y las esquinas redondas cuestan mucho más de dibujar.
  const piedritas = Array.from({ length: 28 }, () => ({
    pos: k.vec2(azarFijo(PECERA.izq + 6, PECERA.der - 6), azarFijo(ARENA_Y + 4, PECERA.abajo - 4)),
    tam: Math.round(azarFijo(2, 5)),
    color: azarFijo(0, 1) < 0.5 ? colorArenaOscura : colorArenaClara,
  }));
  const plantas = [60, 160, 350, 440].map((x, i) => ({
    x: x * ESTIRAR_X + 5, alto: 50 + i * 8, fase: i * 1.7, segmentos: 7,
  }));
  const rayos = [
    { x: 100 * ESTIRAR_X, ancho: 30, fase: 0 },
    { x: 215 * ESTIRAR_X, ancho: 44, fase: 2.1 },
    { x: 340 * ESTIRAR_X, ancho: 26, fase: 4.2 },
  ];
  const motas = Array.from({ length: 16 }, () => ({
    x: azarFijo(PECERA.izq + 10, PECERA.der - 10),
    y: azarFijo(PECERA.arriba + 10, ARENA_Y - 10),
    vel: azarFijo(3, 9),
    fase: azarFijo(0, 6),
    radio: azarFijo(0.8, 1.8),
  }));

  // Solo las decoraciones que el jugador puso en la pecera
  const decoraciones = ARTICULOS
    .filter((articulo) => datosJuego.decoracionesPuestas.includes(articulo.id))
    .map((articulo) => ({ sprite: articulo.id, pos: k.vec2(articulo.x, ARENA_Y + 6) }));

  k.add([
    k.z(-1),
    {
      draw() {
        const t = k.time();
        const noche = factorNoche();
        const atardecer = factorAtardecer();

        // ⚡ Los colores según la hora cambian muy despacio: los calculamos
        // solo cuando la hora cambia, no 60 veces por segundo.
        const franjas = modoLigero ? 4 : FRANJAS_AGUA;
        const claveColores = noche.toFixed(3) + "|" + franjas;
        if (claveColores !== colores.clave) {
          const arriba = aguaDia[0].lerp(aguaNoche[0], noche);
          const abajo = aguaDia[1].lerp(aguaNoche[1], noche);
          colores.clave = claveColores;
          colores.franjas = Array.from({ length: franjas }, (_, i) => arriba.lerp(abajo, i / (franjas - 1)));
          colores.rayo = rayoDia.lerp(rayoNoche, noche);
          colores.mota = colorBlanco.lerp(colorPlancton, noche);
        }

        // 1. Agua en franjas: más clara arriba (entra la luz) y más oscura abajo
        const altoFranja = ALTO_AGUA / franjas;
        for (let i = 0; i < franjas; i++) {
          posTemporal.x = PECERA.izq;
          posTemporal.y = PECERA.arriba + i * altoFranja;
          k.drawRect({ pos: posTemporal, width: ANCHO_PECERA, height: altoFranja + 1, color: colores.franjas[i] });
        }

        // 2. Rayos de luz (de sol o de luna) que se mueven despacito
        // (En modo ligero nos los saltamos: son grandes y transparentes, lo más pesado)
        const colorRayo = colores.rayo;
        for (const rayo of modoLigero ? [] : rayos) {
          posTemporal.x = rayo.x + Math.sin(t * 0.3 + rayo.fase) * 12;
          posTemporal.y = PECERA.arriba;
          const brillo = (0.06 + 0.035 * Math.sin(t * 0.7 + rayo.fase)) * (1 - 0.35 * noche);
          k.drawRect({ pos: posTemporal, width: rayo.ancho, height: ALTO_AGUA, angle: 12, color: colorRayo, opacity: brillo });
        }

        // 3. Plantas que se mecen: cada pedacito se mueve un poco más que el de abajo
        for (const planta of plantas) {
          const segmentos = modoLigero ? 3 : planta.segmentos;
          const altoPedazo = planta.alto / segmentos;
          for (let p = 0; p < segmentos; p++) {
            const ancho = 11 - p * 0.9;
            posTemporal.x = planta.x + Math.sin(t * 1.3 + planta.fase + p * 0.45) * p * 1.2 - ancho / 2;
            posTemporal.y = ARENA_Y - (p + 1) * altoPedazo;
            k.drawRect({ pos: posTemporal, width: ancho, height: altoPedazo + 1, color: p % 2 ? colorPlanta2 : colorPlanta });
          }
        }

        // 4. Arena con piedritas
        k.drawRect({ pos: posArena, width: ANCHO_PECERA, height: PECERA.abajo - ARENA_Y, color: colorArena });
        for (const piedra of piedritas) {
          k.drawRect({ pos: piedra.pos, width: piedra.tam, height: piedra.tam, color: piedra.color });
        }
        for (const deco of decoraciones) {
          k.drawSprite({ sprite: deco.sprite, pos: deco.pos, anchor: "bot", scale: ESCALA_3 });
        }

        // 5. Burbujas que suben sin parar (moviéndose de lado)
        for (let i = 0; i < 5; i++) {
          posTemporal.x = PECERA.izq + (50 + i * 85) * ESTIRAR_X + Math.sin(t * 2 + i) * 4;
          posTemporal.y = ARENA_Y - ((t * 35 + i * 53) % ALTO_AGUA);
          k.drawCircle({ pos: posTemporal, radius: 4, color: colorBurbuja, opacity: 0.55 });
        }

        // 6. Partículas flotando. De noche se vuelven plancton que brilla.
        const colorMota = colores.mota;
        for (const mota of modoLigero ? [] : motas) {
          posTemporal.x = mota.x + Math.sin(t * 0.4 + mota.fase) * 10;
          posTemporal.y = ARENA_Y - ((ARENA_Y - mota.y + t * mota.vel) % ALTO_AGUA);
          const brilloNoche = 0.35 + 0.45 * Math.max(0, Math.sin(t * 1.8 + mota.fase));
          const opacidad = 0.22 * (1 - noche) + brilloNoche * noche;
          const tamMota = mota.radio * 2 + noche * 1.5;
          k.drawRect({ pos: posTemporal, width: tamMota, height: tamMota, color: colorMota, opacity: opacidad });
        }

        // 7. Tinte de la hora: naranja al atardecer, azul oscuro de noche
        if (atardecer > 0) {
          k.drawRect({ pos: posAgua, width: ANCHO_PECERA, height: PECERA.abajo - PECERA.arriba, color: colorAtardecer, opacity: 0.13 * atardecer });
        }
        if (noche > 0) {
          k.drawRect({ pos: posAgua, width: ANCHO_PECERA, height: PECERA.abajo - PECERA.arriba, color: colorNoche, opacity: 0.32 * noche });
        }

        // 8. Superficie del agua: una línea brillante que ondula
        for (let x = 0; x < (modoLigero ? 0 : ANCHO_PECERA); x += 8) {
          posTemporal.x = PECERA.izq + x;
          posTemporal.y = PECERA.arriba + 3 + Math.sin(t * 2.2 + x * 0.06) * 1.6;
          k.drawRect({ pos: posTemporal, width: 8, height: 2, color: colorBlanco, opacity: 0.3 });
        }

        // 9. Vidrio de la pecera con un reflejo
        posTemporal.x = PECERA.der - 26;
        posTemporal.y = PECERA.arriba + 8;
        k.drawRect({ pos: posTemporal, width: 6, height: 70, color: colorBlanco, opacity: 0.12, radius: 3 });
        k.drawRect({
          pos: posAgua, width: ANCHO_PECERA, height: PECERA.abajo - PECERA.arriba,
          fill: false, outline: { width: 4, color: colorVidrio },
        });
      },
    },
  ]);

  // --- Plantas de monedas (las que compraste) ---
  // Las monedas que van dando cuelgan de la planta: tócala para cosecharlas.
  for (const planta of PLANTAS) {
    if (datosJuego.plantas[planta.id]) crearPlantaDeMonedas(planta);
  }
  function crearPlantaDeMonedas(planta) {
    const mia = datosJuego.plantas[planta.id];
    const escala = 0.8 + mia.nivel * 0.2;          // crece con el nivel
    const medidas = MEDIDAS_PLANTA[planta.id];
    const alto = medidas.alto * escala;
    const ancho = medidas.ancho * escala;
    const base = k.vec2(planta.x * ESTIRAR_X, ARENA_Y + 6);
    const colorRango = k.rgb(...RANGOS[planta.rango].color);
    // Lugares para las monedas colgando (en espiral, en la parte de arriba de la planta)
    const lugaresMoneda = Array.from({ length: 12 }, (_, i) => {
      const angulo = i * 2.4;
      const distancia = Math.sqrt((i + 0.5) / 12);
      return k.vec2(Math.cos(angulo) * distancia * ancho * 0.38, -alto * 0.62 + Math.sin(angulo) * distancia * alto * 0.3);
    });
    const posDibujo = k.vec2(0, 0);
    const posTexto = k.vec2(0, -alto - 10);
    const objeto = k.add([
      k.rect(ancho, alto + 6), // zona para tocarla (invisible)
      k.opacity(0),
      k.pos(base),
      k.anchor("bot"),
      k.area(),
      k.z(-1),
      "planta",
      {
        draw() {
          const t = k.time();
          dibujarPlanta(planta.id, escala, t);
          // Las plantas de rango alto brillan un poquito (destellos del color de su rango)
          if (planta.rango === "epica" || planta.rango === "legendaria") {
            for (let i = 0; i < 3; i++) {
              const brillo = Math.max(0, Math.sin(t * 2.2 + i * 2.1));
              posDibujo.x = (azarDe(i + 7) - 0.5) * ancho * 0.8;
              posDibujo.y = -alto * (0.3 + azarDe(i + 11) * 0.6);
              k.drawRect({ pos: posDibujo, width: 2 + brillo * 2, height: 2 + brillo * 2, anchor: "center", angle: 45, color: colorRango, opacity: brillo * 0.9 });
            }
          }
          // Monedas colgando (giran)
          const visibles = Math.min(mia.monedas, lugaresMoneda.length);
          for (let i = 0; i < visibles; i++) {
            const giro = Math.max(0.25, Math.abs(Math.cos(t * 3 + i)));
            k.drawSprite({ sprite: "moneda", pos: lugaresMoneda[i], anchor: "center", scale: k.vec2(1.3 * giro, 1.3) });
          }
          if (mia.monedas >= planta.niveles[mia.nivel - 1].maximo) {
            textoRapido("planta-llena-" + planta.id, { text: "¡Lleno!", pos: posTexto, size: 11, color: COLOR_DORADO, anchor: "center" });
          } else if (mia.monedas > lugaresMoneda.length) {
            textoRapido("planta-cuantas-" + planta.id, { text: String(mia.monedas), pos: posTexto, size: 11, color: COLOR_DORADO, anchor: "center" });
          }
        },
      },
    ]);
    objeto.onClick(() => {
      const cuantas = mia.monedas;
      if (cuantas === 0) {
        const nivel = planta.niveles[mia.nivel - 1];
        mostrarMensaje(planta.nombre + ": " + planta.monedasPorCosecha + " cada " + nivel.minutos + " min");
        return;
      }
      sonarClick();
      mia.monedas = 0;
      datosJuego.monedas += cuantas;
      guardarPartida();
      revisarLogros();
      k.add(crearTextoFlotante("+" + cuantas, base.x, base.y - alto - 4, COLOR_DORADO));
      // Las monedas vuelan al contador, una tras otra
      const desde = k.vec2(base.x, base.y - alto * 0.6);
      const hasta = k.vec2(posIconoMoneda.x + 8, posIconoMoneda.y + 8);
      for (let i = 0; i < Math.min(cuantas, 12); i++) {
        k.wait(i * 0.07, () => {
          const voladora = k.add([k.sprite("moneda"), k.pos(desde), k.anchor("center"), k.scale(1.6), k.z(150)]);
          k.tween(0, 1, 0.55, (avance) => {
            const punto = desde.lerp(hasta, avance);
            voladora.pos = k.vec2(punto.x, punto.y - Math.sin(avance * Math.PI) * 50);
          }, k.easings.easeInOutQuad).onEnd(() => {
            voladora.destroy();
            popContador = 1;
          });
        });
      }
    });
  }

  // --- Paredes invisibles a los lados de la pecera ---
  k.add(crearPared(PECERA.izq, "izquierda"));
  k.add(crearPared(PECERA.der - 10, "derecha"));

  // --- El ajolote (con SU color y SU etapa) ---
  const etapa = ETAPAS[etapaActual()];
  const escalaBase = k.vec2(etapa.escala); // su tamaño normal (se apachurra y regresa a este)
  const ajolote = k.add([
    k.sprite(spriteAjolote(), { anim: "nadar" }),
    k.pos(CENTRO_X, 180),
    k.anchor("center"),
    k.scale(escalaBase),
    k.area({ isSensor: true }),
    k.health(datosJuego.salud, 100), // vida: empieza con la salud guardada
    k.timer(),                       // su propio reloj para wait() y tween()
    "ajolote",
  ]);

  // --- Sombrero (si trae uno puesto) ---
  // El sombrero es "hijo" del ajolote: lo sigue a todos lados
  // y crece con él (hereda su escala).
  // Posiciones del sombrero sobre la cabeza (en píxeles del dibujo),
  // mirando a la derecha y a la izquierda.
  // (Cambian según la etapa: la cabeza de la larva está en otro lugar)
  const SOMBRERO_DERECHA = k.vec2(etapa.sombrero[0], etapa.sombrero[1]);
  const SOMBRERO_IZQUIERDA = k.vec2(-etapa.sombrero[0], etapa.sombrero[1]);
  let sombrero = null;
  if (datosJuego.sombreroPuesto) {
    sombrero = ajolote.add([
      k.sprite(datosJuego.sombreroPuesto),
      k.pos(SOMBRERO_DERECHA),
      k.anchor("bot"),
    ]);
  }

  let direccion = 1;          // 1 = derecha, -1 = izquierda
  let bocadoActual = null;    // el bocado que está persiguiendo
  let estadoAnimo = "nadar";
  let tiempoFeliz = 0;        // segundos que dura feliz después de saludarlo
  const VELOCIDAD_NADO = 50;
  const VELOCIDAD_PERSEGUIR = 90;
  const ALTURA_NADO = 180;

  // onUpdate se ejecuta en cada fotograma (unas 60 veces por segundo).
  let destino = null;         // lugar del agua que tocaste (o null)

  let comiendo = false;       // ¿se está comiendo algo ahorita?
  let proximoParpadeo = k.rand(1.5, 4);   // segundos para el siguiente parpadeo
  let proximaBurbuja = k.rand(2, 4);      // segundos para la siguiente burbujita

  ajolote.onUpdate(() => {
    // --- Parpadear de vez en cuando (como un ser vivo) ---
    proximoParpadeo -= k.dt();
    if (proximoParpadeo <= 0) {
      proximoParpadeo = k.rand(2.5, 5.5);
      if (!comiendo && estadoAnimo === "nadar" && tiempoFeliz <= 0) {
        ajolote.play("parpadeo");
        ajolote.wait(0.14, () => {
          if (!comiendo && estadoAnimo === "nadar") ajolote.play("nadar");
        });
      }
    }
    // --- Soltar una burbujita por la boca ---
    proximaBurbuja -= k.dt();
    if (proximaBurbuja <= 0) {
      proximaBurbuja = modoLigero ? k.rand(6, 9) : k.rand(2.5, 5);
      const lado = ajolote.flipX ? -1 : 1;
      k.add(crearBurbujita(
        ajolote.pos.x + lado * etapa.boca[0] * etapa.escala,
        ajolote.pos.y - 4,
        k.rand(1.8, 3),
      ));
    }

    // De noche nada más rápido (los ajolotes son más activos de noche)
    const velocidad = VELOCIDAD_NADO * (1 + 0.5 * factorNoche());

    if (comiendo) {
      // Mientras come se queda quieto, masticando
    } else if (bocadoActual) {
      // Si hay comida, nada directo hacia ella
      ajolote.moveTo(bocadoActual.pos, VELOCIDAD_PERSEGUIR);
      ajolote.flipX = bocadoActual.pos.x < ajolote.pos.x;
    } else if (destino) {
      // Si tocaste el agua, va a ver qué hay ahí
      ajolote.moveTo(destino, VELOCIDAD_PERSEGUIR);
      ajolote.flipX = destino.x < ajolote.pos.x;
      // dist() mide la distancia entre dos puntos
      if (ajolote.pos.dist(destino) < 3) {
        direccion = ajolote.flipX ? -1 : 1; // sigue nadando hacia el mismo lado
        destino = null;
      }
    } else {
      // Si no, nada de lado a lado subiendo y bajando suave.
      // La velocidad vertical es mayor mientras más lejos está de la altura deseada.
      const alturaDeseada = ALTURA_NADO + Math.sin(k.time() * 2) * 12;
      // move() ya multiplica por dt (el "tic" del reloj entre fotogramas),
      // así la velocidad es igual en cualquier computadora.
      ajolote.move(direccion * velocidad, (alturaDeseada - ajolote.pos.y) * 3);
      ajolote.flipX = direccion < 0; // voltea el dibujo según hacia dónde nada
    }
    // El sombrero se voltea junto con el ajolote (solo cuando cambia de lado)
    if (sombrero && sombrero.flipX !== ajolote.flipX) {
      sombrero.flipX = ajolote.flipX;
      // ⚠️ En v4000 la posición se cambia ASIGNANDO "pos" completa.
      // Si solo cambias pos.x, el motor no se entera y no lo redibuja.
      sombrero.pos = ajolote.flipX ? SOMBRERO_IZQUIERDA : SOMBRERO_DERECHA;
    }
  });

  // COLISIÓN 1: el ajolote toca una pared → cambia de dirección
  ajolote.onCollide("pared", (pared) => {
    direccion = pared.lado === "izquierda" ? 1 : -1;
  });

  // COLISIÓN 2: el ajolote toca el bocado → se lo come poco a poco
  ajolote.onCollide("bocado", (bocado) => {
    if (comiendo || bocado.comiendo) return;
    empezarAComer(bocado);
  });

  // --- ANIMACIÓN DE COMER ---
  // Dura lo mismo que el sonido (1.5 s). En cada mordida del audio:
  // la comida se hace más chica, el ajolote se apachurra y salen migajas.
  const cuadroMiga = k.getSprite("miga").data.frames[0];

  function empezarAComer(bocado) {
    comiendo = true;
    destino = null;
    bocado.comiendo = true; // deja de hundirse

    // La comida se queda pegada a la boca del ajolote.
    // Con anchor "left" (o "right") se hace chica HACIA la boca,
    // como si se la fuera metiendo.
    const lado = ajolote.flipX ? -1 : 1;
    const boca = ajolote.pos.add(lado * etapa.boca[0] * etapa.escala, etapa.boca[1] * etapa.escala);
    bocado.anchor = lado > 0 ? "left" : "right";
    bocado.pos = boca;
    const tamanoInicial = bocado.scale.x;

    // Las migajas: SOLO son de adorno (no hacen nada en el juego).
    // Viven 1.5 s, se van haciendo transparentes y se hunden despacito.
    const migajas = k.add([
      k.pos(boca),
      k.particles({
        max: 60,
        lifeTime: [1.5, 1.5],
        speed: [25, 70],
        acceleration: [k.vec2(0, 15), k.vec2(0, 35)], // se hunden
        damping: [1.5, 3],                            // el agua las frena
        scales: [1.5, 1],
        colors: bocado.colores,                       // del color de la comida
        opacities: [1, 0],                            // se disuelven
        texture: cuadroMiga.tex,
        quads: [cuadroMiga.q],
      }, {
        direction: lado > 0 ? 0 : 180, // salen hacia donde mira
        spread: 110,
      }),
      k.z(6),
    ]);

    sonar("comer"); // sin sonido, la animación funciona igual

    // Programamos cada mordida en el segundo exacto en que suena
    MORDIDAS.forEach((mordida, numero) => {
      ajolote.wait(mordida.tiempo, () => {
        // Cuánto queda de comida: después de la última mordida, nada
        const queda = 1 - (numero + 1) / MORDIDAS.length;
        ajolote.tween(bocado.scale, k.vec2(tamanoInicial * queda), 0.08, (escala) => {
          if (bocado.exists()) bocado.scale = escala;
        });
        // Más migajas y más apachurrón en las mordidas fuertes
        migajas.emit(Math.round(3 + mordida.fuerza * 7));
        const apachurron = 0.3 * mordida.fuerza;
        ajolote.tween(k.vec2(etapa.escala * (1 + apachurron / 3), etapa.escala * (1 - apachurron / 3)), escalaBase, 0.16, (escala) => {
          ajolote.scale = escala;
        }, k.easings.easeOutQuad);
        // Abre y cierra la boca
        ajolote.play("feliz");
        ajolote.wait(0.09, () => { if (comiendo) ajolote.play("nadar"); });
      });
    });

    ajolote.wait(DURACION_COMER, () => terminarDeComer(bocado));
    // Borramos el emisor cuando ya se disolvieron las últimas migajas
    ajolote.wait(DURACION_COMER + 1.6, () => migajas.destroy());
  }

  function terminarDeComer(bocado) {
    bocado.destroy();
    bocadoActual = null;
    comiendo = false;
    estadoAnimo = ""; // para que vuelva a elegir su cara
    datosJuego.alimentado = Math.min(100, datosJuego.alimentado + 25);
    datosJuego.salud = Math.min(100, datosJuego.salud + 5);
    datosJuego.comidasDadas++;
    if (!datosJuego.comidasProbadas.includes(bocado.tipo)) datosJuego.comidasProbadas.push(bocado.tipo);
    mostrarMensaje("¡Ñam! " + nombreAjolote() + " se comió " + bocado.nombre);
    revisarLogros();
  }

  // Si la vida llega a 0, termina el juego
  ajolote.onDeath(() => {
    irA("despedida");
  });

  // --- Interactuar con el ajolote ---
  // Las partículas son como confeti: muchas piezas pequeñas
  // que el motor maneja de golpe.
  // ⚡ OPTIMIZACIÓN: particles() es mucho más rápido que crear
  // y destruir un objeto por cada corazón.
  // En v4000 cada cuadro del sprite guarda su textura (tex) y su recorte (q).
  const cuadroCorazon = k.getSprite("corazon").data.frames[0];
  const corazones = k.add([
    k.pos(0, 0),
    k.particles({
      max: 30,
      lifeTime: [0.8, 1.3],            // cuánto vive cada corazón (segundos)
      speed: [60, 120],
      acceleration: [k.vec2(0, -30), k.vec2(0, -60)], // flotan hacia arriba
      scales: [2, 3],
      opacities: [1, 0],                // se desvanecen
      texture: cuadroCorazon.tex,
      quads: [cuadroCorazon.q],
    }, {
      direction: -90,                   // -90 = hacia arriba
      spread: 80,
    }),
    k.z(50),
  ]);

  // OJO: en la vida real a los ajolotes NO se les toca,
  // porque su piel es muy delicada. Aquí solo lo "saludamos".
  function saludarAjolote() {
    if (tiempoFeliz > 1) return; // pequeña espera para no repetir sin parar
    tiempoFeliz = 1.8;
    datosJuego.saludosTotales++;
    datosJuego.animo = Math.min(100, datosJuego.animo + 12);

    // Cada saludo cuenta para que la moneda llegue antes
    if (datosJuego.saludosParaMoneda < SALUDOS_PARA_ACELERAR) {
      datosJuego.saludosParaMoneda++;
      if (datosJuego.saludosParaMoneda === SALUDOS_PARA_ACELERAR) {
        mostrarMensaje("¡Moneda acelerada: llega a los 5 min!");
      }
    }
    ajolote.play("feliz");
    estadoAnimo = "feliz";

    // Corazones salen desde el ajolote
    corazones.pos = ajolote.pos.add(0, -20);
    corazones.emit(6);

    // Un tween es una animación de un valor a otro,
    // como una liga que se estira y regresa.
    // Aquí el ajolote se "aplasta" y rebota.
    ajolote.tween(k.vec2(etapa.escala * 1.27, etapa.escala * 0.8), escalaBase, 0.5, (escala) => {
      ajolote.scale = escala;
    }, k.easings.easeOutElastic);
  }
  ajolote.onClick(saludarAjolote);

  // --- Mensajes cortos ---
  const textoMensaje = k.add([k.text("", { size: 18 }), k.pos(CENTRO_X, 262), k.anchor("center"), k.z(100)]);
  function mostrarMensaje(texto) {
    textoMensaje.text = texto;
    // Usamos el reloj del ajolote: si él desaparece, el temporizador también.
    ajolote.wait(2, () => { textoMensaje.text = ""; });
  }

  // --- LOS COMPAÑEROS: los otros ajolotes que adoptaste ---
  // Cada uno nada a su propia altura (así no se amontonan) y de lado a lado.
  // Crecen igual que el tuyo. Si los tocas, te saludan.
  const ALTURAS_COMPANEROS = [128, 228, 152];
  const companeros = datosJuego.companeros.slice(0, MAXIMO_COMPANEROS).map(crearCompanero);
  function crearCompanero(datos, i) {
    const etapaId = etapaDe(datos.segundosBuenCuidado);
    const etapaC = ETAPAS[etapaId];
    const escalaC = k.vec2(etapaC.escala);
    const alturaBase = ALTURAS_COMPANEROS[i];
    const companero = k.add([
      k.sprite(spriteAjolote(datos.color, etapaId), { anim: "nadar" }),
      k.pos(PECERA.izq + 60 + ((i * 151 + 70) % (ANCHO_PECERA - 120)), alturaBase),
      k.anchor("center"),
      k.scale(escalaC),
      k.area(),
      k.timer(),
      "companero",
      {
        datos, etapaId,
        direccion: i % 2 ? -1 : 1,
        velocidad: 34 + i * 8,     // cada uno a su ritmo
        fase: i * 2.1,
        feliz: 0,                  // segundos que le dura la carita feliz
        parpadeoHasta: 0,
        proximoParpadeo: k.rand(1.5, 4),
        cara: "nadar",
      },
    ]);
    companero.onUpdate(() => {
      // Nada de lado a lado (de noche, más rápido) y sube y baja suave
      const vel = companero.velocidad * (1 + 0.5 * factorNoche());
      let x = companero.pos.x + companero.direccion * vel * k.dt();
      if (x > PECERA.der - 35) { x = PECERA.der - 35; companero.direccion = -1; }
      if (x < PECERA.izq + 35) { x = PECERA.izq + 35; companero.direccion = 1; }
      companero.pos = k.vec2(x, alturaBase + Math.sin(k.time() * 1.6 + companero.fase) * 8);
      companero.flipX = companero.direccion < 0;
      companero.feliz = Math.max(0, companero.feliz - k.dt());
      // Parpadea de vez en cuando
      companero.proximoParpadeo -= k.dt();
      if (companero.proximoParpadeo <= 0) {
        companero.proximoParpadeo = k.rand(2.5, 5.5);
        companero.parpadeoHasta = k.time() + 0.14;
      }
      // Su cara depende de cómo está la pecera (comparten el agua y la comida)
      let cara = "nadar";
      if (companero.feliz > 0) cara = "feliz";
      else if (datosJuego.alimentado < 30 || calcularLimpieza() < 40 || datosJuego.animo < 25) cara = "triste";
      else if (k.time() < companero.parpadeoHasta) cara = "parpadeo";
      if (cara !== companero.cara) {
        companero.cara = cara;
        companero.play(cara);
      }
    });
    // Tocarlo: te saluda (y sube un poquito el ánimo de la pecera)
    companero.onClick(() => {
      if (companero.feliz > 1) return;
      companero.feliz = 1.8;
      datosJuego.saludosTotales++;
      datosJuego.animo = Math.min(100, datosJuego.animo + 4);
      corazones.pos = companero.pos.add(0, -16);
      corazones.emit(4);
      mostrarMensaje("¡Hola, " + datos.nombre + "!");
      companero.tween(k.vec2(etapaC.escala * 1.27, etapaC.escala * 0.8), escalaC, 0.5, (escala) => {
        companero.scale = escala;
      }, k.easings.easeOutElastic);
    });
    // ¿Creció mientras no estabas? Te avisamos
    if (datos.etapaVista && datos.etapaVista !== etapaId) {
      k.wait(1 + i * 2.2, () => mostrarMensaje(datos.nombre + " creció: ¡ahora es " + etapaC.nombre.toLowerCase() + "!"));
    }
    datos.etapaVista = etapaId;
    return companero;
  }

  // Si acabas de adoptar uno, le damos la bienvenida
  if (opciones.bienvenida) {
    const nuevo = companeros[companeros.length - 1];
    k.wait(0.4, () => {
      mostrarMensaje("¡Bienvenido, " + opciones.bienvenida + "!");
      if (nuevo) {
        nuevo.feliz = 2.5;
        corazones.pos = nuevo.pos.add(0, -16);
        corazones.emit(12);
      }
    });
  }

  // --- Manchas de suciedad ---
  function agregarMancha() {
    const x = k.rand(PECERA.izq + 30, PECERA.der - 30);
    const y = k.rand(PECERA.arriba + 25, ARENA_Y - 20);
    const mancha = k.add(crearMancha(x, y));
    // "Brota" con un rebote
    mancha.tween(0, 3, 0.4, (tam) => { mancha.tam = tam; }, k.easings.easeOutBack);
  }
  // Volvemos a poner las manchas que había antes de salir de la escena
  // (o las que aparecieron mientras no estabas)
  for (let i = 0; i < datosJuego.manchas; i++) agregarMancha();
  // Las manchas nuevas las agrega ponerAlDia() en los datos;
  // en "El paso del tiempo" (abajo) dibujamos las que falten.

  // LIMPIAR: click sobre una mancha, SOLO si el click fue dentro de la pecera
  k.onClick("mancha", (mancha) => {
    if (!estaEnPecera(k.mousePos()) || mancha.limpiando) return;
    mancha.limpiando = true;
    mancha.unuse("area"); // ya no se puede volver a tocar
    datosJuego.manchas = Math.max(0, datosJuego.manchas - 1);
    // ¡Explota en burbujas! Salen disparadas hacia todos lados
    for (let i = 0; i < 8; i++) {
      const angulo = (i / 8) * Math.PI * 2;
      const empuje = k.vec2(Math.cos(angulo), Math.sin(angulo)).scale(k.rand(60, 110));
      k.add(crearBurbujita(mancha.pos.x, mancha.pos.y, k.rand(1.5, 3.5), empuje));
    }
    // Se encoge y desaparece
    mancha.tween(mancha.tam, 0, 0.25, (tam) => { mancha.tam = tam; }, k.easings.easeInBack)
      .onEnd(() => mancha.destroy());
    revisarLogros();
  });

  // --- Alimentar ---
  function soltarBocado() {
    if (bocadoActual) return; // ya hay uno en el agua
    // Darle de más ensucia el agua (¡como en la vida real!)
    if (datosJuego.alimentado > 90) {
      mostrarMensaje("¡Ya está lleno!");
      return;
    }
    // k.choose() escoge un elemento al azar de una lista
    const bocado = k.add(crearBocado(k.rand(PECERA.izq + 40, PECERA.der - 40), k.choose(COMIDAS)));
    // El bocado se hunde despacio hasta la arena
    bocado.onUpdate(() => {
      if (bocado.comiendo) return; // ya está en la boca del ajolote
      if (bocado.pos.y < ARENA_Y - 8) bocado.move(0, 40);
    });
    bocadoActual = bocado;
  }

  // --- Monedas que caen en la pecera ---
  const PISO_MONEDA = ARENA_Y - 6;
  function soltarMoneda(x, y) {
    const moneda = k.add(crearMoneda(x, y));
    // Se hunde (el agua no la deja ir muy rápido) y rebota al llegar a la arena
    moneda.onUpdate(() => {
      if (moneda.recogida || moneda.quieta) return;
      moneda.velocidadY = Math.min(moneda.velocidadY + 140 * k.dt(), 75);
      let y = moneda.pos.y + moneda.velocidadY * k.dt();
      if (y >= PISO_MONEDA) {
        y = PISO_MONEDA;
        if (moneda.velocidadY > 25) {
          moneda.velocidadY = -moneda.velocidadY * 0.45; // ¡boing!
          k.add(crearBurbujita(moneda.pos.x, PISO_MONEDA, 1.5));
        } else {
          moneda.velocidadY = 0;
          moneda.quieta = true;
        }
      }
      moneda.pos = k.vec2(moneda.pos.x, y);
    });
  }
  let popContador = 0; // para que el contador de monedas "salte" al llegar una
  // Volvemos a poner las monedas que no recogiste (ya en la arena)
  for (let i = 0; i < datosJuego.monedasEnPecera; i++) {
    soltarMoneda(k.rand(PECERA.izq + 30, PECERA.der - 30), ARENA_Y - 6);
  }

  // RECOGER: click sobre una moneda dentro de la pecera
  k.onClick("moneda", (moneda) => {
    if (!estaEnPecera(k.mousePos()) || moneda.recogida) return;
    moneda.recogida = true;
    moneda.unuse("area"); // ya no se puede volver a tocar
    k.add(crearTextoFlotante("+1", moneda.pos.x, moneda.pos.y - 15, COLOR_DORADO));
    datosJuego.monedas++;
    datosJuego.monedasEnPecera--;
    datosJuego.monedasRecogidas++;
    revisarLogros();
    // ¡Vuela al contador de monedas! (en curva, como si la lanzaras)
    const desde = moneda.pos;
    const hasta = k.vec2(posIconoMoneda.x + 8, posIconoMoneda.y + 8);
    moneda.use(k.z(150)); // por encima de las barras
    k.tween(0, 1, 0.6, (avance) => {
      const punto = desde.lerp(hasta, avance);
      moneda.pos = k.vec2(punto.x, punto.y - Math.sin(avance * Math.PI) * 60);
    }, k.easings.easeInOutQuad).onEnd(() => {
      moneda.destroy();
      popContador = 1;
    });
  });

  // ¿Cayó una moneda nueva? ponerAlDia() la cuenta en los datos;
  // aquí solo la dibujamos cayendo desde arriba.
  function revisarMoneda() {
    if (k.get("moneda").length < datosJuego.monedasEnPecera) {
      soltarMoneda(k.rand(PECERA.izq + 30, PECERA.der - 30), PECERA.arriba + 10);
      mostrarMensaje("¡Cayó una moneda! Dale click.");
    }
  }

  // Mismo truco para las manchas: si hay más en los datos que en la pecera, las dibujamos
  function revisarManchas() {
    if (k.get("mancha").length < datosJuego.manchas) agregarMancha();
  }

  // Si estuviste fuera un buen rato, te contamos cuánto (solo la primera vez)
  if (segundosFuera > 10 * 60 && !avisoAusenciaMostrado) {
    mostrarMensaje("Estuviste fuera " + formatoAusencia(segundosFuera));
  }
  avisoAusenciaMostrado = true;

  // EASTER EGG (1 en 100,000): a veces, muy rara vez, pasa algo raro...
  if (Math.random() < PROBABILIDAD_FANTASMA) k.wait(2, aparecerFantasma);

  // De noche, la primera vez te contamos un dato real
  if (factorNoche() > 0.5 && !avisoNocheMostrado) {
    avisoNocheMostrado = true;
    k.wait(segundosFuera > 10 * 60 ? 2.2 : 0.4, () => mostrarMensaje("De noche los ajolotes están más activos"));
  }

  // ¡CRECIÓ! (puede pasar jugando o mientras no estabas)
  if (datosJuego.etapaVista !== etapaActual()) {
    datosJuego.etapaVista = etapaActual();
    guardarPartida();
    celebrarCrecimiento();
  }
  function celebrarSantuario() {
    lanzarConfeti();
    if (!decoraciones.some((d) => d.sprite === "trofeoSantuario")) {
      decoraciones.push({ sprite: "trofeoSantuario", pos: k.vec2(182 * ESTIRAR_X, ARENA_Y + 6) });
    }
    const letrero = k.add([
      k.text("¡SANTUARIO COMPLETO!\nTus 4 ajolotes son adultos y felices", { size: 18, align: "center", width: ANCHO_PECERA - 40 }),
      k.pos(CENTRO_X, 150),
      k.anchor("center"),
      k.color(COLOR_DORADO),
      k.opacity(1),
      k.scale(0),
      k.timer(),
      k.lifespan(5, { fade: 0.8 }),
      k.z(120),
    ]);
    letrero.tween(0, 1, 0.5, (t) => { letrero.scale = k.vec2(t); }, k.easings.easeOutBack);
    tiempoFeliz = 4;
    for (const companero of companeros) companero.feliz = 4;
    corazones.pos = ajolote.pos.add(0, -20);
    corazones.emit(20);
  }
  function celebrarCrecimiento() {
    const letrero = k.add([
      k.text(nombreAjolote() + " creció:\n¡ahora es " + etapa.nombre.toLowerCase() + "!", { size: 22, align: "center" }),
      k.pos(CENTRO_X, 120),
      k.anchor("center"),
      k.color(COLOR_DORADO),
      k.opacity(1),
      k.scale(0),
      k.timer(),
      k.lifespan(3.5, { fade: 0.6 }),
      k.z(120),
    ]);
    letrero.tween(0, 1, 0.5, (t) => { letrero.scale = k.vec2(t); }, k.easings.easeOutBack);
    // Lluvia de corazones (se ven una vez que el ajolote está listo)
    k.wait(0.1, () => {
      corazones.pos = ajolote.pos.add(0, -20);
      corazones.emit(20);
    });
    tiempoFeliz = 3;
  }

  // --- TOCAR EL AGUA: el ajolote nada hacia ahí ---
  k.onMousePress(() => {
    const punto = k.mousePos();
    if (!estaEnPecera(punto)) return;
    // Si tocaste una mancha, una moneda o al ajolote, eso tiene su propia acción
    const tocoAlgo = ["mancha", "moneda", "ajolote", "companero", "botonLogros", "botonLibro", "botonAyuda", "botonMision", "planta", "zonaContador"]
      // (las monedas que vuelan y las manchas que se limpian ya no tienen área: se saltan)
      .some((tag) => k.get(tag).some((cosa) => cosa.isHovering && cosa.isHovering()));
    if (tocoAlgo) return;
    // k.clamp() mantiene un número dentro de un rango (para que no se salga del agua)
    destino = k.vec2(
      k.clamp(punto.x, PECERA.izq + 35, PECERA.der - 35),
      k.clamp(punto.y, PECERA.arriba + 25, ARENA_Y - 20),
    );
    // Un anillo de ondas donde tocaste
    k.add([
      k.circle(6, { fill: false }),
      k.outline(2, colorBurbuja),
      k.pos(punto),
      k.opacity(1),
      k.lifespan(0.4, { fade: 0.4 }),
      k.scale(1),
      k.z(40),
      {
        update() { this.scale = this.scale.add(4 * k.dt(), 4 * k.dt()); },
      },
    ]);
  });

  // --- BURBUJA DE PENSAMIENTO: el ajolote te dice qué necesita ---
  // Devuelve el sprite de lo que más necesita (o null si está bien)
  function queNecesita() {
    if (datosJuego.alimentado < 40) return "lombriz";
    if (calcularLimpieza() < 55) return "mancha";
    if (datosJuego.animo < 40) return "corazon";
    return null;
  }
  const posBurbujaPensamiento = k.vec2(0, 0);
  const posPuntito = k.vec2(0, 0);
  k.add([
    k.z(60),
    {
      draw() {
        const necesidad = queNecesita();
        if (!necesidad || tiempoFeliz > 0) return;
        // La burbuja flota arriba del ajolote y sube y baja un poquito
        const lado = ajolote.flipX ? -1 : 1;
        posBurbujaPensamiento.x = ajolote.pos.x + lado * 24;
        posBurbujaPensamiento.y = ajolote.pos.y - 44 + Math.sin(k.time() * 3) * 2;
        posPuntito.x = ajolote.pos.x + lado * 14;
        posPuntito.y = ajolote.pos.y - 22;
        k.drawCircle({ pos: posPuntito, radius: 3, color: colorBlanco });
        k.drawCircle({ pos: posBurbujaPensamiento, radius: 15, color: colorBlanco });
        k.drawSprite({ sprite: necesidad, pos: posBurbujaPensamiento, anchor: "center", scale: ESCALA_2 });
      },
    },
  ]);

  // --- Botones (click/dedo) y teclas (para botones físicos) ---
  // Repartidos a lo ancho de la pantalla
  const anchoBoton = Math.round(108 * ESTIRAR_X);
  const xBoton = (i) => (63 + i * 118) * ESTIRAR_X;
  crearBoton("Comer (1)", xBoton(0), 330, anchoBoton, soltarBocado);
  crearBoton("Saludar (2)", xBoton(1), 330, anchoBoton, saludarAjolote);
  crearBoton("Tienda (3)", xBoton(2), 330, anchoBoton, () => irA("tienda"));
  crearBoton("Jugar (4)", xBoton(3), 330, anchoBoton, irAJugar);
  k.onKeyPress("1", soltarBocado);
  k.onKeyPress("2", saludarAjolote);
  k.onKeyPress("3", () => irA("tienda"));
  k.onKeyPress("4", irAJugar);

  // Botón de logros: un trofeo en la esquina de la pecera (o tecla 5)
  const botonLogros = k.add([
    k.sprite("trofeo"),
    k.pos(PECERA.der - 22, PECERA.arriba + 20),
    k.anchor("center"),
    k.scale(2.5),
    k.area(),
    k.z(70),
    "botonLogros",
  ]);
  botonLogros.onClick(() => {
    sonarClick();
    irA("logros");
  });
  k.onKeyPress("5", () => irA("logros"));

  // Botón del libro de datos y leyendas, junto al trofeo (o tecla 6)
  const botonLibro = k.add([
    k.sprite("libro"),
    k.pos(PECERA.der - 52, PECERA.arriba + 20),
    k.anchor("center"),
    k.scale(2.5),
    k.area(),
    k.z(70),
    "botonLibro",
  ]);
  botonLibro.onClick(() => {
    sonarClick();
    irA("libro");
  });
  k.onKeyPress("6", () => irA("libro"));

  // Botón de ayuda "?" (Cómo jugar), junto al libro (o tecla 7)
  const botonAyuda = k.add([
    k.rect(22, 22, { radius: 11 }),
    k.pos(PECERA.der - 82, PECERA.arriba + 20),
    k.anchor("center"),
    k.color(255, 200, 80),
    k.outline(2, k.rgb(120, 70, 20)),
    k.area(),
    k.scale(1),
    k.timer(),
    // Sin z(): en v4000 los hijos (el "?") quedarían detrás
    "botonAyuda",
  ]);
  botonAyuda.add([k.text("?", { size: 15 }), k.anchor("center"), k.color(COLOR_TEXTO_OSCURO)]);
  botonAyuda.onClick(() => {
    sonarClick();
    irA("ayuda");
  });
  k.onKeyPress("7", () => irA("ayuda"));

  // La MISIÓN de ahora, en la esquina de la pecera. Tócala para ver todas (o tecla 8)
  function textoMision() {
    const mision = misionDeAhora();
    if (!mision) return "¡Santuario completo!";
    return "Misión " + (datosJuego.misionActual + 1) + "/" + MISIONES.length + ": " + mision.descripcion +
      (mision.progreso ? " (" + mision.progreso() + ")" : "");
  }
  const botonMision = k.add([
    k.rect(100, 18, { radius: 5 }),
    k.pos(PECERA.izq + 6, PECERA.arriba + 28),
    k.color(24, 70, 74),
    k.outline(1, k.rgb(120, 240, 210)),
    k.area(),
    "botonMision",
  ]);
  botonMision.add([k.sprite("estrella"), k.pos(10, 9), k.anchor("center"), k.scale(1.4)]);
  const textoBotonMision = botonMision.add([k.text("", { size: 11 }), k.pos(20, 4), k.color(190, 255, 235)]);
  function actualizarMision() {
    const texto = textoMision();
    if (textoBotonMision.text === texto) return; // solo si cambió
    textoBotonMision.text = texto;
    botonMision.width = textoBotonMision.width + 28;
  }
  actualizarMision();
  botonMision.onClick(() => {
    sonarClick();
    irA("objetivo");
  });
  k.onKeyPress("8", () => irA("objetivo"));

  // Abre el menú de minijuegos (ahí se revisa si tiene hambre)
  function irAJugar() {
    irA("minijuegos");
  }

  // --- Barras de necesidades (arriba) ---
  const ANCHO_BARRA = Math.round(100 * ESTIRAR_X);
  const barras = [
    { nombre: "Comida", x: 14 * ESTIRAR_X, color: k.rgb(255, 170, 60), valor: () => datosJuego.alimentado },
    { nombre: "Agua", x: 132 * ESTIRAR_X, color: k.rgb(90, 190, 255), valor: calcularLimpieza },
    { nombre: "Ánimo", x: 250 * ESTIRAR_X, color: k.rgb(255, 120, 180), valor: () => datosJuego.animo },
    { nombre: "Salud", x: 368 * ESTIRAR_X, color: k.rgb(110, 220, 120), valor: () => ajolote.hp },
  ].map((barra) => ({ ...barra, posTexto: k.vec2(barra.x, 4), posBarra: k.vec2(barra.x, 21), mostrado: barra.valor() }));
  const colorAlerta = k.rgb(255, 70, 70);
  const colorFondoBarra = k.rgb(50, 50, 70);
  const posIconoMoneda = k.vec2(14, 38);

  // EASTER EGG: toca 5 veces seguidas (en menos de 2.5 s) el contador de monedas...
  const zonaContador = k.add([k.rect(80, 24), k.pos(10, 34), k.opacity(0), k.area(), k.z(101), "zonaContador"]);
  let toquesContador = [];
  zonaContador.onClick(() => {
    const ahora = k.time();
    toquesContador = toquesContador.filter((t) => ahora - t < 2.5);
    toquesContador.push(ahora);
    if (toquesContador.length >= 5) {
      toquesContador = [];
      manoDeCartas();
    }
  });
  const posTextoMonedas = k.vec2(34, 41);
  const posTextoReloj = k.vec2(100 * ESTIRAR_X, 41);
  const posTextoSaludos = k.vec2(290 * ESTIRAR_X, 41);
  const posTextoDia = k.vec2(ANCHO_JUEGO - 75, 41);
  const posEtiqueta = k.vec2(PECERA.izq + 6, PECERA.arriba + 6);
  const posTextoEtiqueta = k.vec2(PECERA.izq + 12, PECERA.arriba + 9);
  const colorEtiqueta = k.rgb(20, 40, 60);

  k.add([
    k.z(100), // z alto = se dibuja encima de todo
    {
      draw() {
        for (const barra of barras) {
          // La barra se mueve SUAVE hacia su valor (no de golpe)
          const valor = barra.valor();
          barra.mostrado += (valor - barra.mostrado) * Math.min(1, k.dt() * 6);
          // Si está muy baja, parpadea en rojo y avisa con "!"
          const bajo = valor < 25;
          const alerta = bajo && Math.sin(k.time() * 8) > 0;
          textoRapido("barra-" + barra.nombre, { text: barra.nombre + (bajo ? " !" : ""), pos: barra.posTexto, size: 13, color: bajo ? colorAlerta : COLOR_TEXTO });
          k.drawRect({ pos: barra.posBarra, width: ANCHO_BARRA, height: 10, color: colorFondoBarra, radius: 3 });
          k.drawRect({ pos: barra.posBarra, width: Math.max(0, ANCHO_BARRA * barra.mostrado / 100), height: 10, color: alerta ? colorAlerta : barra.color, radius: 3 });
        }
        // El contador de monedas "salta" cuando llega una
        popContador = Math.max(0, popContador - k.dt() * 4);
        const salto = 1 + popContador * 0.6;
        k.drawSprite({ sprite: "moneda", pos: posIconoMoneda, scale: ESCALA_2.scale(salto) });
        textoRapido("hud-monedas", { text: "x " + datosJuego.monedas, pos: posTextoMonedas, size: 13 * salto, color: COLOR_DORADO });
        // Cuenta regresiva para la siguiente moneda
        const faltan = (segundosDeEspera() - datosJuego.segundosMoneda) / VELOCIDAD_DEL_TIEMPO;
        textoRapido("hud-reloj", { text: "Próxima moneda: " + formatoReloj(faltan), pos: posTextoReloj, size: 13, color: COLOR_TEXTO });
        textoRapido("hud-saludos", {
          text: "Saludos: " + datosJuego.saludosParaMoneda + "/" + SALUDOS_PARA_ACELERAR,
          pos: posTextoSaludos, size: 13,
          color: datosJuego.saludosParaMoneda >= SALUDOS_PARA_ACELERAR ? COLOR_DORADO : COLOR_TEXTO,
        });
        // Contador de días
        textoRapido("hud-dia", { text: "Día " + diasVivo(), pos: posTextoDia, size: 13, color: COLOR_DORADO });
        // Nombre y etapa (esquina de la pecera). Te dice cuánto le falta para crecer.
        const horas = horasParaCrecer();
        const etiqueta = nombreAjolote() + " · " + etapa.nombre + (horas === null ? "" : "  (crece en " + horas + " h bien cuidado)");
        k.drawRect({ pos: posEtiqueta, width: etiqueta.length * 6.6 + 12, height: 18, color: colorEtiqueta, opacity: 0.55, radius: 5 });
        textoRapido("hud-etiqueta", { text: etiqueta, pos: posTextoEtiqueta, size: 11, color: COLOR_TEXTO });
      },
    },
  ]);

  // --- El paso del tiempo ---
  k.onUpdate(() => {
    // El reloj real manda: ponerAlDia() baja la comida, el ánimo, etc.
    ponerAlDia();
    // Si creció mientras mirabas, volvemos a entrar a la pecera
    // (así se carga su dibujo nuevo y se hace la celebración)
    if (!comiendo && datosJuego.etapaVista !== etapaActual()) {
      irA("acuario");
      return;
    }
    // Si un compañero creció, también volvemos a entrar (para su dibujo nuevo)
    if (companeros.some((c) => etapaDe(c.datos.segundosBuenCuidado) !== c.etapaId)) {
      irA("acuario");
      return;
    }
    // ¡Objetivo cumplido! Fiesta en la pecera
    // (esperamos a que se vayan los letreros de misión y logro)
    if (datosJuego.celebrarSantuario && k.get("avisoLogro").length === 0) {
      datosJuego.celebrarSantuario = false;
      guardarPartida();
      celebrarSantuario();
    }
    actualizarMision();
    tiempoFeliz = Math.max(0, tiempoFeliz - k.dt());
    revisarMoneda();
    revisarManchas();
    const limpieza = calcularLimpieza();

    // La vida del ajolote sigue a la salud guardada.
    // Si llega a 0, el componente health() dispara onDeath().
    ajolote.hp = datosJuego.salud;

    // Mientras come, la animación de comer controla la cara
    if (comiendo) return;
    // Cambiamos la cara SOLO cuando cambia el ánimo (no en cada fotograma)
    let nuevoAnimo = "nadar";
    if (tiempoFeliz > 0) nuevoAnimo = "feliz";
    else if (datosJuego.alimentado < 30 || limpieza < 40 || datosJuego.animo < 25) nuevoAnimo = "triste";
    else if (datosJuego.alimentado > 70 && limpieza > 80 && datosJuego.animo > 60) nuevoAnimo = "feliz";
    if (nuevoAnimo !== estadoAnimo) {
      estadoAnimo = nuevoAnimo;
      ajolote.play(nuevoAnimo);
    }
  });
});

// ===== 8a. ADORNOS DE LOS MINIJUEGOS =====
// Piezas que comparten los 3 minijuegos: fondo, marcador, cuenta regresiva,
// chapuzones, destello rojo y la pantalla de premio.
// (Los minijuegos están diseñados de 480 de ancho y centrados con la cámara;
//  "IZQ_PANTALLA" es dónde empieza la pantalla de verdad si es más ancha.)
const IZQ_PANTALLA = 240 - CENTRO_X;

// --- Temas de fondo (colores de cada lugar) ---
const TEMAS_FONDO = {
  // Lago claro (Atrapa la comida)
  lago: {
    arriba: k.rgb(95, 180, 220), abajo: k.rgb(38, 108, 165),
    arena: k.rgb(222, 196, 140), arenaOscura: k.rgb(196, 168, 112), arenaClara: k.rgb(240, 222, 178),
    planta: k.rgb(70, 160, 90), planta2: k.rgb(90, 185, 105), rayo: k.rgb(255, 250, 215),
  },
  // Canal de Xochimilco: agua verdosa y fondo de lodo (Limpia el canal)
  canal: {
    arriba: k.rgb(80, 145, 128), abajo: k.rgb(30, 80, 72),
    arena: k.rgb(112, 92, 64), arenaOscura: k.rgb(90, 72, 48), arenaClara: k.rgb(140, 118, 84),
    planta: k.rgb(58, 128, 68), planta2: k.rgb(80, 150, 80), rayo: k.rgb(230, 255, 215),
  },
  // Agua profunda y tranquila (Memorama)
  profundo: {
    arriba: k.rgb(56, 78, 150), abajo: k.rgb(20, 26, 66),
    arena: k.rgb(120, 110, 150), arenaOscura: k.rgb(96, 86, 126), arenaClara: k.rgb(150, 140, 180),
    planta: k.rgb(80, 110, 170), planta2: k.rgb(100, 135, 200), rayo: k.rgb(190, 210, 255),
  },
};

// Fondo submarino animado, a todo lo ancho de la pantalla.
// "extra" es una función para dibujar cosas propias del tema (ej. la trajinera).
function fondoMinijuego(nombreTema, { aguaArriba = 40, arenaY = 302, extra = null } = {}) {
  const tema = TEMAS_FONDO[nombreTema];
  const izq = IZQ_PANTALLA;
  const altoAgua = arenaY - aguaArriba;
  const FRANJAS = 6;
  const colorFranjas = Array.from({ length: FRANJAS }, (_, i) => tema.arriba.lerp(tema.abajo, i / (FRANJAS - 1)));
  const blanco = k.rgb(255, 255, 255);
  const pos = k.vec2(0, 0);
  // Números al azar que siempre salen iguales (las piedritas no cambian de lugar)
  let semilla = 11;
  const azar = (a, b) => {
    semilla = (semilla * 16807) % 2147483647;
    return a + (b - a) * (semilla / 2147483647);
  };
  const piedritas = Array.from({ length: 30 }, () => ({
    x: azar(izq, izq + ANCHO_JUEGO), y: azar(arenaY + 4, 356), tam: Math.round(azar(2, 5)),
    clara: azar(0, 1) < 0.5,
  }));
  // Plantas solo en las orillas, para que no estorben al jugar
  const plantas = [izq + 10, izq + 26, 240 + CENTRO_X - 26, 240 + CENTRO_X - 12].map((x, i) => ({
    x, alto: 40 + (i % 2) * 18, fase: i * 1.3,
  }));
  const burbujas = Array.from({ length: 7 }, (_, i) => ({
    x: izq + (i + 0.5) * (ANCHO_JUEGO / 7), vel: 25 + (i * 13) % 20, fase: i * 1.7,
  }));
  const rayos = [{ x: 90, ancho: 34, fase: 0 }, { x: 230, ancho: 48, fase: 2 }, { x: 370, ancho: 28, fase: 4 }];

  return k.add([
    k.z(-1),
    {
      draw() {
        const t = k.time();
        // Agua en franjas (más clara arriba)
        const altoFranja = altoAgua / FRANJAS;
        for (let i = 0; i < FRANJAS; i++) {
          pos.x = izq;
          pos.y = aguaArriba + i * altoFranja;
          k.drawRect({ pos, width: ANCHO_JUEGO, height: altoFranja + 1, color: colorFranjas[i] });
        }
        // Rayos de luz
        if (!modoLigero) {
          for (const rayo of rayos) {
            pos.x = rayo.x + Math.sin(t * 0.3 + rayo.fase) * 14;
            pos.y = aguaArriba;
            k.drawRect({ pos, width: rayo.ancho, height: altoAgua, angle: 12, color: tema.rayo, opacity: 0.05 + 0.03 * Math.sin(t * 0.7 + rayo.fase) });
          }
        }
        // Plantas que se mecen
        for (const planta of plantas) {
          const pedazos = modoLigero ? 3 : 6;
          const altoPedazo = planta.alto / pedazos;
          for (let p = 0; p < pedazos; p++) {
            const ancho = 9 - p * 0.9;
            pos.x = planta.x + Math.sin(t * 1.3 + planta.fase + p * 0.5) * p * 1.3 - ancho / 2;
            pos.y = arenaY - (p + 1) * altoPedazo;
            k.drawRect({ pos, width: ancho, height: altoPedazo + 1, color: p % 2 ? tema.planta2 : tema.planta });
          }
        }
        // Arena con piedritas
        pos.x = izq;
        pos.y = arenaY;
        k.drawRect({ pos, width: ANCHO_JUEGO, height: 360 - arenaY, color: tema.arena });
        for (const piedra of piedritas) {
          pos.x = piedra.x;
          pos.y = piedra.y;
          k.drawRect({ pos, width: piedra.tam, height: piedra.tam, color: piedra.clara ? tema.arenaClara : tema.arenaOscura });
        }
        // Burbujas que suben
        for (const b of modoLigero ? burbujas.slice(0, 3) : burbujas) {
          pos.x = b.x + Math.sin(t * 2 + b.fase) * 5;
          pos.y = arenaY - ((t * b.vel + b.fase * 30) % altoAgua);
          k.drawCircle({ pos, radius: 3, color: blanco, opacity: 0.35 });
        }
        // Superficie que ondula
        if (!modoLigero) {
          for (let x = 0; x < ANCHO_JUEGO; x += 10) {
            pos.x = izq + x;
            pos.y = aguaArriba + 2 + Math.sin(t * 2.2 + x * 0.05) * 1.5;
            k.drawRect({ pos, width: 10, height: 2, color: blanco, opacity: 0.25 });
          }
        }
        if (extra) extra(t);
      },
    },
  ]);
}

// --- Marcador de arriba: puntos con ícono, barra de tiempo y vidas ---
function crearMarcador({ icono, puntos, tiempo = null, tiempoTotal = 1, vidas = null, vidasMax = 0, extra = null }) {
  const colorPanel = k.rgb(10, 20, 36);
  const colorBarra = k.rgb(90, 210, 255);
  const colorUrgente = k.rgb(255, 90, 90);
  const colorFondoBarra = k.rgb(40, 55, 80);
  const colorVidaPerdida = k.rgb(70, 70, 85);
  const posPanel = k.vec2(IZQ_PANTALLA, 0);
  const posIcono = k.vec2(24, 18);
  const posPuntos = k.vec2(44, 18);
  const posBarra = k.vec2(150, 12);
  const posBarraLlena = k.vec2(150, 12);
  const posSegundos = k.vec2(306, 18);
  const posCorazon = k.vec2(0, 18);
  const ANCHO_TIEMPO = 148;
  let ultimosPuntos = puntos();
  let ultimasVidas = vidas ? vidas() : 0;
  let salto = 0;

  return k.add([
    k.z(100),
    {
      update() {
        // El número "salta" cada vez que cambia
        const ahora = puntos();
        if (ahora !== ultimosPuntos) {
          ultimosPuntos = ahora;
          salto = 1;
        }
        salto = Math.max(0, salto - k.dt() * 4);
        // Si perdiste una vida, ese corazón se cae
        if (vidas) {
          const v = vidas();
          for (let i = v; i < ultimasVidas; i++) caerCorazon(410 + i * 26, 18);
          ultimasVidas = v;
        }
      },
      draw() {
        k.drawRect({ pos: posPanel, width: ANCHO_JUEGO, height: 36, color: colorPanel, opacity: 0.78 });
        k.drawSprite({ sprite: icono, pos: posIcono, anchor: "center", scale: ESCALA_2.scale(1 + salto * 0.6) });
        textoRapido("marcador-puntos", { text: String(ultimosPuntos), pos: posPuntos, size: Math.round(18 * (1 + salto * 0.4)), color: salto > 0 ? COLOR_DORADO : COLOR_TEXTO, anchor: "left" });
        // Barra de tiempo: se vacía; en los últimos 5 segundos se pone roja y late
        if (tiempo) {
          const quedan = Math.max(0, tiempo());
          const urgente = quedan <= 5;
          const latido = urgente ? 1 + Math.max(0, Math.sin(k.time() * 10)) * 0.25 : 1;
          k.drawRect({ pos: posBarra, width: ANCHO_TIEMPO, height: 12, color: colorFondoBarra, radius: 6 });
          posBarraLlena.y = 18 - 6 * latido;
          k.drawRect({ pos: posBarraLlena, width: Math.max(0, ANCHO_TIEMPO * quedan / tiempoTotal), height: 12 * latido, color: urgente ? colorUrgente : colorBarra, radius: 6 });
          textoRapido("marcador-tiempo", { text: Math.ceil(quedan) + " s", pos: posSegundos, size: 16, color: urgente ? colorUrgente : COLOR_TEXTO, anchor: "left" });
        }
        // Vidas: las que perdiste se ven grises
        if (vidas) {
          for (let i = 0; i < vidasMax; i++) {
            posCorazon.x = 410 + i * 26;
            const viva = i < vidas();
            k.drawSprite({ sprite: "corazon", pos: posCorazon, anchor: "center", scale: ESCALA_3, color: viva ? undefined : colorVidaPerdida, opacity: viva ? 1 : 0.6 });
          }
        }
        if (extra) extra();
      },
    },
  ]);
}

// Un corazón que se cae girando y desaparece (al perder una vida)
function caerCorazon(x, y) {
  k.add([
    k.sprite("corazon"), k.pos(x, y), k.anchor("center"), k.scale(3), k.rotate(0), k.opacity(1),
    k.lifespan(0.8, { fade: 0.5 }), k.z(150),
    {
      velocidad: k.vec2(k.rand(-40, 40), -120),
      update() {
        this.velocidad = this.velocidad.add(0, 500 * k.dt());
        this.pos = this.pos.add(this.velocidad.scale(k.dt()));
        this.angle += 360 * k.dt();
      },
    },
  ]);
}

// "3, 2, 1, ¡Ya!" en grande. Cuando sale "¡Ya!", llama a alTerminar().
function cuentaRegresiva(alTerminar) {
  const pasos = ["3", "2", "1", "¡Ya!"];
  pasos.forEach((texto, i) => {
    k.wait(i * 0.6, () => {
      sonarClick();
      const ultimo = i === pasos.length - 1;
      const numero = k.add([
        k.text(texto, { size: ultimo ? 56 : 72 }),
        k.pos(240, 165),
        k.anchor("center"),
        k.color(ultimo ? COLOR_DORADO : COLOR_TEXTO),
        k.scale(0),
        k.opacity(1),
        k.timer(),
        k.lifespan(0.55, { fade: 0.25 }),
        k.z(200),
      ]);
      numero.tween(0, 1, 0.3, (v) => { numero.scale = k.vec2(v); }, k.easings.easeOutBack);
      if (ultimo) alTerminar();
    });
  });
}

// Chapuzón: un anillo que se abre y gotitas que saltan (del color que quieras)
const COLOR_GOTA = k.rgb(210, 240, 255);
function chapuzon(x, y, colores = [COLOR_GOTA]) {
  k.add([
    k.circle(8, { fill: false }), k.outline(2, COLOR_GOTA), k.pos(x, y), k.opacity(0.9), k.scale(1),
    k.lifespan(0.35, { fade: 0.3 }), k.z(20),
    { update() { this.scale = this.scale.add(6 * k.dt(), 6 * k.dt()); } },
  ]);
  const gotas = modoLigero ? 4 : 9;
  for (let i = 0; i < gotas; i++) {
    const angulo = -Math.PI * k.rand(0.15, 0.85); // hacia arriba
    const rapidez = k.rand(80, 170);
    k.add([
      k.rect(3, 3), k.color(k.choose(colores)), k.pos(x, y), k.anchor("center"), k.opacity(1),
      k.lifespan(0.5, { fade: 0.3 }), k.z(20),
      {
        velocidad: k.vec2(Math.cos(angulo) * rapidez, Math.sin(angulo) * rapidez),
        update() {
          this.velocidad = this.velocidad.add(0, 420 * k.dt());
          this.pos = this.pos.add(this.velocidad.scale(k.dt()));
        },
      },
    ]);
  }
}

// Destello rojo en toda la pantalla (cuando algo sale mal)
function destelloRojo() {
  const destello = k.add([k.rect(k.width(), k.height()), k.pos(0, 0), k.color(255, 40, 40), k.opacity(0.35), k.fixed(), k.z(180), k.timer()]);
  destello.tween(0.35, 0, 0.3, (v) => { destello.opacity = v; }).onEnd(() => destello.destroy());
}

// Confeti de colores que cae (para los récords)
const COLORES_CONFETI = ["#ff5c8a", "#ffd23f", "#4cc9f0", "#52b788", "#ff9a5c", "#c77dff"].map((c) => k.rgb(c));
function lanzarConfeti() {
  const piezas = modoLigero ? 20 : 45;
  const izq = k.getCamPos().x - ANCHO_JUEGO / 2; // donde empieza la pantalla, esté donde esté la cámara
  for (let i = 0; i < piezas; i++) {
    k.add([
      k.rect(4, 7), k.color(k.choose(COLORES_CONFETI)), k.pos(k.rand(izq, izq + ANCHO_JUEGO), k.rand(-60, -5)),
      k.anchor("center"), k.rotate(k.rand(0, 360)), k.opacity(1), k.lifespan(3, { fade: 1 }), k.z(300),
      {
        caida: k.rand(60, 130), giro: k.rand(-300, 300), fase: k.rand(0, 6),
        update() {
          this.pos = this.pos.add(Math.sin(k.time() * 3 + this.fase) * 40 * k.dt(), this.caida * k.dt());
          this.angle += this.giro * k.dt();
        },
      },
    ]);
  }
}

// --- Pantalla de premio (igual para todos los minijuegos) ---
// Dan monedas, suben el ánimo, bajan la comida y muestran un panel
// con 0 a 3 estrellas. Si es récord, ¡confeti!
function premiarMinijuego({ titulo, resultado, monedas: monedasBase, nuevoRecord, estrellas = 0 }) {
  // Las monedas se multiplican según la dificultad
  const dificultad = dificultadActual();
  const monedas = monedasConDificultad(monedasBase);
  datosJuego.monedas += monedas;
  datosJuego.partidasJugadas++;
  datosJuego.animo = Math.min(100, datosJuego.animo + ANIMO_POR_JUGAR);
  datosJuego.alimentado = Math.max(0, datosJuego.alimentado - COMIDA_QUE_GASTA_JUGAR);
  guardarPartida();
  revisarLogros();

  // Oscurecemos lo de atrás para que el panel resalte
  const sombra = k.add([k.rect(ANCHO_JUEGO, 360), k.pos(IZQ_PANTALLA, 0), k.color(0, 0, 0), k.opacity(0), k.timer()]);
  sombra.tween(0, 0.5, 0.3, (v) => { sombra.opacity = v; });

  const panel = k.add([
    k.rect(340, 236, { radius: 14 }),
    k.pos(240, 180),
    k.anchor("center"),
    k.color(34, 52, 84),
    k.outline(4, COLOR_DORADO),
    k.scale(0),
    k.timer(),
    // Sin z(): como se agrega al final, ya se dibuja encima.
    // (En v4000, si le pones z al papá, sus hijos de texto quedan atrás)
  ]);
  panel.tween(0, 1, 0.45, (v) => { panel.scale = k.vec2(v); }, k.easings.easeOutBack);

  panel.add([k.text(titulo, { size: 20 }), k.pos(0, -94), k.anchor("center"), k.color(COLOR_DORADO)]);
  // Tres estrellas: las ganadas aparecen una por una con un "pop"
  const colorEstrellaVacia = k.rgb(60, 66, 84);
  for (let i = 0; i < 3; i++) {
    const ganada = i < estrellas;
    const estrella = panel.add([
      k.sprite("estrella"), k.pos((i - 1) * 52, -56), k.anchor("center"), k.scale(ganada ? 0 : 3.5),
      k.color(ganada ? k.rgb(255, 255, 255) : colorEstrellaVacia), k.timer(),
    ]);
    if (ganada) {
      estrella.wait(0.45 + i * 0.25, () => {
        sonarClick();
        estrella.tween(0, 3.5, 0.35, (v) => { estrella.scale = k.vec2(v); }, k.easings.easeOutBack);
      });
    }
  }
  panel.add([k.text(resultado, { size: 16 }), k.pos(0, -14), k.anchor("center")]);
  if (nuevoRecord) {
    panel.add([k.text("¡Nuevo récord!", { size: 15 }), k.pos(0, 8), k.anchor("center"), k.color(255, 150, 190)]);
  }
  panel.add([k.sprite("moneda"), k.pos(-58, 34), k.anchor("center"), k.scale(2)]);
  panel.add([k.text("+" + monedas + " monedas" + (monedas > 0 ? " (x" + dificultad.monedas + ")" : ""), { size: 16 }), k.pos(-42, 34), k.anchor("left"), k.color(COLOR_DORADO)]);
  panel.add([k.text(dificultad.nombre, { size: 13 }), k.pos(-70, 58), k.anchor("right"), k.color(k.rgb(...dificultad.color))]);
  panel.add([k.text("·  Ánimo +" + ANIMO_POR_JUGAR + "  ·  Comida -" + COMIDA_QUE_GASTA_JUGAR, { size: 13 }), k.pos(-62, 58), k.anchor("left"), k.color(190, 205, 225)]);
  // El botón aparece cuando el panel ya terminó de salir
  panel.wait(0.35, () => {
    const boton = crearBoton("Volver (0)", 240, 268, 160, () => irA("minijuegos"));
    apachurrar(boton, 0.6);
  });
  if (nuevoRecord) panel.wait(0.5, lanzarConfeti);
}

// ===== 8b. MINIJUEGO: ATRAPA LA COMIDA =====
// Mueve al ajolote para atrapar lombrices, gusanos y artemias.
// ¡Esquiva la basura! Cada 10 bocados ganas 1 moneda.
escena("jugar", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  empezarMusicaMinijuegos(); // si ya suena, sigue sonando
  let puntos = 0;
  let vidas = VIDAS_MINIJUEGO;
  let tiempo = SEGUNDOS_MINIJUEGO;
  let terminado = false;
  let empezado = false;      // se vuelve true al terminar la cuenta regresiva
  let tiempoCaraFeliz = 0;
  let proximaEstela = 0;     // burbujitas que deja al nadar

  // --- Fondo: un lago claro ---
  fondoMinijuego("lago");

  // --- El ajolote (nada solo de lado a lado, abajo) ---
  const etapa = ETAPAS[etapaActual()];
  const jugador = k.add([
    k.sprite(spriteAjolote(), { anim: "nadar" }),
    k.pos(240, 288),
    k.anchor("center"),
    k.scale(etapa.escala),
    // scale en area() hace la zona de choque un poco más chica que el dibujo,
    // así se siente más justo cuando algo "casi" lo toca.
    k.area({ isSensor: true, scale: k.vec2(0.8, 0.6) }),
    k.timer(),
  ]);
  const escalaJugador = k.vec2(etapa.escala);
  // Si trae sombrero, también juega con él puesto
  let sombrero = null;
  if (datosJuego.sombreroPuesto) {
    sombrero = jugador.add([k.sprite(datosJuego.sombreroPuesto), k.pos(etapa.sombrero[0], etapa.sombrero[1]), k.anchor("bot")]);
  }

  // --- Controles: flechas, teclas 1/2 o tocar la pantalla ---
  const VELOCIDAD_JUGADOR = 260;
  jugador.onUpdate(() => {
    if (terminado) return;
    let mover = 0;
    if (k.isKeyDown("left") || k.isKeyDown("a") || k.isKeyDown("1")) mover = -1;
    if (k.isKeyDown("right") || k.isKeyDown("d") || k.isKeyDown("2")) mover = 1;
    // Con el dedo o el mouse: nada hacia donde estás tocando
    if (k.isMouseDown()) {
      // toWorld: convierte el toque de la pantalla a la posición en el juego (por la cámara)
      const distancia = k.toWorld(k.mousePos()).x - jugador.pos.x;
      if (Math.abs(distancia) > 4) mover = Math.sign(distancia);
    }
    jugador.move(mover * VELOCIDAD_JUGADOR, 0);
    jugador.pos = k.vec2(k.clamp(jugador.pos.x, 35, 445), jugador.pos.y);
    if (mover !== 0) jugador.flipX = mover < 0;
    // Al nadar deja una estela de burbujitas
    proximaEstela -= k.dt();
    if (mover !== 0 && proximaEstela <= 0) {
      proximaEstela = modoLigero ? 0.35 : 0.15;
      k.add(crearBurbujita(jugador.pos.x - mover * 22, jugador.pos.y + 2, k.rand(1.5, 2.5)));
    }
    if (sombrero) {
      sombrero.flipX = jugador.flipX;
      sombrero.pos = k.vec2(jugador.flipX ? -etapa.sombrero[0] : etapa.sombrero[0], etapa.sombrero[1]);
    }
    // Cara feliz un ratito después de comer
    tiempoCaraFeliz = Math.max(0, tiempoCaraFeliz - k.dt());
    const cara = tiempoCaraFeliz > 0 ? "feliz" : "nadar";
    const animacion = jugador.getCurAnim();
    if (!animacion || animacion.name !== cara) jugador.play(cara);
  });

  // --- Cosas que caen ---
  function soltarCosa() {
    if (terminado || !empezado) return;
    const esBasura = k.rand() < 0.25; // 1 de cada 4 es basura
    const comida = k.choose(COMIDAS);
    // Mientras más avanza el juego, más rápido caen
    const rapidez = (90 + (SEGUNDOS_MINIJUEGO - tiempo) * 5) * dificultadActual().velocidad;
    const x = k.rand(30, 450);
    k.add([
      k.sprite(esBasura ? "basura" : comida.sprite),
      k.pos(x, 40),
      k.anchor("center"),
      k.scale(2.5),
      k.rotate(0),
      k.area({ isSensor: true }),
      k.offscreen({ destroy: true }), // si se sale de la pantalla, se borra solo
      esBasura ? "basura" : "comidaQueCae",
      {
        colores: comida.colores.map((hex) => k.rgb(hex)),
        fase: k.rand(0, 6),
        update() {
          // La comida baja meciéndose; la basura cae dando vueltas
          const t = k.time() * 3 + this.fase;
          if (esBasura) {
            this.angle += 120 * k.dt();
            this.pos = k.vec2(this.pos.x, this.pos.y + rapidez * k.dt());
          } else {
            this.angle = Math.sin(t) * 18;
            this.pos = k.vec2(x + Math.sin(t * 0.7) * 10, this.pos.y + rapidez * k.dt());
          }
        },
      },
    ]);
  }
  const relojCaida = k.loop(0.6 / dificultadActual().velocidad, soltarCosa); // más difícil = cae más seguido

  // --- Atrapar ---
  jugador.onCollide("comidaQueCae", (comida) => {
    comida.destroy();
    puntos++;
    tiempoCaraFeliz = 0.4;
    k.add(crearTextoFlotante("+1", comida.pos.x, comida.pos.y - 10, COLOR_DORADO));
    chapuzon(comida.pos.x, comida.pos.y, comida.colores); // migajas del color de la comida
    // Se apachurra de gusto
    jugador.tween(k.vec2(etapa.escala * 1.25, etapa.escala * 0.8), escalaJugador, 0.3, (v) => { jugador.scale = v; }, k.easings.easeOutElastic);
  });
  jugador.onCollide("basura", (basura) => {
    basura.destroy();
    vidas--;
    k.shake(8); // la pantalla tiembla
    destelloRojo();
    k.add(crearTextoFlotante("¡Basura no!", jugador.pos.x, jugador.pos.y - 40, k.rgb(255, 120, 120)));
    if (vidas <= 0) terminar();
  });

  // --- Reloj del minijuego ---
  k.onUpdate(() => {
    if (terminado || !empezado) return;
    tiempo -= k.dt();
    if (tiempo <= 0) terminar();
  });

  // --- Marcador (arriba) ---
  crearMarcador({
    icono: "lombriz",
    puntos: () => puntos,
    tiempo: () => tiempo,
    tiempoTotal: SEGUNDOS_MINIJUEGO,
    vidas: () => vidas,
    vidasMax: VIDAS_MINIJUEGO,
  });

  // Instrucciones mientras corre la cuenta regresiva (se borran solas)
  k.add([
    k.text("Toca o usa ← → para moverte\n¡Atrapa la comida y esquiva la basura!", { size: 15, align: "center" }),
    k.pos(240, 235),
    k.anchor("center"),
    k.opacity(1),
    k.lifespan(2.6, { fade: 0.5 }),
    k.z(100),
  ]);
  cuentaRegresiva(() => { empezado = true; });

  // --- Fin del juego: premios ---
  function terminar() {
    if (terminado) return;
    terminado = true;
    relojCaida.cancel();
    for (const cosa of [...k.get("comidaQueCae"), ...k.get("basura")]) cosa.destroy();

    const nuevoRecord = puntos > datosJuego.mejorMinijuego;
    datosJuego.mejorMinijuego = Math.max(datosJuego.mejorMinijuego, puntos);
    // Perfecto = se acabó el tiempo sin tocar nada de basura
    if (vidas === VIDAS_MINIJUEGO) datosJuego.minijuegoPerfecto = true;
    premiarMinijuego({
      titulo: vidas <= 0 ? "¡Mucha basura!" : "¡Se acabó el tiempo!",
      resultado: "Atrapaste " + puntos + " bocados",
      monedas: Math.floor(puntos / PUNTOS_POR_MONEDA),
      nuevoRecord,
      estrellas: puntos >= 30 ? 3 : puntos >= 20 ? 2 : puntos >= 10 ? 1 : 0,
    });
  }

  // Salir: si sales antes de terminar, no hay premio
  k.onKeyPress("0", () => irA("minijuegos"));
  k.onKeyPress("escape", () => irA("minijuegos"));
});

// ===== 8c. MINIJUEGO: LIMPIA EL CANAL =====
// En Xochimilco, donde viven los ajolotes salvajes, la basura en los canales
// es uno de sus peores problemas. Saca la basura que sale en 9 lugares del agua
// (tocándola o con las teclas 1 a 9, acomodadas como en el teclado numérico).
// ¡Cuidado! A veces sale un ajolotito: a ese NO lo toques.
escena("limpiar", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  empezarMusicaMinijuegos(); // si ya suena, sigue sonando
  let puntos = 0;
  let vidas = VIDAS_LIMPIA;
  let tiempo = SEGUNDOS_LIMPIA;
  let terminado = false;
  let empezado = false; // se vuelve true al terminar la cuenta regresiva

  // --- Fondo: un canal de Xochimilco ---
  // Arriba, la orilla de una CHINAMPA (las islas de cultivo de Xochimilco)
  // con flores, y una TRAJINERA de colores que pasa despacio.
  const colorChinampa = k.rgb(76, 140, 60);
  const colorOrilla = k.rgb(92, 70, 44);
  const coloresFlores = [k.rgb(255, 120, 170), k.rgb(255, 214, 90), k.rgb(255, 255, 255), k.rgb(255, 150, 70)];
  const colorLirio = k.rgb(70, 150, 80);
  const flores = Array.from({ length: Math.round(ANCHO_JUEGO / 14) }, (_, i) => ({
    x: IZQ_PANTALLA + i * 14 + (i % 3) * 3, y: 43 + (i % 4) * 2, color: coloresFlores[i % coloresFlores.length],
  }));
  const lirios = [60, 175, 300, 420].map((x, i) => ({ x, fase: i * 1.9 }));
  const posAdorno = k.vec2(0, 0);
  const ESCALA_TRAJINERA = k.vec2(2.5);
  fondoMinijuego("canal", {
    aguaArriba: 56,
    extra(t) {
      // Chinampa con flores
      posAdorno.x = IZQ_PANTALLA;
      posAdorno.y = 36;
      k.drawRect({ pos: posAdorno, width: ANCHO_JUEGO, height: 16, color: colorChinampa });
      posAdorno.y = 52;
      k.drawRect({ pos: posAdorno, width: ANCHO_JUEGO, height: 5, color: colorOrilla });
      for (const flor of flores) {
        posAdorno.x = flor.x;
        posAdorno.y = flor.y;
        k.drawRect({ pos: posAdorno, width: 3, height: 3, color: flor.color });
      }
      // Trajinera que cruza el canal (y vuelve a empezar)
      const recorrido = ANCHO_JUEGO + 140;
      posAdorno.x = IZQ_PANTALLA - 70 + ((t * 14) % recorrido);
      posAdorno.y = 60 + Math.sin(t * 1.5) * 1.2;
      k.drawSprite({ sprite: "trajinera", pos: posAdorno, anchor: "bot", scale: ESCALA_TRAJINERA });
      // Lirios flotando
      for (const lirio of lirios) {
        posAdorno.x = lirio.x + Math.sin(t * 0.6 + lirio.fase) * 6;
        posAdorno.y = 64 + Math.sin(t + lirio.fase) * 1.5;
        k.drawRect({ pos: posAdorno, width: 14, height: 4, color: colorLirio, radius: 2 });
      }
    },
  });

  // --- Los 9 lugares, acomodados como el teclado numérico ---
  //   7 8 9
  //   4 5 6
  //   1 2 3
  const TECLAS = ["7", "8", "9", "4", "5", "6", "1", "2", "3"];
  const lugares = TECLAS.map((tecla, i) => ({
    tecla,
    pos: k.vec2(120 + (i % 3) * 120, 105 + Math.floor(i / 3) * 78),
    posNumero: k.vec2(144 + (i % 3) * 120, 127 + Math.floor(i / 3) * 78), // su numerito
    cosa: null, // lo que está saliendo ahí (o null si está vacío)
  }));

  // Dibujamos los 9 lugares como REMOLINOS de agua con su número
  const colorHoyo = k.rgb(20, 60, 54);
  const colorAnillo = k.rgb(170, 225, 210);
  const colorInsignia = k.rgb(16, 40, 36);
  const colorNumero = k.rgb(190, 235, 220);
  const posInsignia = k.vec2(0, 0);
  k.add([
    k.z(0),
    {
      draw() {
        const t = k.time();
        lugares.forEach((lugar, i) => {
          k.drawCircle({ pos: lugar.pos, radius: 26, color: colorHoyo, opacity: 0.35 });
          // Dos anillos que laten como un remolino
          const latido = Math.sin(t * 2.5 + i);
          k.drawCircle({ pos: lugar.pos, radius: 30 + latido * 2, fill: false, outline: { width: 2, color: colorAnillo }, opacity: 0.35 });
          if (!modoLigero) {
            k.drawCircle({ pos: lugar.pos, radius: 18 - latido * 2, fill: false, outline: { width: 2, color: colorAnillo }, opacity: 0.25 });
          }
          // Insignia con el número (para jugar con el teclado)
          posInsignia.x = lugar.pos.x + 24;
          posInsignia.y = lugar.pos.y + 22;
          k.drawCircle({ pos: posInsignia, radius: 9, color: colorInsignia, opacity: 0.8 });
          textoRapido("limpia-num-" + lugar.tecla, { text: lugar.tecla, pos: lugar.posNumero, size: 12, color: colorNumero, anchor: "center" });
        });
      },
    },
  ]);

  // --- Que salga algo en un lugar vacío ---
  function sacarAlgo() {
    if (terminado || !empezado) return;
    const vacios = lugares.filter((lugar) => !lugar.cosa);
    if (vacios.length === 0) return;
    const lugar = k.choose(vacios);
    const esAjolotito = k.rand() < 0.2; // 1 de cada 5 es un ajolotito
    // Mientras más avanza el juego, menos tiempo se queda afuera
    const segundosAfuera = (1.5 - (SEGUNDOS_LIMPIA - tiempo) * 0.025) / dificultadActual().velocidad;
    const cosa = k.add([
      esAjolotito ? k.sprite("ajolote-rosa-larva", { anim: "nadar" }) : k.sprite("basura"),
      k.pos(lugar.pos),
      k.anchor("center"),
      k.scale(0),
      k.timer(),
      k.z(10),
      { esAjolotito },
    ]);
    lugar.cosa = cosa;
    // Sale con un "pop" y un chapuzoncito
    if (!modoLigero) chapuzon(lugar.pos.x, lugar.pos.y + 6);
    const tamano = esAjolotito ? 2.8 : 3.5;
    cosa.tween(0, tamano, 0.15, (t) => { cosa.scale = k.vec2(t); }, k.easings.easeOutBack);
    // Si nadie la toca, se vuelve a hundir
    cosa.wait(segundosAfuera, () => {
      if (lugar.cosa === cosa) lugar.cosa = null;
      cosa.tween(tamano, 0, 0.12, (t) => { cosa.scale = k.vec2(t); }).onEnd(() => cosa.destroy());
    });
  }
  // Cada vez sale más seguido
  function programarSiguiente() {
    if (terminado) return;
    sacarAlgo();
    k.wait(Math.max(0.4, 0.85 - (SEGUNDOS_LIMPIA - tiempo) * 0.015) / dificultadActual().velocidad, programarSiguiente);
  }
  // Empieza después de la cuenta regresiva (ver abajo)

  // --- Tocar un lugar (con el dedo/mouse o con su tecla) ---
  function tocarLugar(lugar) {
    if (terminado || !lugar.cosa) return;
    const cosa = lugar.cosa;
    lugar.cosa = null;
    cosa.destroy();
    if (cosa.esAjolotito) {
      vidas--;
      k.shake(8);
      destelloRojo();
      k.add(crearTextoFlotante("¡Es un ajolotito!", lugar.pos.x, lugar.pos.y - 30, k.rgb(255, 150, 180)));
      if (vidas <= 0) terminar();
    } else {
      puntos++;
      chapuzon(lugar.pos.x, lugar.pos.y, [COLOR_GOTA, k.rgb(184, 192, 200)]); // ¡fuera basura!
      k.add(crearTextoFlotante("+1", lugar.pos.x, lugar.pos.y - 30, COLOR_DORADO));
    }
  }
  k.onMousePress(() => {
    const punto = k.toWorld(k.mousePos()); // por la cámara centrada
    const lugar = lugares.find((l) => l.pos.dist(punto) < 38);
    if (lugar) tocarLugar(lugar);
  });
  for (const lugar of lugares) {
    k.onKeyPress(lugar.tecla, () => tocarLugar(lugar));
  }

  // --- Reloj ---
  k.onUpdate(() => {
    if (terminado || !empezado) return;
    tiempo -= k.dt();
    if (tiempo <= 0) terminar();
  });

  // --- Marcador ---
  crearMarcador({
    icono: "basura",
    puntos: () => puntos,
    tiempo: () => tiempo,
    tiempoTotal: SEGUNDOS_LIMPIA,
    vidas: () => vidas,
    vidasMax: VIDAS_LIMPIA,
  });
  k.add([
    k.text("Toca la basura (o su número)\n¡No toques a los ajolotitos!", { size: 15, align: "center" }),
    k.pos(240, 332),
    k.anchor("center"),
    k.opacity(1),
    k.lifespan(3, { fade: 0.5 }),
    k.z(100),
  ]);
  cuentaRegresiva(() => {
    empezado = true;
    programarSiguiente();
  });

  function terminar() {
    if (terminado) return;
    terminado = true;
    for (const lugar of lugares) {
      if (lugar.cosa) lugar.cosa.destroy();
      lugar.cosa = null;
    }
    const nuevoRecord = puntos > datosJuego.mejorLimpia;
    datosJuego.mejorLimpia = Math.max(datosJuego.mejorLimpia, puntos);
    premiarMinijuego({
      titulo: vidas <= 0 ? "¡Cuidado con los ajolotitos!" : "¡Canal más limpio!",
      resultado: "Sacaste " + puntos + " basuras",
      monedas: Math.floor(puntos / BASURAS_POR_MONEDA),
      nuevoRecord,
      estrellas: puntos >= 30 ? 3 : puntos >= 20 ? 2 : puntos >= 10 ? 1 : 0,
    });
  }

  k.onKeyPress("0", () => irA("minijuegos"));
  k.onKeyPress("escape", () => irA("minijuegos"));
});

// ===== 8d. MINIJUEGO: MEMORAMA =====
// Voltea las tarjetas de dos en dos y encuentra las parejas.
// Se juega tocando, o con las flechas + ESPACIO.
escena("memorama", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  empezarMusicaMinijuegos(); // si ya suena, sigue sonando
  // Los dibujos del memorama (cada uno sale 2 veces)
  const DIBUJOS = ["lombriz", "gusanoSangre", "artemia", "moneda", "corazon", "corona"].slice(0, PAREJAS_MEMORAMA);

  // Revolver las tarjetas (algoritmo de Fisher-Yates):
  // de atrás para adelante, cambiamos cada tarjeta con una al azar.
  const mazo = [...DIBUJOS, ...DIBUJOS];
  for (let i = mazo.length - 1; i > 0; i--) {
    const j = Math.floor(k.rand(0, i + 1));
    [mazo[i], mazo[j]] = [mazo[j], mazo[i]];
  }

  let movimientos = 0;
  let parejas = 0;
  let primera = null;      // primera tarjeta volteada del turno
  let esperando = true;    // mientras se reparten o se voltean de regreso, no se puede tocar
  let seleccion = 0;       // tarjeta elegida con el teclado
  let usaTeclado = false;  // el marco solo aparece si usas las flechas

  const COLUMNAS = 4;
  const colorTapa = k.rgb(44, 66, 118);
  const colorTapaDentro = k.rgb(62, 92, 156);
  const colorBordeTapa = k.rgb(150, 180, 235);
  const colorCara = k.rgb(236, 244, 252);
  const colorPareja = k.rgb(178, 232, 196);
  const colorBordePareja = COLOR_DORADO;

  // --- Fondo: agua profunda y tranquila ---
  fondoMinijuego("profundo", { aguaArriba: 36, arenaY: 336 });

  const tarjetas = mazo.map((dibujo, i) => {
    const tarjeta = k.add([
      k.rect(72, 80, { radius: 8 }),
      k.pos(111 + (i % COLUMNAS) * 86, 92 + Math.floor(i / COLUMNAS) * 90),
      k.anchor("center"),
      k.color(colorTapa),
      k.outline(3, colorBordeTapa),
      k.scale(0),          // empiezan invisibles y se "reparten" (ver abajo)
      k.area(),
      k.timer(),
      { dibujo, volteada: false, encontrada: false },
    ]);
    // Reverso: un marco por dentro y un ajolotito de emblema
    tarjeta.dentro = tarjeta.add([k.rect(58, 66, { radius: 6 }), k.anchor("center"), k.color(colorTapaDentro), k.opacity(1)]);
    tarjeta.emblema = tarjeta.add([k.sprite("ajolote-rosa-larva", { frame: 0 }), k.anchor("center"), k.scale(2.6), k.opacity(1)]);
    // Cara: el dibujo (escondido hasta voltearla)
    tarjeta.icono = tarjeta.add([k.sprite(dibujo), k.anchor("center"), k.scale(3), k.opacity(0)]);
    tarjeta.onClick(() => {
      usaTeclado = false;
      voltear(tarjeta);
    });
    return tarjeta;
  });

  // --- Repartir: las tarjetas aparecen una por una con un rebote ---
  tarjetas.forEach((tarjeta, i) => {
    tarjeta.wait(0.1 + i * 0.06, () => {
      tarjeta.tween(0, 1, 0.3, (v) => { tarjeta.scale = k.vec2(v); }, k.easings.easeOutBack);
    });
  });
  const finReparto = 0.1 + tarjetas.length * 0.06 + 0.3;
  if (dificultadActual().id === "facil") {
    // En Fácil te enseñamos todas las cartas un momento antes de empezar
    k.wait(finReparto, () => { for (const t of tarjetas) animarVolteo(t, true); });
    k.wait(finReparto + 2.2, () => {
      for (const t of tarjetas) animarVolteo(t, false);
      esperando = false;
    });
  } else {
    k.wait(finReparto, () => { esperando = false; });
  }

  // Animación de voltear: se "aplasta" de lado, cambia de cara y se abre
  function animarVolteo(tarjeta, mostrarCara) {
    tarjeta.tween(1, 0, 0.1, (x) => { tarjeta.scale = k.vec2(x, 1); }).onEnd(() => {
      tarjeta.volteada = mostrarCara;
      tarjeta.icono.opacity = mostrarCara ? 1 : 0;
      tarjeta.emblema.opacity = mostrarCara ? 0 : 1;
      tarjeta.dentro.opacity = mostrarCara ? 0 : 1;
      tarjeta.color = mostrarCara ? colorCara : colorTapa;
      tarjeta.tween(0, 1, 0.1, (x) => { tarjeta.scale = k.vec2(x, 1); });
    });
  }

  // Temblar de lado a lado (cuando no son pareja)
  function temblar(tarjeta) {
    const x = tarjeta.pos.x;
    tarjeta.tween(0, 1, 0.35, (v) => {
      tarjeta.pos = k.vec2(x + Math.sin(v * Math.PI * 6) * 6 * (1 - v), tarjeta.pos.y);
    });
  }

  function voltear(tarjeta) {
    if (esperando || tarjeta.volteada || tarjeta.encontrada || tarjeta === primera) return;
    sonarClick();
    animarVolteo(tarjeta, true);
    if (!primera) {
      primera = tarjeta;
      return;
    }
    // Es la segunda tarjeta del turno
    movimientos++;
    const segunda = tarjeta;
    if (primera.dibujo === segunda.dibujo) {
      // ¡Pareja!
      primera.encontrada = true;
      segunda.encontrada = true;
      const par = [primera, segunda];
      primera = null;
      parejas++;
      k.wait(0.25, () => {
        for (const t of par) {
          t.color = colorPareja;
          t.outline.color = colorBordePareja;
          // Destello dorado y un brinquito de gusto
          chapuzon(t.pos.x, t.pos.y, [COLOR_DORADO, k.rgb(255, 255, 255)]);
          apachurrar(t, 1.18);
        }
        k.add(crearTextoFlotante("¡Pareja!", segunda.pos.x, segunda.pos.y - 50, COLOR_DORADO));
      });
      if (parejas === PAREJAS_MEMORAMA) k.wait(0.8, terminar);
    } else {
      // No son iguales: se voltean de regreso después de un momento
      esperando = true;
      const par = [primera, segunda];
      primera = null;
      // Más difícil = menos tiempo para ver las cartas equivocadas
      const vistazo = 1 / dificultadActual().velocidad;
      k.wait(0.45 * vistazo, () => { for (const t of par) temblar(t); });
      k.wait(0.9 * vistazo, () => {
        for (const t of par) animarVolteo(t, false);
        esperando = false;
      });
    }
  }

  // --- Teclado: flechas para moverte, ESPACIO o ENTER para voltear ---
  function mover(columnas, filas) {
    usaTeclado = true;
    const columna = (seleccion % COLUMNAS + columnas + COLUMNAS) % COLUMNAS;
    const totalFilas = tarjetas.length / COLUMNAS;
    const fila = (Math.floor(seleccion / COLUMNAS) + filas + totalFilas) % totalFilas;
    seleccion = fila * COLUMNAS + columna;
  }
  k.onKeyPress("left", () => mover(-1, 0));
  k.onKeyPress("right", () => mover(1, 0));
  k.onKeyPress("up", () => mover(0, -1));
  k.onKeyPress("down", () => mover(0, 1));
  k.onKeyPress(["space", "enter"], () => {
    usaTeclado = true;
    voltear(tarjetas[seleccion]);
  });

  // --- Marcador: movimientos y las parejas encontradas (con sus dibujos) ---
  const colorMarco = COLOR_DORADO;
  const posParejaIcono = k.vec2(0, 18);
  const posEtiquetaMovs = k.vec2(80, 18);
  const colorApagado = k.rgb(70, 80, 110);
  crearMarcador({
    icono: "estrella",
    puntos: () => movimientos,
    extra() {
      textoRapido("memo-etiqueta", { text: "movimientos", pos: posEtiquetaMovs, size: 12, color: k.rgb(170, 185, 210), anchor: "left" });
      DIBUJOS.forEach((dibujo, i) => {
        posParejaIcono.x = 268 + i * 34;
        const encontrada = tarjetas.some((t) => t.encontrada && t.dibujo === dibujo);
        k.drawSprite({ sprite: dibujo, pos: posParejaIcono, anchor: "center", scale: ESCALA_2, color: encontrada ? undefined : colorApagado, opacity: encontrada ? 1 : 0.5 });
      });
    },
  });
  k.add([
    k.z(100),
    {
      draw() {
        if (usaTeclado && tarjetas[seleccion].exists()) {
          const t = tarjetas[seleccion];
          k.drawRect({
            pos: t.pos, width: 82, height: 90, anchor: "center", radius: 10,
            fill: false, outline: { width: 3, color: colorMarco },
          });
        }
      },
    },
  ]);
  crearBoton("Salir (0)", 430, 336, 90, () => irA("minijuegos"));

  function terminar() {
    // Quitamos las tarjetas y el marco para que el panel se vea limpio
    usaTeclado = false;
    for (const t of tarjetas) t.destroy();
    const nuevoRecord = datosJuego.mejorMemorama === 0 || movimientos < datosJuego.mejorMemorama;
    if (nuevoRecord) datosJuego.mejorMemorama = movimientos;
    premiarMinijuego({
      titulo: "¡Encontraste todas!",
      resultado: "Lo lograste en " + movimientos + " movimientos",
      monedas: monedasMemorama(movimientos),
      nuevoRecord,
      estrellas: monedasMemorama(movimientos), // 3, 2 o 1 estrellas (igual que las monedas)
    });
  }

  k.onKeyPress("0", () => irA("minijuegos"));
  k.onKeyPress("escape", () => irA("minijuegos"));
});

// ===== 8d2. MINIJUEGO: ELIMINAR BASURA =====
// La basura cae al lago. Atrápala con la canasta antes de que llegue al fondo.
// Hay 20 niveles: en cada uno cae MÁS basura y MÁS rápido.
//   · Flechas ← → (o A y D), o toca la pantalla para mover la canasta.
//   · Desde el nivel 5: ESPACIO = BOOST (1 s súper rápido, 3 s de recarga).
//   · En el nivel 20 tienes 2 canastas que se mueven juntas.
//   · P o ESC (o el botón II) = pausa.
// Ganar un nivel nuevo da monedas. Si pierdes, ¡la basura ensucia la pecera!
const NIVEL_FINAL_BASURA = 20;
const TIPOS_BASURA_LAGO = 4;          // botella, lata, bolsa, envase
const MANCHAS_SI_PIERDES_BASURA = 3;  // manchas que caen en la pecera si pierdes
const MONEDAS_NIVEL_BASURA = 1;       // premio por ganar un nivel NUEVO
const MONEDAS_NIVEL_FINAL_BASURA = 5; // premio especial por ganar el nivel 20

// Medidas del lago (diseño de 480 x 360)
const LAGO_FONDO_Y = 318;             // aquí empieza la arena: si la basura llega, es fallo
const CANASTA_Y = 298;
const MITAD_CANASTA = 32;             // la canasta mide 64 de ancho
const SEPARACION_CANASTAS = 240;      // distancia entre las 2 canastas del nivel 20
const ESCALA_CANASTA = k.vec2(4, 4);
const ESCALA_CANASTA_APLASTADA = k.vec2(4.8, 3.2);

// Las reglas de cada nivel.
// 👉 Si un nivel está muy fácil o muy difícil, cambia estos números.
function configurarNivelBasura(nivel) {
  if (nivel === NIVEL_FINAL_BASURA) {
    // 🔥 NIVEL 20: lluvia de basura extremadamente rápida.
    return {
      meta: 90,              // basura que debes atrapar para ganar
      velocidadCaida: 430,   // píxeles por segundo
      intervalo: 0.4,        // cada cuántos segundos cae una tanda
      piezasPorVez: 5,       // piezas en cada tanda
      fallosPermitidos: 40,
      dosCanastas: true,
    };
  }
  return {
    meta: 12 + nivel * 4,                           // 16 en el nivel 1 ... 88 en el 19
    velocidadCaida: 84 + nivel * 7,                 // sube despacito
    intervalo: Math.max(0.55, 1.3 - nivel * 0.04),  // cada nivel cae más seguido
    piezasPorVez: 1 + Math.floor(nivel / 7),        // 2 piezas desde el nivel 7, 3 desde el 14
    fallosPermitidos: 3 + Math.floor(nivel * 1.2),  // más margen en niveles altos
    dosCanastas: false,
  };
}

// --- Dibujos: basura del lago (4 cuadros de 8 x 10) ---
const dibujoBotellaLago = [
  "...WW...",
  "...AA...",
  "..AAAA..",
  ".AWAAAA.",
  ".AWAAAA.",
  ".AAAAAA.",
  ".ATTTTA.",
  ".AAAAAA.",
  ".AAAAAA.",
  "..AAAA..",
];
const dibujoLataLago = [
  ".SSSSSS.",
  "SWSSSSSS",
  "TTTTTTTT",
  "TWTTTTTT",
  "TWTYYTTT",
  "TTTYYTTT",
  "TTTTTTTT",
  "SSSSSSSS",
  ".SSSSSS.",
  "........",
];
const dibujoBolsa = [
  "..S..S..",
  ".S....S.",
  ".S....S.",
  "WWWWWWWW",
  "WSWWWWWW",
  "WWWWWSWW",
  "WWWSWWWW",
  "WWWWWWSW",
  ".WWWWWW.",
  "..WWWW..",
];
const dibujoEnvase = [
  "........",
  "SSSSSSSS",
  "SWSSSSSS",
  ".YYYYYY.",
  ".YWYHHY.",
  ".YWYHHY.",
  ".YYYYYY.",
  "..YYYY..",
  "..YYYY..",
  "........",
];
// --- Canasta tejida (16 x 6) ---
const dibujoCanasta = [
  "MMMMMMMMMMMMMMMM",
  "MCIMCIMCIMCIMCIM",
  ".MICMICMICMICMI.",
  ".MCIMCIMCIMCIMC.",
  "..MICMICMICMIM..",
  "..MMMMMMMMMMMM..",
];
// --- Chispa (partículas al atrapar basura) ---
const dibujoChispa = [
  "..W..",
  ".WYW.",
  "WYYYW",
  ".WYW.",
  "..W..",
];
k.loadSprite("basuraLago",
  crearImagenPixel([dibujoBotellaLago, dibujoLataLago, dibujoBolsa, dibujoEnvase]),
  { sliceX: TIPOS_BASURA_LAGO },
);
k.loadSprite("canasta", crearImagenPixel([dibujoCanasta]));
k.loadSprite("chispa", crearImagenPixel([dibujoChispa]));

escena("atrapaBasura", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  empezarMusicaMinijuegos(); // si ya suena, sigue sonando
  // Juegas el siguiente nivel que no has ganado (o el 20 si ya los ganaste todos)
  const nivel = Math.min(datosJuego.nivelBasura, NIVEL_FINAL_BASURA);
  const config = { ...configurarNivelBasura(nivel) };
  // La dificultad elegida acelera la caída y la hace más seguida
  config.velocidadCaida *= velocidadNiveles();
  config.intervalo /= velocidadNiveles();
  let atrapadas = 0;
  let fallos = 0;
  let terminado = false;
  let empezado = false;      // se vuelve true al terminar la cuenta regresiva
  let enPausa = false;
  const colorArena = TEMAS_FONDO.lago.arena;
  const colorRojo = k.rgb(255, 110, 110);

  // --- Fondo: el mismo lago animado de "Atrapa la comida" ---
  fondoMinijuego("lago", { arenaY: LAGO_FONDO_Y });

  // --- El "mundo" ---
  // TODO lo que se mueve en el nivel es HIJO de este objeto.
  // Para pausar, solo congelamos al papá: ¡los hijos se congelan con él!
  const mundo = k.add([k.pos(0, 0), k.timer()]);
  let tiempoMundo = 0; // reloj del mundo: se detiene en la pausa
  mundo.onUpdate(() => { tiempoMundo += k.dt(); });

  // --- TU ajolote nada en el lago y reacciona ---
  // Se pone feliz cuando atrapas basura y triste cuando se te escapa.
  const etapa = ETAPAS[etapaActual()];
  const ALTURA_MASCOTA = 200;
  const mascota = mundo.add([
    k.sprite(spriteAjolote(), { anim: "nadar" }),
    k.pos(80, ALTURA_MASCOTA),
    k.anchor("center"),
    k.scale(etapa.escala * 0.8),
    k.opacity(0.85),
  ]);
  if (datosJuego.sombreroPuesto) {
    mascota.add([k.sprite(datosJuego.sombreroPuesto), k.pos(etapa.sombrero[0], etapa.sombrero[1]), k.anchor("bot"), k.opacity(0.85)]);
  }
  let direccionMascota = 1;
  let tiempoReaccion = 0;
  let caraMascota = "nadar";
  mascota.onUpdate(() => {
    const alturaDeseada = ALTURA_MASCOTA + Math.sin(tiempoMundo * 2) * 8;
    mascota.move(direccionMascota * 25, (alturaDeseada - mascota.pos.y) * 3);
    if (mascota.pos.x > 420) direccionMascota = -1;
    if (mascota.pos.x < 60) direccionMascota = 1;
    if (mascota.flipX !== (direccionMascota < 0)) {
      mascota.flipX = direccionMascota < 0;
      for (const hijo of mascota.children) {
        hijo.flipX = mascota.flipX;
        hijo.pos = k.vec2(mascota.flipX ? -etapa.sombrero[0] : etapa.sombrero[0], etapa.sombrero[1]);
      }
    }
    // Cuando se acaba la reacción, vuelve a nadar normal
    tiempoReaccion = Math.max(0, tiempoReaccion - k.dt());
    if (tiempoReaccion === 0 && caraMascota !== "nadar") {
      caraMascota = "nadar";
      mascota.play("nadar");
    }
  });
  function reaccionar(cara) {
    tiempoReaccion = 0.6;
    if (caraMascota !== cara) {
      caraMascota = cara;
      mascota.play(cara);
    }
  }

  // --- Chispas (partículas) al atrapar basura ---
  const cuadroChispa = k.getSprite("chispa").data.frames[0];
  const chispas = mundo.add([
    k.pos(0, 0),
    k.particles({
      max: 40,
      lifeTime: [0.3, 0.6],
      speed: [60, 140],
      acceleration: [k.vec2(0, 100), k.vec2(0, 200)], // caen un poquito
      scales: [1.5, 2.5],
      opacities: [1, 0],
      texture: cuadroChispa.tex,
      quads: [cuadroChispa.q],
    }, {
      direction: -90,   // hacia arriba
      spread: 70,
    }),
    k.z(50),
  ]);

  // --- Canastas ---
  // En el nivel 20 aparece una segunda canasta que copia a la primera.
  const crearCanasta = (x) => [
    k.sprite("canasta"),
    k.pos(x, CANASTA_Y),
    k.anchor("center"),
    k.scale(ESCALA_CANASTA),
    k.area({ isSensor: true }), // sensor: así detecta la basura que cae
    k.timer(),                  // para su animación de rebote
    k.z(10),
  ];
  const canasta = mundo.add(crearCanasta(config.dosCanastas ? 120 : 240));
  const canastaCopia = config.dosCanastas ? mundo.add(crearCanasta(120 + SEPARACION_CANASTAS)) : null;
  const limiteDerecho = config.dosCanastas ? SEPARACION_CANASTAS - MITAD_CANASTA : 480 - MITAD_CANASTA;
  const velocidadCanasta = config.dosCanastas ? 360 : 290;

  // Tween: la canasta se "aplasta" y rebota al atrapar algo.
  function rebotar(laCanasta) {
    laCanasta.tween(ESCALA_CANASTA_APLASTADA, ESCALA_CANASTA, 0.3, (escala) => {
      laCanasta.scale = escala;
    }, k.easings.easeOutElastic);
  }

  // ===== BOOST (desde el nivel 5) =====
  // Como el turbo de un carrito: 1 segundo súper rápido y 3 segundos de recarga.
  const hayBoost = nivel >= 5;
  let multiplicadorBoost = 1;   // 1 = normal, 2 = el doble de rápido
  let boostListo = true;
  let textoBoost = hayBoost ? "BOOST listo (ESPACIO)" : "BOOST: desde el nivel 5";
  k.onKeyPress("space", () => {
    if (!hayBoost || !boostListo || enPausa || terminado || !empezado) return;
    boostListo = false;
    multiplicadorBoost = 2;
    textoBoost = "¡BOOST!";
    sonarClick();
    // El reloj del mundo se congela en la pausa, así el boost también.
    mundo.wait(1, () => {
      multiplicadorBoost = 1;
      textoBoost = "BOOST recargando...";
      mundo.wait(3, () => {
        boostListo = true;
        textoBoost = "BOOST listo (ESPACIO)";
      });
    });
  });

  // ===== INERCIA =====
  // La canasta no frena en seco: se desliza un poquito, como unos patines.
  let velocidadActualCanasta = 0;
  let proximaEstela = 0; // burbujitas que deja al moverse
  canasta.onUpdate(() => {
    // ¿Hacia dónde quieres ir? (-1 = izquierda, 1 = derecha, 0 = nada)
    let direccion = 0;
    if (!terminado && empezado) {
      if (k.isKeyDown("left") || k.isKeyDown("a")) direccion = -1;
      if (k.isKeyDown("right") || k.isKeyDown("d")) direccion = 1;
      // Con el dedo o el mouse: va hacia donde estás tocando
      if (k.isMouseDown()) {
        const distancia = k.toWorld(k.mousePos()).x - canasta.pos.x;
        if (Math.abs(distancia) > 6) direccion = Math.sign(distancia);
      }
    }
    const velocidadDeseada = direccion * velocidadCanasta * multiplicadorBoost;
    // "Agarre": alto = responde rápido; bajo = se resbala (¡con boost se resbala MÁS!)
    let agarre = 12;
    if (direccion === 0) agarre = multiplicadorBoost > 1 ? 2 : 5;
    // lerp = acercarse poco a poco a un número, como frenar suavecito
    velocidadActualCanasta = k.lerp(velocidadActualCanasta, velocidadDeseada, Math.min(1, agarre * k.dt()));
    // Si choca con la orilla, se detiene ahí
    let x = canasta.pos.x + velocidadActualCanasta * k.dt();
    if (x <= MITAD_CANASTA || x >= limiteDerecho) velocidadActualCanasta = 0;
    x = k.clamp(x, MITAD_CANASTA, limiteDerecho);
    // ⚠️ En v4000 se asigna "pos" completa para que el motor se entere
    canasta.pos = k.vec2(x, CANASTA_Y);
    if (canastaCopia) canastaCopia.pos = k.vec2(x + SEPARACION_CANASTAS, CANASTA_Y);
    // Al moverse rápido deja una estela de burbujitas
    proximaEstela -= k.dt();
    if (Math.abs(velocidadActualCanasta) > 120 && proximaEstela <= 0) {
      proximaEstela = modoLigero ? 0.35 : 0.12;
      const atras = -Math.sign(velocidadActualCanasta) * 30;
      for (const c of canastaCopia ? [canasta, canastaCopia] : [canasta]) {
        mundo.add(crearBurbujita(c.pos.x + atras, CANASTA_Y + 4, k.rand(1.5, 2.5)));
      }
    }
  });

  // --- Lluvia de basura ---
  function soltarBasura(x, alturaExtra) {
    const basura = mundo.add([
      k.sprite("basuraLago", { frame: k.randi(0, TIPOS_BASURA_LAGO), flipX: k.chance(0.5) }),
      k.pos(x, 20 - alturaExtra),          // empieza arriba, detrás del marcador
      k.anchor("center"),
      k.scale(3),
      k.rotate(0),
      k.area({ isSensor: true }),
      k.z(5),
      "basuraLago",
      {
        giro: k.rand(-90, 90),
        update() {
          // Cae dando vueltecitas
          this.angle += this.giro * k.dt();
          this.pos = k.vec2(this.pos.x, this.pos.y + config.velocidadCaida * k.dt());
          // Llegó al fondo = fallo
          if (terminado || this.pos.y < LAGO_FONDO_Y) return;
          this.destroy();
          fallos++;
          k.shake(4);   // 📳 la pantalla tiembla
          destelloRojo();
          chapuzon(this.pos.x, LAGO_FONDO_Y, [colorArena]); // levanta arena
          mundo.add([...crearTextoFlotante("¡Fallo!", this.pos.x, LAGO_FONDO_Y - 16, colorRojo), "flotante"]);
          reaccionar("triste");
          if (fallos > config.fallosPermitidos) terminar(false);
        },
      },
    ]);
    return basura;
  }
  // El generador usa el reloj del mundo: en la pausa deja de soltar basura.
  mundo.loop(config.intervalo, () => {
    if (terminado || !empezado) return;
    for (let numero = 0; numero < config.piezasPorVez; numero++) {
      soltarBasura(k.rand(18, 462), numero * 54);
    }
  });

  // --- Colisión: la canasta atrapa la basura ---
  function atrapar(laCanasta, basura) {
    if (terminado) return;
    chispas.pos = basura.pos.clone();
    chispas.emit(modoLigero ? 3 : 6);
    chapuzon(basura.pos.x, basura.pos.y);
    mundo.add([...crearTextoFlotante("+1", basura.pos.x, basura.pos.y - 14, COLOR_DORADO), "flotante"]);
    basura.destroy();
    atrapadas++;
    rebotar(laCanasta);
    reaccionar("feliz");
    if (atrapadas >= config.meta) terminar(true);
  }
  canasta.onCollide("basuraLago", (basura) => atrapar(canasta, basura));
  if (canastaCopia) canastaCopia.onCollide("basuraLago", (basura) => atrapar(canastaCopia, basura));

  // --- Marcador (el mismo de los otros minijuegos) ---
  // En vez de la barra de tiempo, aquí la barra muestra cuánto falta para la meta.
  const colorBarraMeta = k.rgb(90, 220, 120);
  const colorFondoBarra = k.rgb(40, 55, 80);
  const colorEtiqueta = k.rgb(10, 20, 36);
  const posBarra = k.vec2(150, 12);
  const posMeta = k.vec2(306, 18);
  const posFallos = k.vec2(472, 18);
  const posEtiqueta = k.vec2(IZQ_PANTALLA, 36);
  const posNivel = k.vec2(10, 48);
  const posBoost = k.vec2(110, 48);
  crearMarcador({
    icono: "canasta",
    puntos: () => atrapadas,
    extra() {
      k.drawRect({ pos: posBarra, width: 148, height: 12, color: colorFondoBarra, radius: 6 });
      k.drawRect({ pos: posBarra, width: Math.min(148, 148 * atrapadas / config.meta), height: 12, color: colorBarraMeta, radius: 6 });
      textoRapido("basura-meta", { text: "/" + config.meta, pos: posMeta, size: 16, color: COLOR_TEXTO, anchor: "left" });
      // Fallos: se ponen rojos cuando te quedan 2 o menos
      const peligro = config.fallosPermitidos - fallos <= 2;
      textoRapido("basura-fallos", { text: "Fallos " + fallos + "/" + config.fallosPermitidos, pos: posFallos, size: 14, color: peligro ? colorRojo : COLOR_TEXTO, anchor: "right" });
      // Segunda fila: nivel y boost
      k.drawRect({ pos: posEtiqueta, width: ANCHO_JUEGO, height: 24, color: colorEtiqueta, opacity: 0.45 });
      textoRapido("basura-nivel", { text: "Nivel " + nivel, pos: posNivel, size: 14, color: COLOR_DORADO, anchor: "left" });
      textoRapido("basura-boost", { text: textoBoost, pos: posBoost, size: 12, color: multiplicadorBoost > 1 ? colorRojo : COLOR_TEXTO, anchor: "left" });
    },
  });

  // Instrucciones mientras corre la cuenta regresiva (se borran solas)
  let aviso = "Nivel " + nivel + ": ¡atrapa " + config.meta + "!\nToca o usa ← → para mover la canasta";
  if (nivel === 5) aviso += "\n¡Nuevo! ESPACIO = BOOST";
  if (config.dosCanastas) aviso = "¡NIVEL FINAL!\n¡Dos canastas, mucha basura!";
  k.add([
    k.text(aviso, { size: 15, align: "center" }),
    k.pos(240, 240),
    k.anchor("center"),
    k.opacity(1),
    k.lifespan(2.6, { fade: 0.5 }),
    k.z(100),
  ]);
  cuentaRegresiva(() => { empezado = true; });

  // ===== PAUSA =====
  // Pausar es como congelar una película: todo se queda quieto
  // hasta que le das "play" otra vez.
  let piezasPausa = [];
  function alternarPausa() {
    if (terminado) return;
    enPausa = !enPausa;
    mundo.paused = enPausa; // congela (o descongela) al mundo y a TODOS sus hijos
    if (enPausa) {
      // El menú NO es hijo del mundo, por eso no se congela.
      const sombra = k.add([k.rect(ANCHO_JUEGO, ALTO_JUEGO), k.pos(IZQ_PANTALLA, 0), k.color(0, 0, 0), k.opacity(0.6), k.z(200)]);
      const titulo = k.add([k.text("PAUSA", { size: 40 }), k.pos(240, 110), k.anchor("center"), k.color(COLOR_DORADO), k.z(201)]);
      piezasPausa = [
        sombra,
        titulo,
        crearBoton("Seguir (P)", 240, 180, 200, alternarPausa),
        crearBoton("Salir (0)", 240, 225, 200, () => irA("minijuegos")),
      ];
      // Botones hasta adelante (y su texto todavía más adelante)
      for (const pieza of piezasPausa.slice(2)) {
        pieza.use(k.z(201));
        for (const hijo of pieza.children) hijo.use(k.z(202));
      }
    } else {
      for (const pieza of piezasPausa) k.destroy(pieza);
      piezasPausa = [];
    }
  }
  crearBoton("II", 456, 48, 34, alternarPausa); // botón de pausa (para el celular)
  k.onKeyPress("p", alternarPausa);
  k.onKeyPress("escape", alternarPausa);
  k.onKeyPress("0", () => irA("minijuegos")); // salir sin premio

  // --- Fin del nivel ---
  function terminar(gano) {
    if (terminado) return;
    terminado = true;
    let monedas = 0;
    let nuevoRecord = false;
    let manchasNuevas = 0;
    if (gano) {
      // Solo ganas monedas la PRIMERA vez que pasas un nivel
      if (nivel === datosJuego.nivelBasura) {
        monedas = nivel === NIVEL_FINAL_BASURA ? MONEDAS_NIVEL_FINAL_BASURA : MONEDAS_NIVEL_BASURA;
        datosJuego.nivelBasura++;
        nuevoRecord = true;
      }
    } else {
      // ¡Castigo! La basura que no atrapaste ensucia la pecera.
      manchasNuevas = Math.min(MANCHAS_SI_PIERDES_BASURA, MAXIMO_MANCHAS - datosJuego.manchas);
      datosJuego.manchas += manchasNuevas;
    }
    // Estrellas: 3 sin fallos, 2 con pocos fallos, 1 si apenas lo lograste
    let estrellas = 0;
    if (gano) estrellas = fallos === 0 ? 3 : fallos <= config.fallosPermitidos / 2 ? 2 : 1;

    // Letrero grande que aparece con un rebote
    const letrero = mundo.add([
      k.text(gano ? "¡NIVEL SUPERADO!" : "¡Oh no!", { size: 36 }),
      k.pos(240, 150),
      k.anchor("center"),
      k.color(gano ? COLOR_DORADO : colorRojo),
      k.scale(0),
      k.z(150),
    ]);
    mundo.tween(0, 1, 0.5, (tamano) => { letrero.scale = k.vec2(tamano); }, k.easings.easeOutBack);
    reaccionar(gano ? "feliz" : "triste");
    tiempoReaccion = 99; // se queda con esa cara hasta salir

    mundo.wait(1.3, () => {
      // Limpiamos la pantalla para que el panel se vea bien
      letrero.destroy();
      for (const cosa of [...mundo.get("basuraLago"), ...mundo.get("flotante")]) cosa.destroy();
      chispas.destroy();
      mundo.paused = true;
      let titulo = gano ? "¡Nivel " + nivel + " superado!" : "¡Se escapó mucha basura!";
      if (gano && nivel === NIVEL_FINAL_BASURA) titulo = "¡GANASTE LOS 20 NIVELES!";
      let resultado = "Atrapaste " + atrapadas + " de " + config.meta;
      if (!gano) resultado = manchasNuevas > 0 ? "La pecera se ensució (+" + manchasNuevas + " manchas)" : "¡Tu pecera está muy sucia!";
      else if (!nuevoRecord) resultado = "Ya habías ganado este nivel";
      premiarMinijuego({ titulo, resultado, monedas, nuevoRecord, estrellas });
    });
  }
});

// ===== 8d3. MINIJUEGO: ESCAPA DE LAS CARPAS =====
// Una carpa te persigue por el canal. Tú nadas hacia adelante y esquivas la basura.
// Dato real: la carpa NO es de Xochimilco; se come los huevos y crías del ajolote.
//   · Flechas ↑ ↓ (o W y S, o 1 y 2), o toca la pantalla para subir y bajar.
//   · Tienes 3 vidas: cada basura que te pega te quita una ¡y la carpa se acerca!
//   · Llega a la meta (en metros) para escapar.
//   · Desde el nivel 4 la basura flota; desde el 5 hay BOOST (ESPACIO);
//     desde el 8 la carpa EMBISTE (avisa con "!"); en el nivel 15, ¡dos carpas!
//   · P o ESC (o el botón II) = pausa.
// Ganar un nivel nuevo da monedas.
const NIVEL_FINAL_CARPAS = 15;
const VIDAS_CARPAS = 3;
const MONEDAS_NIVEL_CARPAS = 1;        // premio por ganar un nivel NUEVO
const MONEDAS_NIVEL_FINAL_CARPAS = 5;  // premio especial por ganar el nivel 15
const PIXELES_POR_METRO = 10;

// Medidas del canal (diseño de 480 x 360)
const CANAL_ARRIBA = 62;      // donde empieza el agua (arriba está el marcador)
const CANAL_FONDO = 322;      // donde empieza el lodo
const NADO_ARRIBA = 84;       // lo más alto que puedes nadar
const NADO_ABAJO = 300;       // lo más bajo
const X_JUGADOR = 300;        // tu ajolote se queda en esta x (el canal se mueve)
const X_CARPA = 70;           // donde nada la carpa al principio
const ACERCAMIENTO_POR_GOLPE = 45; // cada golpe, la carpa se acerca esto

// Las reglas de cada nivel.
// 👉 Si un nivel está muy fácil o muy difícil, cambia estos números.
function configurarNivelCarpas(nivel) {
  if (nivel === NIVEL_FINAL_CARPAS) {
    // 🔥 NIVEL 15: dos carpas, mucha basura que flota y embestidas.
    return {
      meta: 600, velocidad: 220, intervalo: 0.68, piezasPorVez: 1, flotacion: 24,
      basuraFlota: true, embestidas: true, cadaEmbestida: 3.5, persecucion: 3, dosCarpas: true,
    };
  }
  return {
    meta: 200 + nivel * 30,                          // metros: 230 en el nivel 1 ... 620 en el 14
    velocidad: 120 + nivel * 7,                      // qué tan rápido avanza el canal
    intervalo: Math.max(0.6, 1.5 - nivel * 0.065),   // cada vez sale basura más seguido
    piezasPorVez: 1,                                 // 👉 súbelo a 2 para un reto extremo
    basuraFlota: nivel >= 4,                         // la basura sube y baja
    flotacion: 16 + nivel,                           // qué tanto sube y baja
    embestidas: nivel >= 8,                          // la carpa se lanza hacia ti
    cadaEmbestida: Math.max(3.5, 7 - (nivel - 8) * 0.5),
    persecucion: 1.2 + nivel * 0.12,                 // qué tan rápido te sigue arriba/abajo
    dosCarpas: false,
  };
}

escena("carpas", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  empezarMusicaMinijuegos(); // si ya suena, sigue sonando
  // Juegas el siguiente nivel que no has ganado (o el 15 si ya los ganaste todos)
  const nivel = Math.min(datosJuego.nivelCarpas, NIVEL_FINAL_CARPAS);
  const config = { ...configurarNivelCarpas(nivel) };
  // La dificultad elegida acelera el canal y la basura sale más seguido
  config.velocidad *= velocidadNiveles();
  config.intervalo /= velocidadNiveles();
  let vidas = VIDAS_CARPAS;
  let golpes = 0;
  let metros = 0;
  let terminado = false;
  let empezado = false;      // se vuelve true al terminar la cuenta regresiva
  let enPausa = false;
  let invulnerable = 0;      // segundos en que no te pueden pegar (después de un golpe)
  let multiplicadorBoost = 1;
  const colorRojo = k.rgb(255, 110, 110);

  // --- Fondo: el canal de Xochimilco ---
  fondoMinijuego("canal", { aguaArriba: CANAL_ARRIBA, arenaY: CANAL_FONDO });

  // --- El "mundo" ---
  // TODO lo que se mueve en el nivel es HIJO de este objeto.
  // Para pausar, solo congelamos al papá: ¡los hijos se congelan con él!
  const mundo = k.add([k.pos(0, 0), k.timer()]);
  let tiempoMundo = 0; // reloj del mundo: se detiene en la pausa
  let recorrido = 0;   // cuántos píxeles ha avanzado el canal
  mundo.onUpdate(() => {
    tiempoMundo += k.dt();
    const avance = config.velocidad * multiplicadorBoost * k.dt();
    // Antes de empezar, el canal avanza despacito (para que se vea vivo)
    recorrido += empezado && !terminado ? avance : avance * 0.25;
    if (empezado && !terminado) {
      metros += avance / PIXELES_POR_METRO;
      if (metros >= config.meta) terminar(true);
    }
  });

  // --- Fondo que se mueve: plantas lejanas (lentas) y cercanas (rápidas) ---
  // Lo de lejos se mueve más despacio que lo de cerca: así se siente profundidad.
  const LARGO_VUELTA = ANCHO_JUEGO + 120;
  const plantasLejos = Array.from({ length: 9 }, (_, i) => ({ x: i * 70, alto: 30 + ((i * 37) % 30) }));
  const plantasCerca = Array.from({ length: 6 }, (_, i) => ({ x: i * 115 + 40, alto: 44 + ((i * 53) % 36) }));
  const piedras = Array.from({ length: 12 }, (_, i) => ({ x: i * 58 + 10, tam: 5 + ((i * 7) % 8) }));
  const colorLejos = k.rgb(40, 96, 78);
  const colorCerca = k.rgb(70, 150, 80);
  const colorCerca2 = k.rgb(92, 172, 96);
  const colorPiedra = k.rgb(82, 66, 46);
  const colorRayita = k.rgb(220, 245, 255);
  const pos = k.vec2(0, 0);
  const enPantalla = (x, velocidad) => {
    const corrido = (((x - recorrido * velocidad) % LARGO_VUELTA) + LARGO_VUELTA) % LARGO_VUELTA;
    return IZQ_PANTALLA - 60 + corrido;
  };
  mundo.add([
    {
      draw() {
        for (const p of plantasLejos) {
          pos.x = enPantalla(p.x, 0.35);
          pos.y = CANAL_FONDO - p.alto;
          k.drawRect({ pos, width: 7, height: p.alto, color: colorLejos, opacity: 0.6 });
        }
        for (const p of piedras) {
          pos.x = enPantalla(p.x, 1);
          pos.y = CANAL_FONDO + 6 + (p.tam % 4) * 6;
          k.drawRect({ pos, width: p.tam * 2, height: p.tam, color: colorPiedra });
        }
        for (const p of plantasCerca) {
          const segmentos = modoLigero ? 3 : 5;
          const altoPedazo = p.alto / segmentos;
          for (let s = 0; s < segmentos; s++) {
            pos.x = enPantalla(p.x, 1) + Math.sin(tiempoMundo * 2 + p.x + s * 0.6) * s * 1.4;
            pos.y = CANAL_FONDO - (s + 1) * altoPedazo;
            k.drawRect({ pos, width: 9 - s, height: altoPedazo + 1, color: s % 2 ? colorCerca2 : colorCerca });
          }
        }
        // Con BOOST: rayitas de velocidad
        if (multiplicadorBoost > 1 && !modoLigero) {
          for (let i = 0; i < 8; i++) {
            pos.x = enPantalla(i * 83, 2.2);
            pos.y = NADO_ARRIBA + ((i * 47) % (NADO_ABAJO - NADO_ARRIBA));
            k.drawRect({ pos, width: 30, height: 2, color: colorRayita, opacity: 0.5 });
          }
        }
      },
    },
  ]);

  // --- TU ajolote ---
  const etapa = ETAPAS[etapaActual()];
  const jugador = mundo.add([
    k.sprite(spriteAjolote(), { anim: "nadar" }),
    k.pos(X_JUGADOR, 190),
    k.anchor("center"),
    k.scale(etapa.escala),
    k.rotate(0),
    k.opacity(1),
    // Zona de choque un poco más chica que el dibujo: así es más justo
    k.area({ isSensor: true, scale: k.vec2(0.65, 0.5) }),
    k.timer(),
    k.z(10),
    "jugadorCarpas",
  ]);
  if (datosJuego.sombreroPuesto) {
    jugador.add([k.sprite(datosJuego.sombreroPuesto), k.pos(etapa.sombrero[0], etapa.sombrero[1]), k.anchor("bot"), k.opacity(1)]);
  }
  let tiempoReaccion = 0;
  let caraJugador = "nadar";
  function reaccionar(cara) {
    tiempoReaccion = 0.6;
    if (caraJugador !== cara) {
      caraJugador = cara;
      jugador.play(cara);
    }
  }

  // ===== INERCIA =====
  // Tu ajolote no frena en seco: se desliza un poquito, como en el agua de verdad.
  let velocidadY = 0;
  let proximaEstela = 0;
  jugador.onUpdate(() => {
    let direccion = 0; // -1 = arriba, 1 = abajo, 0 = nada
    if (!terminado && empezado) {
      if (k.isKeyDown("up") || k.isKeyDown("w") || k.isKeyDown("1")) direccion = -1;
      if (k.isKeyDown("down") || k.isKeyDown("s") || k.isKeyDown("2")) direccion = 1;
      // Con el dedo o el mouse: nada hacia donde estás tocando
      if (k.isMouseDown()) {
        const distancia = k.toWorld(k.mousePos()).y - jugador.pos.y;
        if (Math.abs(distancia) > 6) direccion = Math.sign(distancia);
      }
    }
    const velocidadDeseada = direccion * 240;
    const agarre = direccion === 0 ? 6 : 12;
    // lerp = acercarse poco a poco a un número, como frenar suavecito
    velocidadY = k.lerp(velocidadY, velocidadDeseada, Math.min(1, agarre * k.dt()));
    let y = jugador.pos.y + velocidadY * k.dt();
    if (y <= NADO_ARRIBA || y >= NADO_ABAJO) velocidadY = 0;
    y = k.clamp(y, NADO_ARRIBA, NADO_ABAJO);
    // ⚠️ En v4000 se asigna "pos" completa para que el motor se entere
    jugador.pos = k.vec2(X_JUGADOR, y);
    jugador.angle = velocidadY * 0.06; // se inclina hacia donde nada
    // Después de un golpe parpadea (y no le pueden volver a pegar)
    invulnerable = Math.max(0, invulnerable - k.dt());
    const visible = invulnerable > 0 ? (Math.sin(tiempoMundo * 30) > 0 ? 0.3 : 1) : 1;
    jugador.opacity = visible;
    for (const hijo of jugador.children) hijo.opacity = visible;
    // Burbujitas que deja al nadar
    proximaEstela -= k.dt();
    if (proximaEstela <= 0) {
      proximaEstela = modoLigero ? 0.4 : multiplicadorBoost > 1 ? 0.07 : 0.18;
      mundo.add(crearBurbujita(X_JUGADOR - 26, y + 2, k.rand(1.5, 2.5), k.vec2(-80, 0)));
    }
    // Cuando se acaba la reacción, vuelve a nadar normal
    tiempoReaccion = Math.max(0, tiempoReaccion - k.dt());
    if (tiempoReaccion === 0 && caraJugador !== "nadar") {
      caraJugador = "nadar";
      jugador.play("nadar");
    }
  });

  // --- La(s) carpa(s) ---
  // Te siguen arriba y abajo con un poco de retraso. Cada golpe que recibes,
  // se acercan. Con el BOOST se quedan atrás un ratito.
  let entrada = -160; // al principio vienen desde fuera de la pantalla
  mundo.tween(-160, 0, 1.8, (v) => { entrada = v; }, k.easings.easeOutQuad);
  const crearCarpa = (y) => mundo.add([
    k.sprite("carpa", { anim: "nadar" }),
    k.pos(X_CARPA - 160, y),
    k.anchor("center"),
    k.scale(3),
    k.area({ isSensor: true, scale: k.vec2(0.75, 0.6) }),
    k.timer(),
    k.z(9),
    "carpa",
    { objetivoY: y, embestida: 0, retroceso: 0, embistiendo: false },
  ]);
  const carpas = [crearCarpa(190)];
  if (config.dosCarpas) carpas.push(crearCarpa(120));
  carpas.forEach((carpa, i) => {
    carpa.onUpdate(() => {
      carpa.retroceso = Math.max(0, carpa.retroceso - 30 * k.dt());
      // La segunda carpa va "zigzagueando" por arriba y por abajo de ti.
      // Mientras embiste se queda en su altura: así, si te mueves, ¡la esquivas!
      if (!carpa.embistiendo) {
        const meta = jugador.pos.y + (i === 1 ? Math.sin(tiempoMundo * 1.3) * 80 : 0);
        carpa.objetivoY = k.lerp(carpa.objetivoY, meta, Math.min(1, config.persecucion * k.dt()));
      }
      const x = X_CARPA + entrada + golpes * ACERCAMIENTO_POR_GOLPE - carpa.retroceso + carpa.embestida + Math.sin(tiempoMundo * 3 + i) * 4;
      carpa.pos = k.vec2(x, k.clamp(carpa.objetivoY, NADO_ARRIBA, NADO_ABAJO));
    });
  });

  // --- Embestida (desde el nivel 8): avisa con "!" y se lanza hacia ti ---
  function embestir() {
    if (terminado || !empezado) return;
    const carpa = k.choose(carpas);
    if (carpa.embistiendo) return;
    carpa.embistiendo = true; // desde el aviso ya no cambia de altura
    const aviso = mundo.add([
      k.text("!", { size: 28 }), k.pos(carpa.pos.x + 20, carpa.pos.y - 34), k.anchor("center"), k.color(colorRojo), k.z(30),
      { update() { this.pos = k.vec2(carpa.pos.x + 20, carpa.pos.y - 34 + Math.sin(tiempoMundo * 20) * 2); } },
    ]);
    mundo.wait(0.6, () => {
      aviso.destroy();
      if (terminado) {
        carpa.embistiendo = false;
        return;
      }
      const hasta = X_JUGADOR - carpa.pos.x + carpa.embestida + 10; // hasta donde estás tú
      mundo.tween(0, hasta, 0.35, (v) => { carpa.embestida = v; }, k.easings.easeInQuad).onEnd(() => {
        mundo.wait(0.15, () => {
          mundo.tween(carpa.embestida, 0, 0.6, (v) => { carpa.embestida = v; }, k.easings.easeOutQuad)
            .onEnd(() => { carpa.embistiendo = false; });
        });
      });
    });
  }
  if (config.embestidas) mundo.loop(config.cadaEmbestida, embestir);

  // --- Basura en el camino ---
  // Sale por la derecha y avanza hacia ti con el canal.
  // "evitarY": la altura de la otra pieza de la tanda; esta sale lejos de ella
  // para que SIEMPRE quede un hueco por donde pasar.
  function soltarBasura(distanciaExtra, evitarY = null) {
    let yBase = k.rand(NADO_ARRIBA, NADO_ABAJO);
    if (evitarY !== null) {
      for (let intento = 0; intento < 10 && Math.abs(yBase - evitarY) < 90; intento++) yBase = k.rand(NADO_ARRIBA, NADO_ABAJO);
    }
    mundo.add([
      k.sprite("basuraCanal", { frame: k.randi(0, 3) }),
      k.pos(240 + CENTRO_X + 30 + distanciaExtra, yBase),
      k.anchor("center"),
      k.scale(3),
      k.rotate(k.rand(0, 360)),
      k.area({ isSensor: true, scale: k.vec2(0.65, 0.65) }),
      k.z(8),
      "basuraCanal",
      {
        fase: k.rand(0, 6),
        giro: k.rand(-60, 60),
        update() {
          const x = this.pos.x - config.velocidad * multiplicadorBoost * k.dt();
          // Desde el nivel 4 flota: sube y baja
          const y = config.basuraFlota ? yBase + Math.sin(tiempoMundo * 1.5 + this.fase) * config.flotacion : yBase;
          this.pos = k.vec2(x, k.clamp(y, NADO_ARRIBA, NADO_ABAJO));
          this.angle += this.giro * k.dt();
          if (x < IZQ_PANTALLA - 40) this.destroy(); // ya pasó: se borra
        },
      },
    ]);
    return yBase;
  }
  // El generador usa el reloj del mundo: en la pausa deja de soltar basura.
  mundo.loop(config.intervalo, () => {
    if (terminado || !empezado) return;
    let anterior = null;
    for (let numero = 0; numero < config.piezasPorVez; numero++) anterior = soltarBasura(numero * 140, anterior);
  });

  // --- Golpes ---
  function recibirGolpe(texto) {
    if (terminado || invulnerable > 0) return;
    vidas--;
    golpes++;
    invulnerable = 1.3;
    k.shake(8);   // 📳 la pantalla tiembla
    destelloRojo();
    mundo.add([...crearTextoFlotante(texto, X_JUGADOR, jugador.pos.y - 30, colorRojo), "flotante"]);
    reaccionar("triste");
    if (vidas <= 0) terminar(false);
  }
  jugador.onCollide("basuraCanal", (basura) => {
    if (terminado || invulnerable > 0) return;
    chapuzon(basura.pos.x, basura.pos.y, [k.rgb(184, 192, 200), COLOR_GOTA]);
    basura.destroy();
    recibirGolpe("¡Auch!");
  });
  jugador.onCollide("carpa", (carpa) => {
    if (terminado || invulnerable > 0) return;
    carpa.retroceso = 80; // después de morderte, se queda atrás un momento
    recibirGolpe("¡Te mordió!");
  });

  // ===== BOOST (desde el nivel 5) =====
  // Como el turbo de un carrito: 1 segundo súper rápido y 3 segundos de recarga.
  const hayBoost = nivel >= 5;
  let boostListo = true;
  let textoBoost = hayBoost ? "BOOST listo (ESPACIO)" : "BOOST: desde el nivel 5";
  k.onKeyPress("space", () => {
    if (!hayBoost || !boostListo || enPausa || terminado || !empezado) return;
    boostListo = false;
    multiplicadorBoost = 1.8;
    textoBoost = "¡BOOST!";
    sonarClick();
    for (const carpa of carpas) carpa.retroceso += 50; // ¡la dejas atrás!
    // El reloj del mundo se congela en la pausa, así el boost también.
    mundo.wait(1, () => {
      multiplicadorBoost = 1;
      textoBoost = "BOOST recargando...";
      mundo.wait(3, () => {
        boostListo = true;
        textoBoost = "BOOST listo (ESPACIO)";
      });
    });
  });

  // --- Marcador (el mismo de los otros minijuegos) ---
  // La barra muestra cuántos metros te faltan para escapar.
  const colorBarraMeta = k.rgb(100, 170, 255);
  const colorFondoBarra = k.rgb(40, 55, 80);
  const colorEtiqueta = k.rgb(10, 20, 36);
  const posBarra = k.vec2(150, 12);
  const posMeta = k.vec2(304, 18);
  const posEtiqueta = k.vec2(IZQ_PANTALLA, 36);
  const posNivel = k.vec2(10, 48);
  const posBoost = k.vec2(110, 48);
  crearMarcador({
    icono: "estrella",
    puntos: () => Math.floor(metros),
    vidas: () => vidas,
    vidasMax: VIDAS_CARPAS,
    extra() {
      k.drawRect({ pos: posBarra, width: 148, height: 12, color: colorFondoBarra, radius: 6 });
      k.drawRect({ pos: posBarra, width: Math.min(148, 148 * metros / config.meta), height: 12, color: colorBarraMeta, radius: 6 });
      textoRapido("carpas-meta", { text: "/" + config.meta + " m", pos: posMeta, size: 14, color: COLOR_TEXTO, anchor: "left" });
      // Segunda fila: nivel y boost
      k.drawRect({ pos: posEtiqueta, width: ANCHO_JUEGO, height: 24, color: colorEtiqueta, opacity: 0.45 });
      textoRapido("carpas-nivel", { text: "Nivel " + nivel, pos: posNivel, size: 14, color: COLOR_DORADO, anchor: "left" });
      textoRapido("carpas-boost", { text: textoBoost, pos: posBoost, size: 12, color: multiplicadorBoost > 1 ? colorRojo : COLOR_TEXTO, anchor: "left" });
    },
  });

  // Instrucciones mientras corre la cuenta regresiva (se borran solas)
  let aviso = "Nivel " + nivel + ": ¡nada " + config.meta + " metros!\nToca o usa ↑ ↓ para esquivar la basura";
  if (nivel === 4) aviso += "\n¡Nuevo! La basura flota";
  if (nivel === 5) aviso += "\n¡Nuevo! ESPACIO = BOOST";
  if (nivel === 8) aviso += "\n¡Cuidado! La carpa embiste (\"!\")";
  if (config.dosCarpas) aviso = "¡NIVEL FINAL!\n¡Dos carpas te persiguen!";
  k.add([
    k.text(aviso, { size: 14, align: "center" }),
    k.pos(240, 250),
    k.anchor("center"),
    k.opacity(1),
    k.lifespan(2.6, { fade: 0.5 }),
    k.z(100),
  ]);
  cuentaRegresiva(() => { empezado = true; });

  // ===== PAUSA =====
  // Pausar es como congelar una película: todo se queda quieto
  // hasta que le das "play" otra vez.
  let piezasPausa = [];
  function alternarPausa() {
    if (terminado) return;
    enPausa = !enPausa;
    mundo.paused = enPausa; // congela (o descongela) al mundo y a TODOS sus hijos
    if (enPausa) {
      // El menú NO es hijo del mundo, por eso no se congela.
      const sombra = k.add([k.rect(ANCHO_JUEGO, ALTO_JUEGO), k.pos(IZQ_PANTALLA, 0), k.color(0, 0, 0), k.opacity(0.6), k.z(200)]);
      const titulo = k.add([k.text("PAUSA", { size: 40 }), k.pos(240, 110), k.anchor("center"), k.color(COLOR_DORADO), k.z(201)]);
      piezasPausa = [
        sombra,
        titulo,
        crearBoton("Seguir (P)", 240, 180, 200, alternarPausa),
        crearBoton("Salir (0)", 240, 225, 200, () => irA("minijuegos")),
      ];
      // Botones hasta adelante (y su texto todavía más adelante)
      for (const pieza of piezasPausa.slice(2)) {
        pieza.use(k.z(201));
        for (const hijo of pieza.children) hijo.use(k.z(202));
      }
    } else {
      for (const pieza of piezasPausa) k.destroy(pieza);
      piezasPausa = [];
    }
  }
  crearBoton("II", 456, 48, 34, alternarPausa); // botón de pausa (para el celular)
  k.onKeyPress("p", alternarPausa);
  k.onKeyPress("escape", alternarPausa);
  k.onKeyPress("0", () => irA("minijuegos")); // salir sin premio

  // --- Fin del nivel ---
  function terminar(gano) {
    if (terminado) return;
    terminado = true;
    let monedas = 0;
    let nuevoRecord = false;
    if (gano && nivel === datosJuego.nivelCarpas) {
      // Solo ganas monedas la PRIMERA vez que pasas un nivel
      monedas = nivel === NIVEL_FINAL_CARPAS ? MONEDAS_NIVEL_FINAL_CARPAS : MONEDAS_NIVEL_CARPAS;
      datosJuego.nivelCarpas++;
      nuevoRecord = true;
    }
    // Estrellas: 3 sin golpes, 2 con uno, 1 con dos
    const estrellas = gano ? Math.max(1, 3 - golpes) : 0;

    if (gano) {
      // ¡Escapaste! Las carpas se rinden y se van
      for (const carpa of carpas) {
        carpa.flipX = true;
        mundo.tween(carpa.pos.x, IZQ_PANTALLA - 120, 1, (x) => { carpa.embestida = x - (X_CARPA + entrada + golpes * ACERCAMIENTO_POR_GOLPE); });
      }
      reaccionar("feliz");
    } else {
      // Te alcanzó: la carpa se lanza y tu ajolote se pone triste
      const carpa = carpas[0];
      mundo.tween(carpa.embestida, X_JUGADOR - carpa.pos.x + carpa.embestida - 30, 0.4, (v) => { carpa.embestida = v; }, k.easings.easeInQuad);
      reaccionar("triste");
    }
    tiempoReaccion = 99; // se queda con esa cara hasta salir
    for (const basura of mundo.get("basuraCanal")) basura.destroy();

    // Letrero grande que aparece con un rebote
    const letrero = mundo.add([
      k.text(gano ? "¡ESCAPASTE!" : "¡Te alcanzó!", { size: 36 }),
      k.pos(240, 150),
      k.anchor("center"),
      k.color(gano ? COLOR_DORADO : colorRojo),
      k.scale(0),
      k.z(150),
    ]);
    mundo.tween(0, 1, 0.5, (tamano) => { letrero.scale = k.vec2(tamano); }, k.easings.easeOutBack);

    mundo.wait(1.4, () => {
      // Limpiamos la pantalla para que el panel se vea bien
      letrero.destroy();
      for (const cosa of mundo.get("flotante")) cosa.destroy();
      mundo.paused = true;
      let titulo = gano ? "¡Nivel " + nivel + " superado!" : "¡La carpa te alcanzó!";
      if (gano && nivel === NIVEL_FINAL_CARPAS) titulo = "¡GANASTE LOS 15 NIVELES!";
      let resultado = gano ? "Nadaste " + config.meta + " metros" : "Llegaste a " + Math.floor(metros) + " de " + config.meta + " m";
      if (gano && !nuevoRecord) resultado = "Ya habías ganado este nivel";
      premiarMinijuego({ titulo, resultado, monedas, nuevoRecord, estrellas });
    });
  }
});

// ===== 8e. MENÚ DE MINIJUEGOS =====
// Cada minijuego es una "ficha". Para agregar uno nuevo: haz su escena
// y agrega su ficha aquí (aparece solito en el menú).
const MINIJUEGOS = [
  {
    escena: "jugar", nombre: "Atrapa la comida", icono: "lombriz", color: k.rgb(255, 168, 70),
    descripcion: "Atrapa gusanos y esquiva la basura",
    record: () => datosJuego.mejorMinijuego + " bocados", // (el trofeo ya dice que es récord)
  },
  {
    escena: "limpiar", nombre: "Limpia el canal", icono: "basura", color: k.rgb(80, 205, 170),
    descripcion: "Saca la basura, ¡no toques al ajolotito!",
    record: () => datosJuego.mejorLimpia + " basuras",
  },
  {
    escena: "memorama", nombre: "Memorama", icono: "corazon", color: k.rgb(175, 135, 255),
    descripcion: "Encuentra las parejas con pocos movimientos",
    record: () => datosJuego.mejorMemorama ? datosJuego.mejorMemorama + " movimientos" : "Sin récord",
  },
  {
    escena: "atrapaBasura", nombre: "Eliminar basura", icono: "canasta", color: k.rgb(255, 120, 120),
    descripcion: "Atrápala con la canasta: ¡20 niveles!",
    record: () => datosJuego.nivelBasura > NIVEL_FINAL_BASURA ? "¡Los 20!" : "Nivel " + datosJuego.nivelBasura + "/20",
  },
  {
    escena: "carpas", nombre: "Escapa de las carpas", icono: "carpa", escalaIcono: 2.6, color: k.rgb(100, 170, 255),
    descripcion: "Huye de la carpa y esquiva la basura",
    record: () => datosJuego.nivelCarpas > NIVEL_FINAL_CARPAS ? "¡Todos!" : "Nivel " + datosJuego.nivelCarpas,
  },
];

escena("minijuegos", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  empezarMusicaMinijuegos(); // si ya suena, sigue sonando
  // Fondo de agua profunda (sin arena) a todo lo ancho
  fondoMinijuego("profundo", { aguaArriba: 0, arenaY: 360 });

  // Título: cada letra sube y baja como una ola (con sombra)
  const TITULO = "MINIJUEGOS";
  [...TITULO].forEach((letra, i) => {
    const x = 240 + (i - (TITULO.length - 1) / 2) * 22;
    k.add([
      k.text(letra, { size: 30 }), k.pos(x + 2, 28), k.anchor("center"), k.color(10, 16, 40), k.opacity(0.6),
      { update() { this.pos = k.vec2(x + 2, 28 + Math.sin(k.time() * 3 - i * 0.5) * 4); } },
    ]);
    k.add([
      k.text(letra, { size: 30 }), k.pos(x, 26), k.anchor("center"), k.color(COLOR_DORADO),
      { update() { this.pos = k.vec2(x, 26 + Math.sin(k.time() * 3 - i * 0.5) * 4); } },
    ]);
  });
  const textoMensaje = k.add([k.text("", { size: 14 }), k.pos(240, 304), k.anchor("center"), k.color(255, 150, 150), k.timer(), k.z(50)]);

  // --- SELECTOR DE DIFICULTAD (tocar, o flechas ← →) ---
  // Mientras más difícil, más rápido va todo y más monedas te da.
  const colorPildora = k.rgb(26, 38, 66);
  const pildoras = DIFICULTADES.map((dif, i) => {
    const color = k.rgb(...dif.color);
    const pildora = k.add([
      k.rect(112, 20, { radius: 10 }),
      k.pos(240 + (i - 1) * 118, 58),
      k.anchor("center"),
      k.color(colorPildora),
      k.outline(2, color),
      k.area(),
      k.scale(1),
      k.timer(),
    ]);
    pildora.texto = pildora.add([k.text(dif.nombre + "  x" + dif.monedas, { size: 12 }), k.anchor("center"), k.color(color)]);
    pildora.onClick(() => {
      sonarClick();
      apachurrar(pildora, 0.9);
      elegirDificultad(i);
    });
    return { pildora, dif, color };
  });
  function pintarDificultad() {
    for (const { pildora, dif, color } of pildoras) {
      const elegida = dif.id === dificultadActual().id;
      pildora.color = elegida ? color : colorPildora;
      pildora.texto.color = elegida ? k.rgb(24, 20, 30) : color;
    }
  }
  let avisoDificultad = 0; // para que el aviso viejo no borre uno nuevo
  function elegirDificultad(i) {
    datosJuego.dificultad = DIFICULTADES[i].id;
    guardarPartida();
    pintarDificultad();
    const este = ++avisoDificultad;
    textoMensaje.text = DIFICULTADES[i].descripcion;
    textoMensaje.color = k.rgb(...DIFICULTADES[i].color);
    textoMensaje.wait(2.5, () => { if (este === avisoDificultad) textoMensaje.text = ""; });
  }
  pintarDificultad();
  const indiceDificultad = () => DIFICULTADES.indexOf(dificultadActual());
  k.onKeyPress("left", () => elegirDificultad(Math.max(0, indiceDificultad() - 1)));
  k.onKeyPress("right", () => elegirDificultad(Math.min(DIFICULTADES.length - 1, indiceDificultad() + 1)));

  function elegir(minijuego) {
    // Jugar da hambre: si tiene mucha hambre, primero que coma
    if (datosJuego.alimentado < COMIDA_PARA_JUGAR) {
      const este = ++avisoDificultad;
      textoMensaje.text = "Tu ajolote tiene hambre. ¡Primero dale de comer!";
      textoMensaje.color = k.rgb(255, 150, 150);
      textoMensaje.wait(2.5, () => { if (este === avisoDificultad) textoMensaje.text = ""; });
      return;
    }
    irA(minijuego.escena);
  }

  const colorTarjeta = k.rgb(26, 38, 66);
  const colorTarjetaEncima = k.rgb(38, 56, 94);
  // Si hay más de 3 minijuegos, las tarjetas se hacen más angostas para que quepan
  // en los 480 de ancho (y con 5 o más, todavía más angostas y sin descripción).
  const TARJETAS_ANGOSTAS = MINIJUEGOS.length > 3;
  const SEPARACION = TARJETAS_ANGOSTAS ? 5 : 9;
  const ANCHO_TARJETA = Math.min(146, Math.floor((464 - (MINIJUEGOS.length - 1) * SEPARACION) / MINIJUEGOS.length));
  const MUY_ANGOSTAS = ANCHO_TARJETA < 100;
  const MITAD_TARJETA = ANCHO_TARJETA / 2;
  const PASO_TARJETA = ANCHO_TARJETA + SEPARACION;
  const PRIMERA_X = 240 - ((MINIJUEGOS.length - 1) * PASO_TARJETA) / 2;
  const colorTextoOscuro = k.rgb(24, 20, 30);
  MINIJUEGOS.forEach((minijuego, i) => {
    const tarjeta = k.add([
      k.rect(ANCHO_TARJETA, 212, { radius: 12 }),
      k.pos(PRIMERA_X + i * PASO_TARJETA, 186),
      k.anchor("center"),
      k.color(colorTarjeta),
      k.outline(3, minijuego.color),
      k.area(),
      k.scale(0),
      k.timer(),
      // Cada tarjeta flota un poquito, cada una a su ritmo
      { update() { this.pos = k.vec2(this.pos.x, 186 + Math.sin(k.time() * 2 + i) * 3); } },
    ]);
    // Entran una tras otra con un rebote
    tarjeta.wait(0.1 + i * 0.12, () => {
      tarjeta.tween(0, 1, 0.4, (v) => { tarjeta.scale = k.vec2(v); }, k.easings.easeOutBack);
    });
    // Cabecera del color del minijuego, con su ícono flotando
    tarjeta.add([k.rect(ANCHO_TARJETA, 66, { radius: 12 }), k.pos(0, -73), k.anchor("center"), k.color(minijuego.color)]);
    tarjeta.add([k.rect(ANCHO_TARJETA, 12), k.pos(0, -46), k.anchor("center"), k.color(minijuego.color)]); // tapa las esquinas de abajo
    tarjeta.add([
      k.sprite(minijuego.icono), k.pos(0, -74), k.anchor("center"), k.scale(minijuego.escalaIcono || 4), k.rotate(0),
      { update() { this.pos = k.vec2(0, -74 + Math.sin(k.time() * 3 + i) * 3); this.angle = Math.sin(k.time() * 2 + i) * 8; } },
    ]);
    // Numerito (tecla) en una esquina
    tarjeta.add([k.circle(10), k.pos(-MITAD_TARJETA + 15, -90), k.anchor("center"), k.color(colorTextoOscuro), k.opacity(0.7)]);
    tarjeta.add([k.text(String(i + 1), { size: 13 }), k.pos(-MITAD_TARJETA + 15, -90), k.anchor("center")]);
    tarjeta.add([k.text(minijuego.nombre, { size: MUY_ANGOSTAS ? 12 : TARJETAS_ANGOSTAS ? 13 : 15, width: ANCHO_TARJETA - 10, align: "center" }), k.pos(0, MUY_ANGOSTAS ? -8 : -18), k.anchor("center")]);
    // En tarjetas muy angostas no cabe la descripción
    if (!MUY_ANGOSTAS) {
      tarjeta.add([k.text(minijuego.descripcion, { size: TARJETAS_ANGOSTAS ? 10 : 11, width: ANCHO_TARJETA - 16, align: "center" }), k.pos(0, 16), k.anchor("center"), k.color(185, 200, 225)]);
    }
    // Récord con trofeo
    tarjeta.add([k.sprite("trofeo"), k.pos(-MITAD_TARJETA + (MUY_ANGOSTAS ? 13 : 21), 50), k.anchor("center"), k.scale(MUY_ANGOSTAS ? 1.3 : 1.6)]);
    tarjeta.add([k.text(minijuego.record(), { size: MUY_ANGOSTAS ? 9 : TARJETAS_ANGOSTAS ? 10 : 11 }), k.pos(-MITAD_TARJETA + (MUY_ANGOSTAS ? 22 : 33), 50), k.anchor("left"), k.color(COLOR_DORADO)]);
    // Botoncito "Jugar"
    tarjeta.add([k.rect(Math.min(108, ANCHO_TARJETA - 14), 24, { radius: 12 }), k.pos(0, 82), k.anchor("center"), k.color(minijuego.color)]);
    tarjeta.add([k.text("Jugar (" + (i + 1) + ")", { size: MUY_ANGOSTAS ? 11 : 13 }), k.pos(0, 82), k.anchor("center"), k.color(colorTextoOscuro)]);
    tarjeta.onClick(() => {
      sonarClick();
      apachurrar(tarjeta, 0.92);
      elegir(minijuego);
    });
    tarjeta.onHover(() => { tarjeta.color = colorTarjetaEncima; });
    tarjeta.onHoverEnd(() => { tarjeta.color = colorTarjeta; });
    k.onKeyPress(String(i + 1), () => elegir(minijuego));
  });

  crearBoton("Volver (0)", 240, 336, 160, () => irA("acuario"));
  k.onKeyPress("0", () => irA("acuario"));
  k.onKeyPress("escape", () => irA("acuario"));
});

// ===== 8f. ESCENA DE LOGROS =====
escena("logros", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  const POR_PAGINA = 14; // 7 filas de 2
  const paginas = Math.ceil(LOGROS.length / POR_PAGINA);
  let pagina = 0;
  let objetos = [];
  const ganados = datosJuego.logros.length;
  k.add([k.text("LOGROS", { size: 26 }), k.pos(240, 20), k.anchor("center"), k.color(COLOR_DORADO)]);
  k.add([
    k.text(ganados + " de " + LOGROS.length + "   ·   Día " + diasVivo() + "   ·   Récord: " + datosJuego.recordDias + " días", { size: 13 }),
    k.pos(240, 44),
    k.anchor("center"),
  ]);

  // Tarjetas en 2 columnas. Los que no has ganado se ven grises.
  // Los SECRETOS no dicen qué son hasta que los ganas.
  function dibujarPagina() {
    for (const o of objetos) o.destroy();
    objetos = [];
    LOGROS.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).forEach((logro, numero) => {
      const ganado = datosJuego.logros.includes(logro.id);
      const oculto = logro.secreto && !ganado;
      const columna = numero % 2;
      const fila = Math.floor(numero / 2);
      const tarjeta = k.add([
        k.rect(226, 32, { radius: 6 }),
        k.pos(10 + columna * 234, 58 + fila * 36),
        k.color(ganado ? k.rgb(60, 45, 20) : k.rgb(40, 48, 66)),
        k.outline(2, ganado ? COLOR_DORADO : k.rgb(70, 80, 100)),
      ]);
      tarjeta.add([
        k.sprite("trofeo"), k.pos(16, 16), k.anchor("center"), k.scale(2),
        // color() multiplica el dibujo: gris oscuro = trofeo "apagado"
        k.color(ganado ? k.rgb(255, 255, 255) : k.rgb(70, 70, 80)),
      ]);
      tarjeta.add([k.text(oculto ? "???" : logro.nombre, { size: 12 }), k.pos(34, 3), k.color(ganado ? COLOR_DORADO : k.rgb(150, 160, 180))]);
      tarjeta.add([k.text(oculto ? "Logro secreto" : logro.descripcion, { size: 9 }), k.pos(34, 18), k.color(ganado ? COLOR_TEXTO : k.rgb(120, 130, 150))]);
      objetos.push(tarjeta);
    });
    if (paginas > 1) {
      objetos.push(k.add([k.text("Página " + (pagina + 1) + " de " + paginas + "   (← →)", { size: 11 }), k.pos(240, 314), k.anchor("center"), k.color(160, 180, 210)]));
    }
  }
  function cambiarPagina(cambio) {
    pagina = (pagina + cambio + paginas) % paginas;
    dibujarPagina();
  }
  dibujarPagina();
  if (paginas > 1) {
    crearBoton("<", 60, 340, 60, () => cambiarPagina(-1));
    crearBoton(">", 420, 340, 60, () => cambiarPagina(1));
    k.onKeyPress("left", () => cambiarPagina(-1));
    k.onKeyPress("right", () => cambiarPagina(1));
  }

  crearBoton("Volver (0)", 240, 340, 160, () => irA("acuario"));
  k.onKeyPress("0", () => irA("acuario"));
  k.onKeyPress("escape", () => irA("acuario"));
});

// ===== 8g. LIBRO DEL AJOLOTE: DATOS CURIOSOS Y LEYENDAS =====
// Cada página es una ficha. tipo: "dato" (es real) o "leyenda" (un mito o historia).
// "dibujo" es el sprite que sale en la hoja izquierda.
// 💡 Para agregar una página: agrega otra ficha a la lista.
const LIBRO = [
  { tipo: "dato", titulo: "¿Pez o anfibio?", dibujo: "ajolote-rosa-adulto",
    texto: "Aunque en inglés le dicen \"pez que camina\", el ajolote no es un pez: es un anfibio, pariente de las salamandras y las ranas." },
  { tipo: "dato", titulo: "Siempre joven", dibujo: "ajolote-rosa-larva",
    texto: "Es neoténico: se queda toda la vida con rasgos de larva, como sus branquias de plumero y la aleta de la espalda. Aun así crece y puede tener crías." },
  { tipo: "dato", titulo: "Su superpoder", dibujo: "corazon",
    texto: "Si pierde una pata, le vuelve a crecer completa: con huesos, músculos y nervios. También regenera la cola y partes del corazón, de la médula espinal y de los ojos." },
  { tipo: "dato", titulo: "Respira de tres formas", dibujo: "ajolote-salvaje-adulto",
    texto: "Respira con sus branquias, a través de la piel y con pulmones. Por eso a veces sube a la superficie a tomar una bocanada de aire." },
  { tipo: "dato", titulo: "Un solo hogar", dibujo: "trajinera",
    texto: "En libertad solo vive en los canales de Xochimilco, al sur de la Ciudad de México. Antes también vivía en el lago de Chalco, que se secó." },
  { tipo: "dato", titulo: "En peligro crítico", dibujo: "basura",
    texto: "Está en peligro crítico de extinción. Le hacen daño el agua sucia, la basura, la ciudad que crece y peces que no son de ahí, como la carpa y la tilapia, que se comen sus huevos y crías." },
  { tipo: "dato", titulo: "La carpa invasora", dibujo: "carpa",
    texto: "La carpa no es de Xochimilco: la trajeron de otros lugares. Se come los huevos y las crías del ajolote y revuelve el lodo, que ensucia el agua. Por eso hay que escapar de ella." },
  { tipo: "dato", titulo: "Agua fresquita", dibujo: "ajolote-dorado-adulto",
    texto: "Vive mejor en agua fresca, de 16 a 18 grados. Si el agua se calienta mucho se estresa y se puede enfermar. Por eso su pecera nunca va al sol." },
  { tipo: "dato", titulo: "Se traga la comida", dibujo: "lombriz",
    texto: "Sus dientes son tan pequeñitos que no sirven para masticar. Abre la boca de golpe, el agua entra como aspiradora y se traga la presa entera." },
  { tipo: "dato", titulo: "De muchos colores", dibujo: "ajolote-melanoide-adulto",
    texto: "Los salvajes son café verdoso con manchitas, para esconderse en el fondo. Los rosados, dorados y negros casi siempre nacen en criaderos." },
  { tipo: "dato", titulo: "Un genoma gigante", dibujo: "estrella",
    texto: "Su información genética es enorme: unas diez veces más grande que la de una persona. Los científicos la estudian para entender cómo se regenera." },
  { tipo: "dato", titulo: "En tu cartera", dibujo: "moneda",
    texto: "El billete de 50 pesos de México tiene un ajolote nadando entre las chinampas de Xochimilco." },
  { tipo: "dato", titulo: "Chinampas refugio", dibujo: "flores",
    texto: "En algunas chinampas limpian el agua de los canales con plantas que la filtran. Son refugios donde el ajolote puede vivir y tener crías a salvo." },
  { tipo: "dato", titulo: "¿Cuánto vive?", dibujo: "trofeo",
    texto: "En un acuario bien cuidado, con agua limpia y fría, un ajolote puede vivir de 10 a 15 años." },
  { tipo: "dato", titulo: "Su primo, el achoque", dibujo: "ajolote-salvaje-larva",
    texto: "En el lago de Pátzcuaro, Michoacán, vive un pariente del ajolote: el achoque. Unas monjas de ahí lo crían para que no desaparezca." },
  { tipo: "leyenda", titulo: "El nombre axólotl", dibujo: "ajolote-rosa-adulto",
    texto: "Viene del náhuatl. \"Atl\" es agua, y \"xólotl\" se traduce como perro, monstruo o el nombre del dios Xólotl. Por eso le dicen \"perro de agua\" o \"monstruo de agua\"." },
  { tipo: "leyenda", titulo: "Xólotl huye (1)", dibujo: "estrella",
    texto: "Un mito mexica cuenta que, para que el Sol se moviera por el cielo, los dioses tenían que sacrificarse. Pero Xólotl tenía miedo de morir... y huyó." },
  { tipo: "leyenda", titulo: "Xólotl huye (2)", dibujo: "ajolote-dorado-larva",
    texto: "Para esconderse se convirtió en una planta de maíz, luego en un maguey, y al final se lanzó al agua convertido en ajolote. Ahí, dice la historia, lo encontraron." },
  { tipo: "leyenda", titulo: "El dios del atardecer", dibujo: "ajolote-melanoide-larva",
    texto: "Xólotl era el dios del atardecer y gemelo de Quetzalcóatl. Acompañaba a las almas en su viaje al Mictlán, el mundo de los muertos, junto a un perro xoloitzcuintle." },
  { tipo: "leyenda", titulo: "En el mercado antiguo", dibujo: "cofre",
    texto: "Los mexicas pescaban ajolotes en los lagos y los vendían en los mercados de Tenochtitlan. Hoy está prohibido sacarlos de su hogar: hay que protegerlos." },
  { tipo: "leyenda", titulo: "Un símbolo de hoy", dibujo: "corona",
    texto: "El ajolote se volvió un símbolo de la Ciudad de México y de la lucha por cuidar sus aguas. Cuidar a tu ajolote es un pedacito de esa historia." },
];

escena("libro", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  let pagina = 0;
  let contenido = [];
  let volteando = false;

  // --- El libro abierto: tapa café y dos hojas color crema ---
  const colorTapa = k.rgb(110, 66, 40);
  const colorHoja = k.rgb(246, 236, 210);
  const colorHojaSombra = k.rgb(222, 208, 176);
  const colorTinta = k.rgb(70, 46, 26);
  const colorDato = k.rgb(60, 150, 140);
  const colorLeyenda = k.rgb(140, 90, 190);
  k.add([k.rect(452, 292, { radius: 12 }), k.pos(240, 168), k.anchor("center"), k.color(colorTapa), k.outline(3, k.rgb(70, 40, 22))]);
  k.add([k.rect(210, 274, { radius: 4 }), k.pos(133, 168), k.anchor("center"), k.color(colorHoja)]);
  k.add([k.rect(210, 274, { radius: 4 }), k.pos(347, 168), k.anchor("center"), k.color(colorHoja)]);
  k.add([k.rect(8, 274), k.pos(240, 168), k.anchor("center"), k.color(colorHojaSombra)]); // el lomo

  // --- Lo que va en las hojas (se vuelve a dibujar en cada página) ---
  function dibujarPagina() {
    for (const o of contenido) o.destroy();
    contenido = [];
    const entrada = LIBRO[pagina];
    const esDato = entrada.tipo === "dato";
    // Hoja izquierda: etiqueta e ilustración que flota
    const etiqueta = k.add([k.rect(120, 22, { radius: 11 }), k.pos(133, 56), k.anchor("center"), k.color(esDato ? colorDato : colorLeyenda)]);
    etiqueta.add([k.text(esDato ? "DATO CURIOSO" : "LEYENDA", { size: 11 }), k.anchor("center")]);
    contenido.push(etiqueta);
    const escala = entrada.dibujo.startsWith("ajolote") ? 5 : entrada.dibujo === "trajinera" ? 3.5 : 6;
    contenido.push(k.add([
      k.sprite(entrada.dibujo, entrada.dibujo.startsWith("ajolote") ? { anim: "nadar" } : {}),
      k.pos(133, 160), k.anchor("center"), k.scale(escala),
      { update() { this.pos = k.vec2(133, 160 + Math.sin(k.time() * 2) * 5); } },
    ]));
    contenido.push(k.add([k.text("Pág. " + (pagina + 1) + " de " + LIBRO.length, { size: 10 }), k.pos(133, 290), k.anchor("center"), k.color(colorTinta)]));
    // Hoja derecha: título y texto
    contenido.push(k.add([k.text(entrada.titulo, { size: 15, width: 186, align: "center" }), k.pos(347, 56), k.anchor("center"), k.color(colorTinta)]));
    contenido.push(k.add([k.rect(150, 2), k.pos(347, 76), k.anchor("center"), k.color(colorHojaSombra)]));
    contenido.push(k.add([k.text(entrada.texto, { size: 11, width: 186, align: "left", lineSpacing: 3 }), k.pos(254, 88), k.anchor("topleft"), k.color(colorTinta)]));
    // Esta página ya la leíste
    if (!datosJuego.paginasLeidas.includes(pagina)) {
      datosJuego.paginasLeidas.push(pagina);
      guardarPartida();
      revisarLogros();
    }
  }

  // --- Pasar la hoja: una hoja crema gira sobre el lomo ---
  function pasarHoja(cambio) {
    if (volteando) return;
    volteando = true;
    sonarClick();
    const hoja = k.add([k.rect(210, 274, { radius: 4 }), k.pos(240, 168), k.anchor(cambio > 0 ? "left" : "right"), k.color(colorHoja), k.scale(1, 1), k.z(50), k.timer()]);
    hoja.tween(1, -1, 0.4, (v) => {
      hoja.scale = k.vec2(v, 1);
      hoja.color = colorHoja.lerp(colorHojaSombra, 1 - Math.abs(v)); // se oscurece al estar de canto
    }, k.easings.easeInOutQuad).onEnd(() => {
      hoja.destroy();
      volteando = false;
    });
    hoja.wait(0.2, () => {
      pagina = (pagina + cambio + LIBRO.length) % LIBRO.length;
      dibujarPagina();
    });
  }
  dibujarPagina();

  crearBoton("< Anterior", 92, 338, 130, () => pasarHoja(-1));
  crearBoton("Volver (0)", 240, 338, 120, () => irA("acuario"));
  crearBoton("Siguiente >", 388, 338, 130, () => pasarHoja(1));
  k.onKeyPress("left", () => pasarHoja(-1));
  k.onKeyPress("right", () => pasarHoja(1));
  k.onKeyPress("0", () => irA("acuario"));
  k.onKeyPress("escape", () => irA("acuario"));
});

// ===== 8h. CÓMO JUGAR (instrucciones) =====
// Sale sola la primera vez. Después se abre con el botón "?" de la pecera (o la tecla 7).
// "dibujo" es lo que se ve a la izquierda: un sprite, o "barras" (las 4 barras).
const PAGINAS_AYUDA = [
  { titulo: "¡Bienvenido!", dibujo: "ajolote",
    texto: () => nombreAjolote() + " es un ajolote, un anfibio que en la naturaleza solo vive en los canales de Xochimilco, en México.\n\n" +
      "Tú lo cuidas: dale de comer, mantén limpia su agua y juega con él.\n\n" +
      "El tiempo pasa de verdad, aunque cierres el juego. ¡Visítalo seguido!" },
  { titulo: "Lo que necesita", dibujo: "barras",
    texto: () => "Arriba ves 4 barras:\n\n" +
      "Comida: toca Comer (1). No le des si está lleno.\n" +
      "Agua: toca las manchas para limpiarlas.\n" +
      "Ánimo: toca Saludar (2) o tócalo a él.\n" +
      "Salud: sube sola si lo cuidas bien. Si llega a 0, se despide.\n\n" +
      "La burbujita sobre su cabeza te dice qué le falta." },
  { titulo: "Monedas", dibujo: "moneda",
    texto: () => "Cada 15 minutos cae una moneda en la pecera: tócala para guardarla.\n\n" +
      "Si lo saludas 3 veces, la siguiente llega en solo 5 minutos.\n\n" +
      "También ganas monedas en los minijuegos, con los logros, las misiones y las plantas de monedas." },
  { titulo: "La tienda (3)", dibujo: "fiesta",
    texto: () => "Compra sombreros, decoraciones, colores de arena y de agua, y plantas que dan monedas (mientras más rango, más dan).\n\n" +
      "En la pestaña Ajolotes puedes ADOPTAR compañeros: hasta 4 ajolotes en tu pecera.\n\n" +
      "Ojo: con más ajolotes la comida se acaba un poco más rápido." },
  { titulo: "Minijuegos (4)", dibujo: "estrella",
    texto: () => "Hay 5 minijuegos. Jugar lo pone contento y te da monedas, pero le da hambre: necesita algo de comida para poder jugar.\n\n" +
      "Arriba del menú eliges la dificultad (o con ← →): Fácil x1, Normal x1.5 o Difícil x2. ¡Más difícil, más monedas!\n\n" +
      "En Eliminar basura y Escapa de las carpas cada nivel es más difícil. ¿Llegarás al último?" },
  { titulo: "Tu objetivo", dibujo: "trofeo",
    texto: () => "Crea un SANTUARIO: que 4 ajolotes adultos vivan felices en tu pecera.\n\n" +
      "Para llegar hay 7 misiones, una tras otra, y cada una da monedas. La de ahora sale en la pecera: tócala (o tecla 8) para verlas todas.\n\n" +
      "Crecen con la pecera bien cuidada: a joven en 1 día y a adulto en 3." },
  { titulo: "Más cosas", dibujo: "libro",
    texto: () => "Trofeo (5): tus logros.\n" +
      "Libro (6): datos y leyendas del ajolote.\n" +
      "? (7): esta ayuda.\n" +
      "Misión (8): tu objetivo.\n\n" +
      "La pecera sigue la hora real: de noche se oscurece y los ajolotes nadan más.\n\n" +
      "Y hay secretos escondidos... ¿los encontrarás?" },
];

escena("ayuda", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  datosJuego.vioInstrucciones = true;
  guardarPartida();
  let pagina = 0;
  let contenido = [];

  k.add([k.text("CÓMO JUGAR", { size: 24 }), k.pos(240, 20), k.anchor("center"), k.color(COLOR_DORADO)]);
  k.add([k.rect(452, 266, { radius: 14 }), k.pos(240, 176), k.anchor("center"), k.color(34, 52, 84), k.outline(3, k.rgb(120, 160, 210))]);
  // Ventanita redonda para el dibujo (como una pecera chiquita)
  k.add([k.circle(66), k.pos(120, 160), k.anchor("center"), k.color(38, 108, 165), k.outline(3, k.rgb(190, 230, 255))]);

  // Las 4 barras de ejemplo (para la página "Lo que necesita")
  const BARRAS_EJEMPLO = [
    { nombre: "Comida", color: k.rgb(255, 170, 60), valor: 0.8 },
    { nombre: "Agua", color: k.rgb(90, 190, 255), valor: 0.6 },
    { nombre: "Ánimo", color: k.rgb(255, 120, 180), valor: 0.9 },
    { nombre: "Salud", color: k.rgb(110, 220, 120), valor: 1 },
  ];
  function crearBarrasEjemplo() {
    const pos = k.vec2(0, 0);
    const fondo = k.rgb(50, 50, 70);
    return k.add([
      k.pos(0, 0),
      {
        draw() {
          BARRAS_EJEMPLO.forEach((barra, i) => {
            const y = 112 + i * 26;
            pos.x = 78;
            pos.y = y;
            textoRapido("ayuda-barra-" + i, { text: barra.nombre, pos, size: 11, color: COLOR_TEXTO });
            pos.y = y + 13;
            k.drawRect({ pos, width: 84, height: 7, color: fondo, radius: 3 });
            const lleno = barra.valor * (0.85 + 0.15 * Math.sin(k.time() * 2 + i));
            k.drawRect({ pos, width: 84 * lleno, height: 7, color: barra.color, radius: 3 });
          });
        },
      },
    ]);
  }

  function dibujarPagina() {
    for (const o of contenido) o.destroy();
    contenido = [];
    const entrada = PAGINAS_AYUDA[pagina];
    if (entrada.dibujo === "barras") {
      contenido.push(crearBarrasEjemplo());
    } else {
      const esAjolote = entrada.dibujo === "ajolote";
      contenido.push(k.add([
        esAjolote ? k.sprite(spriteAjolote(), { anim: "nadar" }) : k.sprite(entrada.dibujo),
        k.pos(120, 160), k.anchor("center"), k.scale(esAjolote ? ETAPAS[etapaActual()].escala * 1.6 : 6),
        { update() { this.pos = k.vec2(120, 160 + Math.sin(k.time() * 2) * 5); } },
      ]));
    }
    // Puntitos: en qué página vas
    PAGINAS_AYUDA.forEach((_, i) => {
      contenido.push(k.add([
        k.circle(i === pagina ? 5 : 3.5), k.pos(120 - (PAGINAS_AYUDA.length - 1) * 7 + i * 14, 254), k.anchor("center"),
        k.color(i === pagina ? COLOR_DORADO : k.rgb(110, 130, 160)),
      ]));
    });
    contenido.push(k.add([k.text("Página " + (pagina + 1) + " de " + PAGINAS_AYUDA.length, { size: 10 }), k.pos(120, 276), k.anchor("center"), k.color(160, 180, 210)]));
    // Título y texto a la derecha
    contenido.push(k.add([k.text(entrada.titulo, { size: 18 }), k.pos(222, 58), k.anchor("left"), k.color(COLOR_DORADO)]));
    contenido.push(k.add([k.text(entrada.texto(), { size: 11, width: 240, lineSpacing: 3 }), k.pos(222, 76), k.anchor("topleft")]));
    // En la última página, "Siguiente" se vuelve "¡A jugar!"
    textoSiguiente.text = pagina === PAGINAS_AYUDA.length - 1 ? "¡A jugar!" : "Siguiente >";
  }

  function cambiarPagina(cambio) {
    if (pagina + cambio >= PAGINAS_AYUDA.length) {
      irA("acuario");
      return;
    }
    pagina = Math.max(0, pagina + cambio);
    dibujarPagina();
  }

  crearBoton("< Anterior", 92, 338, 130, () => cambiarPagina(-1));
  crearBoton("Cerrar (0)", 240, 338, 120, () => irA("acuario"));
  const botonSiguiente = crearBoton("Siguiente >", 388, 338, 130, () => cambiarPagina(1));
  const textoSiguiente = botonSiguiente.children[0];
  dibujarPagina();
  k.onKeyPress("left", () => { sonarClick(); cambiarPagina(-1); });
  k.onKeyPress("right", () => { sonarClick(); cambiarPagina(1); });
  k.onKeyPress("0", () => irA("acuario"));
  k.onKeyPress("escape", () => irA("acuario"));
});

// ===== 8i. TU OBJETIVO (lista de misiones) =====
escena("objetivo", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  const completo = datosJuego.santuarioCompleto;
  k.add([k.text("TU OBJETIVO: UN SANTUARIO", { size: 22 }), k.pos(240, 18), k.anchor("center"), k.color(COLOR_DORADO)]);
  k.add([
    k.text(completo ? "¡Lo lograste! 4 ajolotes adultos y felices." : "Que 4 ajolotes adultos vivan felices en tu pecera", { size: 12 }),
    k.pos(240, 40), k.anchor("center"), k.color(completo ? COLOR_DORADO : k.rgb(190, 205, 225)),
  ]);

  const colorHecha = k.rgb(40, 96, 66);
  const colorAhora = k.rgb(50, 66, 100);
  const colorFalta = k.rgb(30, 40, 58);
  MISIONES.forEach((mision, i) => {
    const hecha = i < datosJuego.misionActual;
    const ahora = i === datosJuego.misionActual;
    const fila = k.add([
      k.rect(452, 33, { radius: 8 }),
      k.pos(240, 72 + i * 37),
      k.anchor("center"),
      k.color(hecha ? colorHecha : ahora ? colorAhora : colorFalta),
      k.outline(ahora ? 3 : 1, ahora ? COLOR_DORADO : k.rgb(70, 90, 120)),
      k.scale(0),
      k.timer(),
    ]);
    fila.wait(i * 0.05, () => {
      fila.tween(0, 1, 0.25, (v) => { fila.scale = k.vec2(v); }, k.easings.easeOutBack);
    });
    // Número (o estrella si ya la hiciste)
    if (hecha) fila.add([k.sprite("estrella"), k.pos(-206, 0), k.anchor("center"), k.scale(2)]);
    else fila.add([k.text(String(i + 1), { size: 16 }), k.pos(-206, 0), k.anchor("center"), k.color(ahora ? COLOR_DORADO : k.rgb(110, 130, 160))]);
    const claro = hecha || ahora;
    fila.add([k.text(mision.nombre + ": " + mision.descripcion, { size: 12 }), k.pos(-188, -7), k.anchor("left"), k.color(claro ? COLOR_TEXTO : k.rgb(140, 155, 180))]);
    const detalle = hecha ? "¡Cumplida!" : (mision.progreso ? "Llevas: " + mision.progreso() + " · " : "") + mision.pista;
    fila.add([k.text(detalle, { size: 10 }), k.pos(-188, 8), k.anchor("left"), k.color(hecha ? k.rgb(150, 240, 170) : k.rgb(160, 180, 210))]);
    // Premio
    fila.add([k.sprite("moneda"), k.pos(176, 0), k.anchor("center"), k.scale(1.6)]);
    fila.add([k.text("+" + mision.premio, { size: 12 }), k.pos(188, 0), k.anchor("left"), k.color(COLOR_DORADO)]);
  });

  crearBoton("Volver (0)", 240, 340, 160, () => irA("acuario"));
  k.onKeyPress("0", () => irA("acuario"));
  k.onKeyPress("escape", () => irA("acuario"));
});

// ===== 9. ESCENA DE LA TIENDA =====
// irA("tienda", { pestana: "ajolotes" }) abre directo esa pestaña
escena("tienda", (opciones = {}) => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  // Pestañas de la tienda. "pecera" junta la arena y el agua.
  const PESTANAS = [
    { id: "sombrero", nombre: "Sombreros" },
    { id: "decoracion", nombre: "Decoración" },
    { id: "pecera", nombre: "Pecera" },
    { id: "plantas", nombre: "Plantas" },
    { id: "ajolotes", nombre: "Ajolotes" },
  ];
  const POR_PAGINA = 6;
  let pestana = Math.max(0, PESTANAS.findIndex((p) => p.id === opciones.pestana));
  let pagina = 0;
  let objetosPagina = []; // lo que se borra al cambiar de pestaña o página

  const colorTarjeta = k.rgb(40, 60, 90);
  const colorPuesto = k.rgb(50, 110, 70);
  const colorPestana = k.rgb(30, 44, 70);

  k.add([k.text("TIENDA", { size: 28 }), k.pos(240, 20), k.anchor("center"), k.color(COLOR_DORADO)]);
  k.add([k.sprite("moneda"), k.pos(200, 46), k.anchor("center"), k.scale(2)]);
  const textoMonedas = k.add([k.text("", { size: 16 }), k.pos(214, 46), k.anchor("left")]);
  const textoMensaje = k.add([k.text("", { size: 13 }), k.pos(240, 318), k.anchor("center"), k.timer(), k.z(50)]);
  function mostrarMensaje(texto) {
    textoMensaje.text = texto;
    textoMensaje.wait(2.2, () => { textoMensaje.text = ""; });
  }

  // --- Botones de las pestañas ---
  const botonesPestana = PESTANAS.map((p, i) => {
    const boton = k.add([
      k.rect(88, 24, { radius: 8 }), k.pos(240 + (i - 2) * 92, 74), k.anchor("center"),
      k.color(colorPestana), k.outline(2, COLOR_DORADO), k.area(), k.scale(1), k.timer(),
    ]);
    boton.texto = boton.add([k.text(p.nombre, { size: 12 }), k.anchor("center")]);
    boton.onClick(() => {
      sonarClick();
      apachurrar(boton, 0.9);
      cambiarPestana(i);
    });
    return boton;
  });

  // ¿Qué artículos van en la pestaña actual? (los secretos solo si ya los ganaste)
  function articulosDePestana() {
    const tipo = PESTANAS[pestana].id;
    return ARTICULOS.filter((a) => {
      const esDeAqui = tipo === "pecera" ? (a.tipo === "arena" || a.tipo === "agua") : a.tipo === tipo;
      // Los secretos aparecen cuando ya los ganaste (al ganarlos quedan en "comprados")
      return esDeAqui && (!a.secreto || datosJuego.comprados.includes(a.id));
    });
  }

  function estaPuesto(articulo) {
    if (articulo.tipo === "sombrero") return datosJuego.sombreroPuesto === articulo.id;
    if (articulo.tipo === "decoracion") return datosJuego.decoracionesPuestas.includes(articulo.id);
    if (articulo.tipo === "arena") return datosJuego.arenaPuesta === articulo.id;
    return datosJuego.aguaPuesta === articulo.id;
  }

  function textoEstado(articulo) {
    if (!loTienes(articulo)) return articulo.precio + " monedas";
    if (estaPuesto(articulo)) return articulo.tipo === "arena" || articulo.tipo === "agua" ? "Puesto" : "Quitar";
    return "Poner";
  }

  // Al tocar un artículo: comprarlo (si no lo tienes) y ponerlo o quitarlo
  function usarArticulo(articulo) {
    if (!loTienes(articulo)) {
      if (datosJuego.monedas < articulo.precio) {
        mostrarMensaje("Te faltan monedas. ¡Cuida y saluda a tu ajolote!");
        return;
      }
      datosJuego.monedas -= articulo.precio;
      datosJuego.comprados.push(articulo.id);
      mostrarMensaje("¡Compraste: " + articulo.nombre + "!");
    }
    if (articulo.tipo === "sombrero") {
      // Solo un sombrero a la vez
      datosJuego.sombreroPuesto = datosJuego.sombreroPuesto === articulo.id ? null : articulo.id;
    } else if (articulo.tipo === "decoracion") {
      const lista = datosJuego.decoracionesPuestas;
      const lugar = lista.indexOf(articulo.id);
      if (lugar >= 0) lista.splice(lugar, 1); // ya estaba: lo quitamos
      else lista.push(articulo.id);           // no estaba: lo ponemos
    } else if (articulo.tipo === "arena") {
      datosJuego.arenaPuesta = articulo.id;
    } else {
      datosJuego.aguaPuesta = articulo.id;
    }
    revisarLogros();
    guardarPartida(); // las compras se guardan al instante
    dibujarPagina();
  }

  // --- Plantas de monedas: plantarlas o mejorarlas ---
  function mejorarPlanta(planta) {
    const mia = datosJuego.plantas[planta.id];
    const siguiente = mia ? mia.nivel + 1 : 1;
    if (siguiente > NIVEL_MAXIMO_PLANTA) {
      mostrarMensaje(planta.nombre + " ya está al nivel máximo.");
      return;
    }
    const precio = planta.niveles[siguiente - 1].precio;
    if (datosJuego.monedas < precio) {
      mostrarMensaje("Te faltan monedas: cuesta " + precio + ".");
      return;
    }
    datosJuego.monedas -= precio;
    if (mia) mia.nivel = siguiente;
    else datosJuego.plantas[planta.id] = { nivel: 1, monedas: 0, segundos: 0 };
    mostrarMensaje(siguiente === 1 ? "¡Plantaste " + planta.nombre + "! " + planta.dato : planta.nombre + " subió a nivel " + siguiente + "!");
    lanzarConfeti();
    revisarLogros();
    guardarPartida();
    dibujarPagina();
  }

  // Pestaña "Plantas": 4 tarjetas, una por planta (de la más común a la legendaria)
  function dibujarPlantas() {
    PLANTAS.forEach((planta, i) => {
      const mia = datosJuego.plantas[planta.id];
      const nivel = mia ? mia.nivel : 0;
      const colorRango = k.rgb(...RANGOS[planta.rango].color);
      const tarjeta = k.add([
        k.rect(222, 100, { radius: 10 }),
        k.pos(124 + (i % 2) * 232, 142 + Math.floor(i / 2) * 106),
        k.anchor("center"),
        k.color(mia ? colorPuesto : colorTarjeta),
        k.outline(3, colorRango),
        k.area(),
        k.scale(0),
        k.timer(),
      ]);
      tarjeta.wait(i * 0.05, () => {
        tarjeta.tween(0, 1, 0.25, (v) => { tarjeta.scale = k.vec2(v); }, k.easings.easeOutBack);
      });
      // La planta dibujada (así ves cómo se verá en tu pecera)
      tarjeta.add([
        k.pos(-76, 42),
        { draw() { dibujarPlanta(planta.id, planta.id === "musgo" || planta.id === "anubias" ? 0.85 : 0.7, k.time()); } },
      ]);
      tarjeta.add([k.text(String(i + 1), { size: 10 }), k.pos(-102, -40), k.anchor("center"), k.color(130, 160, 200)]);
      tarjeta.add([k.text(planta.nombre, { size: 12 }), k.pos(-36, -36), k.anchor("left")]);
      // Etiqueta del rango
      const etiqueta = tarjeta.add([k.rect(70, 14, { radius: 7 }), k.pos(-36, -18), k.anchor("left"), k.color(colorRango)]);
      etiqueta.add([k.text(RANGOS[planta.rango].nombre, { size: 9 }), k.pos(35, 0), k.anchor("center"), k.color(COLOR_TEXTO_OSCURO)]);
      tarjeta.add([k.text(nivel ? "Nivel " + nivel + "/" + NIVEL_MAXIMO_PLANTA : "No plantada", { size: 9 }), k.pos(40, -18), k.anchor("left"), k.color(160, 180, 210)]);
      // Cuánto da (al nivel que tiene, o al 1 si todavía no la tienes)
      const datosNivel = planta.niveles[Math.max(1, nivel) - 1];
      tarjeta.add([k.text("Da " + planta.monedasPorCosecha + " cada " + datosNivel.minutos + " min\n(guarda hasta " + datosNivel.maximo + ")", { size: 10, lineSpacing: 2 }), k.pos(-36, 2), k.anchor("left")]);
      // Precio para plantarla o mejorarla
      const textoPrecio = nivel >= NIVEL_MAXIMO_PLANTA ? "¡Nivel máximo!"
        : (nivel === 0 ? "Plantar: " : "Mejorar: ") + planta.niveles[nivel].precio;
      tarjeta.add([k.text(textoPrecio, { size: 11 }), k.pos(-36, 34), k.anchor("left"), k.color(COLOR_DORADO)]);
      tarjeta.onClick(() => {
        sonarClick();
        apachurrar(tarjeta, 0.9);
        mejorarPlanta(planta);
      });
      objetosPagina.push(tarjeta);
    });
    objetosPagina.push(k.add([k.text("Más rango = más monedas en cada cosecha. Se cosechan en la pecera.", { size: 10 }), k.pos(240, 309), k.anchor("center"), k.color(160, 180, 210)]));
  }

  // --- Dibuja la pestaña/página actual ---
  function dibujarPagina() {
    for (const objeto of objetosPagina) objeto.destroy();
    objetosPagina = [];
    textoMonedas.text = String(datosJuego.monedas);
    botonesPestana.forEach((boton, i) => {
      const activa = i === pestana;
      boton.color = activa ? COLOR_DORADO : colorPestana;
      boton.texto.color = activa ? COLOR_TEXTO_OSCURO : COLOR_TEXTO;
    });

    // Pestaña de plantas: 4 tarjetas
    if (PESTANAS[pestana].id === "plantas") {
      dibujarPlantas();
      return;
    }

    // Pestaña de ajolotes: tu ajolote, sus compañeros y lugares para adoptar
    if (PESTANAS[pestana].id === "ajolotes") {
      dibujarAjolotes();
      return;
    }

    // Las demás pestañas: cuadrícula de 3 x 2 con páginas
    const lista = articulosDePestana();
    const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    pagina = Math.min(pagina, paginas - 1);
    const enEstaPagina = lista.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA);
    enEstaPagina.forEach((articulo, numero) => {
      const columna = numero % 3;
      const fila = Math.floor(numero / 3);
      const puesto = loTienes(articulo) && estaPuesto(articulo);
      const tarjeta = k.add([
        k.rect(132, 96, { radius: 10 }),
        k.pos(95 + columna * 145, 142 + fila * 104),
        k.anchor("center"),
        k.color(puesto ? colorPuesto : colorTarjeta),
        k.outline(3, articulo.secreto ? COLOR_DORADO : k.rgb(120, 160, 210)),
        k.area(),
        k.scale(0),
        k.timer(),
      ]);
      // Aparecen con un rebote, una tras otra
      tarjeta.wait(numero * 0.04, () => {
        tarjeta.tween(0, 1, 0.25, (v) => { tarjeta.scale = k.vec2(v); }, k.easings.easeOutBack);
      });
      // Dibujo: sprite para sombreros y decoraciones; muestra de color para arena y agua
      if (articulo.tipo === "arena") {
        const c = ARENAS[articulo.id];
        tarjeta.add([k.rect(64, 26, { radius: 4 }), k.pos(0, -16), k.anchor("center"), k.color(...c.arena)]);
        for (let i = 0; i < 6; i++) {
          tarjeta.add([k.rect(4, 4), k.pos(-24 + i * 9, -20 + (i % 3) * 5), k.color(...(i % 2 ? c.oscura : c.clara))]);
        }
      } else if (articulo.tipo === "agua") {
        const c = AGUAS[articulo.id];
        tarjeta.add([k.rect(64, 13, { radius: 4 }), k.pos(0, -22), k.anchor("center"), k.color(...c.arriba)]);
        tarjeta.add([k.rect(64, 13, { radius: 4 }), k.pos(0, -10), k.anchor("center"), k.color(...c.abajo)]);
      } else {
        tarjeta.add([k.sprite(articulo.id), k.pos(0, -16), k.anchor("center"), k.scale(3)]);
      }
      tarjeta.add([k.text(articulo.nombre, { size: 12 }), k.pos(0, 16), k.anchor("center")]);
      tarjeta.add([k.text(textoEstado(articulo), { size: 12 }), k.pos(0, 33), k.anchor("center"), k.color(COLOR_DORADO)]);
      tarjeta.add([k.text(String(numero + 1), { size: 10 }), k.pos(-56, -38), k.anchor("center"), k.color(130, 160, 200)]);
      tarjeta.onClick(() => {
        sonarClick();
        apachurrar(tarjeta, 0.9);
        usarArticulo(articulo);
      });
      tarjeta.articulo = articulo;
      objetosPagina.push(tarjeta);
    });

    // Flechas y número de página (si hay más de una)
    if (paginas > 1) {
      const flecha = (texto, x, cambio) => {
        const boton = k.add([
          k.rect(22, 70, { radius: 8 }), k.pos(x, 194), k.anchor("center"), k.color(255, 200, 80),
          k.outline(2, k.rgb(120, 70, 20)), k.area(), k.scale(1), k.timer(),
        ]);
        boton.add([k.text(texto, { size: 16 }), k.anchor("center"), k.color(COLOR_TEXTO_OSCURO)]);
        boton.onClick(() => {
          sonarClick();
          apachurrar(boton, 0.85);
          cambiarPagina(cambio);
        });
        objetosPagina.push(boton);
      };
      flecha("<", 12, -1);
      flecha(">", 468, 1);
      objetosPagina.push(k.add([k.text("Página " + (pagina + 1) + " de " + paginas, { size: 11 }), k.pos(240, 301), k.anchor("center"), k.color(160, 180, 210)]));
    }
  }

  // --- Pestaña "Ajolotes": 4 lugares (el tuyo + 3 para adoptar) ---
  function dibujarAjolotes() {
    const todos = [
      { nombre: nombreAjolote(), color: datosJuego.color, etapa: etapaActual(), tuyo: true },
      ...datosJuego.companeros.map((c) => ({ nombre: c.nombre, color: c.color, etapa: etapaDe(c.segundosBuenCuidado) })),
    ];
    for (let lugar = 0; lugar < MAXIMO_COMPANEROS + 1; lugar++) {
      const columna = lugar % 2;
      const fila = Math.floor(lugar / 2);
      const ajolote = todos[lugar];
      const esAdoptar = !ajolote && lugar === todos.length; // el primer lugar libre
      const tarjeta = k.add([
        k.rect(210, 96, { radius: 10 }),
        k.pos(130 + columna * 220, 142 + fila * 104),
        k.anchor("center"),
        k.color(ajolote ? colorTarjeta : esAdoptar ? k.rgb(60, 80, 50) : k.rgb(30, 42, 62)),
        k.outline(3, esAdoptar ? COLOR_DORADO : k.rgb(120, 160, 210)),
        k.area(),
        k.scale(0),
        k.timer(),
      ]);
      tarjeta.wait(lugar * 0.05, () => {
        tarjeta.tween(0, 1, 0.25, (v) => { tarjeta.scale = k.vec2(v); }, k.easings.easeOutBack);
      });
      if (ajolote) {
        tarjeta.add([k.sprite(spriteAjolote(ajolote.color, ajolote.etapa), { anim: "nadar" }), k.pos(-58, 0), k.anchor("center"), k.scale(ETAPAS[ajolote.etapa].escala * 0.9)]);
        tarjeta.add([k.text(ajolote.nombre, { size: 14 }), k.pos(-12, -16), k.anchor("left"), k.color(COLOR_DORADO)]);
        tarjeta.add([k.text(ETAPAS[ajolote.etapa].nombre + (ajolote.tuyo ? " · el tuyo" : ""), { size: 11 }), k.pos(-12, 4), k.anchor("left")]);
        const color = COLORES_AJOLOTE.find((c) => c.id === ajolote.color);
        tarjeta.add([k.text(color ? color.nombre : "", { size: 10 }), k.pos(-12, 22), k.anchor("left"), k.color(160, 180, 210)]);
      } else if (esAdoptar) {
        const precio = PRECIOS_ADOPCION[datosJuego.companeros.length];
        tarjeta.add([k.text("+", { size: 34 }), k.pos(-66, 0), k.anchor("center"), k.color(COLOR_DORADO)]);
        tarjeta.add([k.text("Adoptar (1)", { size: 15 }), k.pos(-38, -14), k.anchor("left")]);
        tarjeta.add([k.sprite("moneda"), k.pos(-30, 12), k.anchor("center"), k.scale(1.6)]);
        tarjeta.add([k.text(precio + " monedas", { size: 12 }), k.pos(-20, 12), k.anchor("left"), k.color(COLOR_DORADO)]);
        tarjeta.onClick(() => {
          sonarClick();
          apachurrar(tarjeta, 0.9);
          adoptar();
        });
      } else {
        tarjeta.add([k.text("Lugar libre", { size: 12 }), k.anchor("center"), k.color(110, 130, 160)]);
      }
      objetosPagina.push(tarjeta);
    }
    const nota = todos.length >= MAXIMO_COMPANEROS + 1
      ? "¡Pecera llena! Máximo 4 ajolotes, para que naden a gusto."
      : "Máximo 4 ajolotes. Con más ajolotes, la comida dura menos.";
    objetosPagina.push(k.add([k.text(nota, { size: 11 }), k.pos(240, 301), k.anchor("center"), k.color(160, 180, 210)]));
  }

  function adoptar() {
    if (datosJuego.companeros.length >= MAXIMO_COMPANEROS) {
      mostrarMensaje("La pecera ya está llena (máximo 4).");
      return;
    }
    const precio = PRECIOS_ADOPCION[datosJuego.companeros.length];
    if (datosJuego.monedas < precio) {
      mostrarMensaje("Te faltan monedas: cuesta " + precio + ".");
      return;
    }
    irA("nuevoAjolote", { adoptar: true });
  }

  function cambiarPestana(i) {
    pestana = (i + PESTANAS.length) % PESTANAS.length;
    pagina = 0;
    dibujarPagina();
  }
  function cambiarPagina(cambio) {
    const paginas = Math.max(1, Math.ceil(articulosDePestana().length / POR_PAGINA));
    pagina = (pagina + cambio + paginas) % paginas;
    dibujarPagina();
  }
  dibujarPagina();

  // --- Teclado (para los botones físicos) ---
  // 1 a 6: artículo · ← →: página · ↑ ↓: pestaña · 0: volver
  for (let i = 1; i <= 6; i++) {
    k.onKeyPress(String(i), () => {
      if (PESTANAS[pestana].id === "plantas") {
        if (i <= PLANTAS.length) {
          sonarClick();
          mejorarPlanta(PLANTAS[i - 1]);
        }
        return;
      }
      if (PESTANAS[pestana].id === "ajolotes") {
        if (i === 1) adoptar();
        return;
      }
      const tarjeta = objetosPagina.find((o) => o.articulo && objetosPagina.filter((x) => x.articulo).indexOf(o) === i - 1);
      if (tarjeta) {
        sonarClick();
        usarArticulo(tarjeta.articulo);
      }
    });
  }
  k.onKeyPress("left", () => cambiarPagina(-1));
  k.onKeyPress("right", () => cambiarPagina(1));
  k.onKeyPress("up", () => cambiarPestana(pestana - 1));
  k.onKeyPress("down", () => cambiarPestana(pestana + 1));

  crearBoton("Volver (0)", 240, 342, 160, () => irA("acuario"));
  k.onKeyPress("0", () => irA("acuario"));
  k.onKeyPress("escape", () => irA("acuario"));
});

// ===== 10. ESCENA DE DESPEDIDA =====
escena("despedida", () => {
  centrarDiseno480(); // diseño de 480 de ancho, centrado
  detenerMusicaMinijuegos();
  k.add([k.sprite(spriteAjolote(), { anim: "triste" }), k.pos(240, 110), k.anchor("center"), k.scale(ETAPAS[etapaActual()].escala * 1.4)]);
  k.add([k.text(nombreAjolote() + " se enfermó...", { size: 26 }), k.pos(240, 190), k.anchor("center")]);
  k.add([
    k.text("En la vida real necesitan agua limpia y fría.", { size: 14, width: 440, align: "center" }),
    k.pos(240, 230),
    k.anchor("center"),
  ]);
  k.add([
    k.text("Vivió " + diasVivo() + (diasVivo() === 1 ? " día" : " días") + "   ·   Récord: " + datosJuego.recordDias, { size: 16 }),
    k.pos(240, 262),
    k.anchor("center"),
    k.color(COLOR_DORADO),
  ]);
  k.add([k.text("Toca o presiona ESPACIO para intentarlo de nuevo", { size: 16 }), k.pos(240, 300), k.anchor("center")]);

  function reiniciar() {
    reiniciarNecesidades();
    irA("inicio");
  }
  k.onKeyPress("space", reiniciar);
  k.onMousePress(reiniciar);
});

// ===== 11. ARRANCAR EL JUEGO =====
// k.go() nos lleva a una escena, como abrir la puerta de un cuarto.
// (Durante el juego usamos irA(), que además hace el fundido.)
k.go("inicio");

// ===== 12. AUDIO DE COMER (incrustado) =====
// Este es el archivo sonidos/comer.mp3 convertido a texto (base64).
// Va hasta el final porque es muy largo. Una "function" se puede usar
// aunque esté escrita más abajo (JavaScript la "sube" al inicio).
function sonidoComerDatos() {
  return "data:audio/mpeg;base64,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0InM//4lu21MQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7csS0g9HVHw4tGHiAAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
}

// ===== 13. AUDIO DEL CLICK (incrustado) =====
// sonidos/click.wav convertido a texto. Lo hicimos con código (sin licencias):
// un tono que baja rápido de 1500 Hz a 650 Hz, como una burbuja que revienta.
// Es .wav y no .mp3 porque el mp3 trae un pedacito de silencio al inicio,
// y un click tiene que sonar AL INSTANTE.
function sonidoClickDatos() {
  return "data:audio/wav;base64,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";
}
