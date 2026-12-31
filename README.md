# Canasta en familia

Canasta online para jugar con la familia desde el móvil o el ordenador.
De 2 a 8 jugadores (hasta 4 parejas), con las reglas de casa:

- Una baraja (52 cartas + 2 comodines) por pareja; 13 cartas a cada uno.
- Pozo inicial: 6 cartas boca abajo y 1 boca arriba.
- Salida: 50 puntos (hasta 1500), 90 (desde 1500), 120 (desde 3000) y 15 si vais en negativo. La salida es de la pareja.
- El pozo siempre se coge con una pareja natural de la carta de arriba.
- Treses rojos boca arriba (100 puntos); el 3 negro bloquea el pozo.
- Se cierra con 1 canasta, dejando siempre la última carta en el pozo. Si al acabar una pareja no tiene canasta, todo le resta.
- Partida a 5000 puntos.

## Cómo se juega

1. Uno entra en la web, escribe su nombre y pulsa **Crear sala**.
2. Comparte el enlace (o el código de 4 letras) con la familia.
3. Cuando estén todos sentados, el creador pulsa **Empezar la partida**.

## En el ordenador

```
python servidor.py
```

y abre http://localhost:8000. No hace falta instalar nada (solo Python 3.10 o más nuevo).

Pruebas del motor del juego: `python test_canasta.py`

## En Render

Servicio web de Python:

- Build: `python -m py_compile servidor.py canasta.py`
- Start: `python -u servidor.py`
- Health check: `/api/info`

Las salas se guardan en memoria: si el servidor se reinicia o se duerme (plan gratis, tras 15 minutos sin nadie), las partidas en curso se pierden.
