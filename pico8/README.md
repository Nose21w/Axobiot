# Xolotl: la batalla final (PICO-8)

Combate contra un jefe final, al estilo de los RPG con esquiva de balas.
Xolotl, el dios ajolote del fuego, guarda el lago. Puedes vencerlo o perdonarlo.

## Cómo jugar

Abre `xolotl.p8` en PICO-8 (`load xolotl.p8` y luego `run`, o arrastra el archivo a la ventana).

| Tecla | Acción |
|---|---|
| **W A S D** o flechas | Mover el alma y el cursor |
| **W** (alma azul) | Saltar |
| **Z**, **J** o **Espacio** | Aceptar |
| **X** o **K** | Volver. Mantener durante un ataque para moverte lento |

WASD usa el teclado "devkit" de PICO-8 (`poke(0x5f2d,1)`), que necesita PICO-8 0.2.2 o más nuevo.

## El combate

- **Luchar**: detén la barra lo más cerca posible del centro.
- **Actuar**: revisar, hablar, cantar y acariciar. Calma a Xolotl para poder perdonarlo.
- **Objeto**: taco, tamal, elote y pan de muerto curan vida.
- **Piedad**: perdonar (cuando su nombre sale en amarillo) o huir.

A la mitad de su vida Xolotl entra en la fase 2: ataques más rápidos y otra música.
Con poca vida lanza su ataque final. Hay dos finales: el pacífico y el de fuego.

## Código

`src/xolotl.lua` es el código y `src/build.py` arma el cartucho con los sonidos y la música:

```bash
python3 src/build.py
```
