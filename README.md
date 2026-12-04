# Tenerife

Web app del viaje del 6 al 10 de diciembre de 2026 para Dani y Víctor.

[Abre la web](https://vicalbahaca.github.io/Tenerife/tenerife.html)

## Uso

Abre `tenerife.html` o la URL publicada. Incluye itinerario, mapa por día, previsión meteorológica, reservas y gastos. Los gastos se guardan en el navegador de cada dispositivo y se pueden exportar e importar en JSON. No se sincronizan entre dispositivos.

## Servicios

OpenStreetMap y CARTO para el mapa, OSRM para rutas y Open-Meteo para el tiempo. Los servicios externos necesitan conexión. La ruta esquemática queda disponible si falla el servicio de mapas.

## Publicación

GitHub Pages se despliega desde `.github/workflows/pages.yml` al actualizar `main`. El workflow publica únicamente `index.html` y `tenerife.html`.

## Datos de la edición pública

Los PIN y localizadores se han sustituido por referencias a las confirmaciones privadas. Los enlaces a Gmail abren la bandeja del usuario. La lista de gastos empieza vacía. La información del itinerario y de los establecimientos forma parte del sitio público.

## Comprobaciones

JavaScript validado y revisión de navegación en navegador Chromium. Las pruebas en Safari de iPhone y como PWA instalada quedan pendientes. Los mapas, el tiempo y los pases de Wallet dependen de sus servicios y credenciales reales.
