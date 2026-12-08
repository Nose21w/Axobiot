# Axobiot

Tamagotchi de ajolote hecho con [KAPLAY](https://kaplayjs.com) v4000.

## Cómo jugar

Abre `index.html` en el navegador (o sírvelo con `npx serve .`).

## Sin internet (un solo archivo)

`Axobiot-sin-internet.html` trae TODO adentro: el motor KAPLAY, el juego, los sonidos y la música.
Descárgalo y ábrelo con doble click (o desde el administrador de archivos del celular):
funciona sin internet y sin ningún otro archivo. La partida se guarda en ese navegador.

Si cambias `main.js`, vuelve a crearlo con:

```
python3 crear-html-offline.py
```

## En el celular

El juego funciona con el dedo, se juega en horizontal y se puede instalar como app.

1. Súbelo a internet con **GitHub Pages**: en el repositorio ve a
   *Settings → Pages → Build and deployment*, elige *Deploy from a branch*,
   selecciona la rama y la carpeta `/ (root)` y guarda. En unos minutos te da un link.
2. Abre el link en el celular, o escanea el código QR de la carpeta `qr/`:
   - `qr/qr-axobiot.png`: solo el código.
   - `qr/cartel-axobiot.png`: cartel tamaño carta para imprimir, con instrucciones.

   El QR apunta a https://nose21w.github.io/Axobiot/ y solo funciona
   después de activar GitHub Pages.
3. Instálalo:
   - **Android (Chrome):** menú ⋮ → *Instalar app* o *Agregar a pantalla principal*.
   - **iPhone (Safari):** botón compartir → *Agregar a inicio*.

Una vez abierto, funciona sin internet. Si cambias el juego, sube el número de
`VERSION` en `sw.js` para que los celulares descarguen la versión nueva.

En Android se bloquea en horizontal; en iPhone (que no lo permite) sale un aviso
para girar el celular.

- **Tu ajolote**: al empezar le pones **nombre** y eliges su **color** (leucístico, salvaje, dorado o melanoide, como los ajolotes de verdad).
- **Crece**: nace como **larva**, a las 24 h bien cuidado pasa a **joven** y a los 3 días bien cuidado es **adulto**
  (bien cuidado = con comida, agua limpia y ánimo). En la esquina de la pecera dice cuánto le falta.
- **Toca el agua**: el ajolote nada hacia ahí.
- **Burbuja**: el ajolote te muestra lo que necesita (comida, limpieza o cariño).
- **1 / Comer**: suelta comida de ajolote: lombriz, gusano de sangre o artemia.
- **2 / Saludar** o click en el ajolote: se pone feliz.
- **Click en las manchas**: limpias el agua.
- **Monedas**: cae una cada 15 min (5 min si saludas 3 veces). Click para recogerla.
- **3 / Tienda**: pestañas de **Sombreros**, **Decoración**, **Pecera** (color de arena y de agua),
  **Plantas** y **Ajolotes**. Con teclas: 1–6 elige artículo, ← → cambia de página, ↑ ↓ cambia de pestaña.
- **Plantas de monedas**: 4 plantas de acuario de verdad, dibujadas para que se parezcan a las reales.
  Se compran en la tienda, se plantan en la pecera y dan monedas con el tiempo (aunque el juego esté
  cerrado). Tócalas para cosechar. Cada una tiene un **rango**: mientras más alto, más monedas da en
  cada cosecha. Y cada una se mejora hasta el **nivel 3** (crece, da más seguido y guarda más):

  | Planta | Rango | Monedas por cosecha | Nivel 1 → 3 |
  |---|---|---|---|
  | Musgo de Java | Común | 1 | cada 20 → 10 min |
  | Cola de zorro | Rara | 2 | cada 25 → 15 min |
  | Anubias | Épica | 3 | cada 30 → 20 min |
  | Espada amazónica | Legendaria | 5 | cada 40 → 25 min |

  Precios y números en `PLANTAS` dentro de `main.js`. Las partidas que tenían el árbol de monedas
  lo cambian por un Musgo de Java del nivel parecido.
- **Más ajolotes**: en la pestaña **Ajolotes** de la tienda adoptas compañeros (15, 25 y 35 monedas),
  cada uno con su nombre y color. **Máximo 4 ajolotes** en la pecera (`MAXIMO_COMPANEROS`), para que no
  se amontone. Nadan a distintas alturas, crecen con el buen cuidado y te saludan si los tocas.
  Con más ajolotes la comida se acaba un poco más rápido (+20 % por cada compañero).
- **7 / Cómo jugar** (botón **?** en la pecera): 7 páginas de instrucciones. Sale sola la primera vez.
- **8 / Objetivo** (la misión que sale en la pecera): la meta del juego es crear un **santuario**,
  con **4 ajolotes adultos** y felices. Se llega cumpliendo 7 misiones en orden (cada una da monedas):
  ponerle nombre, dejar la pecera sin manchas, terminar 3 minijuegos, plantar tu primera planta,
  adoptar otro ajolote, que el tuyo llegue a adulto y tener 4 adultos. Al final: fiesta, un
  **trofeo dorado** para la pecera y el logro "Santuario" (ver `MISIONES` en `main.js`).
- **5 / Trofeo** (esquina de la pecera): tus logros. Cada logro da 1 moneda.
- **6 / Libro** (junto al trofeo): libro del ajolote con 20 páginas de **datos curiosos** reales y
  **leyendas** (como la de Xólotl). Pasa las hojas con ← →. Leerlo completo da un logro.
- **Día N** (arriba a la derecha): cuántos días lleva vivo tu ajolote.
- **4 / Jugar**: abre el menú de **minijuegos** (elige con el dedo o con las teclas 1 a 5).
  Arriba del menú se elige la **dificultad** (tocando o con ← →): **Fácil** (todo más lento, monedas x1),
  **Normal** (monedas x1.5) o **Difícil** (todo más rápido, monedas x2). En Fácil el memorama te enseña
  las cartas al empezar. Ver `DIFICULTADES` en `main.js`.
  Todos dan monedas, suben el ánimo y dan hambre; si tiene mucha hambre, primero hay que alimentarlo.
  1. **Atrapa la comida**: muévete con ← →, las teclas 1/2 o tocando. Atrapa gusanos y esquiva la basura (10 bocados = 1 moneda).
  2. **Limpia el canal**: toca la basura (o su número del 1 al 9) antes de que se hunda. ¡No toques a los ajolotitos! (8 basuras = 1 moneda).
  3. **Memorama**: encuentra las 6 parejas tocando o con flechas + ESPACIO. Menos movimientos = más monedas (hasta 3).
  4. **Eliminar basura**: la basura cae al lago y la atrapas con una canasta (← →, A/D o tocando).
     20 niveles: cada uno cae más basura y más rápido. BOOST con ESPACIO desde el nivel 5 y dos
     canastas en el nivel 20. Pausa con P/ESC o el botón II. Si pierdes, la basura ensucia la pecera.
  5. **Escapa de las carpas**: una carpa (pez invasor que se come las crías del ajolote) te persigue
     por el canal. Sube y baja con ↑ ↓ (W/S, 1/2 o tocando) para esquivar la basura. Tienes 3 vidas:
     cada golpe te quita una y la carpa se acerca. Llega a la meta en metros para escapar.
     15 niveles: la basura flota desde el 4, BOOST con ESPACIO desde el 5, la carpa embiste
     (avisa con "!") desde el 8 y en el 15 te persiguen dos carpas. Pausa con P/ESC o el botón II.
     Cada nivel nuevo da monedas. Las reglas de cada nivel están en `configurarNivelCarpas()`.

  Todos tienen fondo submarino animado (lago, canal de Xochimilco con chinampa y trajinera,
  y agua profunda), cuenta regresiva "3, 2, 1, ¡Ya!", marcador con barra de tiempo que se
  pone roja al final, chapuzones al atrapar o sacar algo, y un premio con 1 a 3 estrellas
  (y confeti si haces récord).

## Secretos (¡no se lo digas a nadie!)

- **Mano de cartas**: toca 5 veces seguidas el contador de monedas en la pecera. Es un guiño a los
  juegos de cartas (como Balatro), con cartas, comodín y puntos nuestros. Sale una de **10 manos**
  al azar (las raras salen menos), con los 4 palos; las cartas que cuentan suman fichas y a veces
  sale un **comodín** que duplica el multiplicador. La primera vez de cada mano da monedas
  (colección de 10). Premios: **gorro de bufón** (la primera vez) y la decoración **Baraja**
  (con Póker o mejor).
- **Ajolote fantasma**: 1 en 100,000 veces al entrar a la pecera. Para probarlo, pon
  `PROBABILIDAD_FANTASMA = 1` en `main.js` y regrésalo a `1 / 100000` antes de entregar.
- Los dos dan **logros secretos** que se ven como "???" hasta que los encuentras.

## Resolución y rendimiento

- El alto del juego es siempre 360 y el **ancho se adapta a la forma de la pantalla**
  (de 4:3 a 16:9): **800 x 600** → 480 de ancho, **800 x 480** → 600 de ancho
  (llena toda la pantalla), 16:9 → 640 de ancho.
- La pecera se estira a lo ancho (plantas, decoraciones, barras y botones se reparten);
  las demás pantallas (tienda, menús, minijuegos) se quedan centradas con la cámara.
- Pantallas más angostas que 4:3 o más anchas que 16:9 llevan barras a los lados.
- En celulares con pantalla densa no se dibuja a 3x, sino a lo necesario para ~800 de ancho.
- Máximo 60 cuadros por segundo (en pantallas de 120/144 Hz no trabaja de más).
- **Modo ligero automático**: si el dispositivo va a menos de 40 FPS, el juego apaga los adornos
  (rayos de luz, partículas, ondas del agua). Se cambia en `MODO_LIGERO` en `main.js`
  (`"auto"`, `true` = siempre ligero, `false` = siempre completo).
- Los textos que cambian poco se preparan una sola vez (`textoRapido`), y la partida se guarda
  cada 5 segundos y al cerrar.
- Si el navegador no tiene WebGL, `index.html` muestra un aviso en vez de una pantalla en blanco.

## Animaciones y día/noche

- **El ajolote está vivo**: parpadea, suelta burbujitas por la boca y nada más rápido de noche.
- **La pecera está viva**: rayos de luz, plantas que se mecen, piedritas en la arena,
  partículas flotando y una superficie que ondula.
- **Día y noche con la hora real**: al atardecer el agua se pone naranja y de noche se oscurece,
  entra luz de luna y brilla el plancton. (Dato real: los ajolotes son más activos de noche.)
  Para probar, pon una hora en `HORA_DE_PRUEBA` en `main.js` (22 = noche, 18.5 = atardecer)
  y regrésalo a `null` antes de entregar.
- **Todo responde**: los botones y tarjetas se apachurran, las monedas giran, brillan, rebotan y
  vuelan al contador, las manchas se limpian en un estallido de burbujas, las barras se mueven
  suave y parpadean en rojo si están bajas, y las pantallas cambian con un fundido.

## Comer

Al comer suena un audio de 1.5 s y la comida se va achicando en
7 mordidas, al ritmo del sonido. Los tiempos de cada mordida están en
`MORDIDAS` en `main.js`: si cambias el audio, cámbialos también.

## Sonidos

Los audios van **dentro de `main.js`** (funciones `sonidoComerDatos()` y
`sonidoClickDatos()`, al final), así que basta copiar `main.js` para que suenen,
también en KAPLAYGROUND. Los originales están en `sonidos/`.
Si el navegador no puede leer un audio, el juego sigue funcionando sin él.

- `comer.mp3`: al comer (1.5 s, 7 mordidas).
- `click.wav`: "pop" de burbuja en botones y tarjetas. Lo generamos con código,
  así que no tiene licencia de nadie más.

- `tema-minijuegos.mp3`: música de los minijuegos. Empieza al entrar al menú de
  minijuegos, sigue en loop mientras juegas y se apaga al volver a la pecera.
  Le pusimos un crossfade de 1.5 s entre el final y el principio para que el loop no brinque.
  Pesa mucho para ir dentro de `main.js`, así que se busca en orden: `musica.js`
  (opcional, pegado aparte), el archivo `sonidos/tema-minijuegos.mp3` (celular) y,
  si no, se descarga directo de este repositorio de GitHub (así en **KAPLAYGROUND**
  basta con `main.js`, con internet). Sin ninguna, el juego funciona sin música.

Para agregar otro: pon su audio al final de `main.js` en una función como
`sonidoClickDatos()`, cárgalo con `cargarSonido("nombre", ...)` y tócalo con `sonar("nombre")`.

## El tiempo pasa aunque no juegues

Como un tamagotchi, el juego usa el reloj real del dispositivo y guarda la partida
(`localStorage`). Al volver a abrirlo, aplica todo el tiempo que estuvo cerrado:

- La comida se acaba en 6 h y el ánimo en 8 h.
- Aparece una mancha cada 45 min (máximo 7).
- Cae una moneda cada 15 min (máximo 5 sin recoger).
- Mal cuidado, pierde toda la salud en 12 h; bien cuidado, se cura en 4 h.

Para probar rápido, cambia `VELOCIDAD_DEL_TIEMPO` a `60` en `main.js`
(1 minuto real = 1 hora de juego). Antes de entregar, regrésalo a `1`.

El dispositivo necesita tener la hora correcta (con internet o con batería de reloj).
