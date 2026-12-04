# Tenerife

[Abre la web del viaje](https://vicalbahaca.github.io/Tenerife/tenerife.html)

El itinerario, las sugerencias, las reservas y los gastos iniciales se editan en `data.json`. Sirve la carpeta mediante HTTP para abrir la app en local. GitHub Actions publica la app estática al actualizar `main`.

Los gastos y las sugerencias que se añaden a la ruta se guardan en el navegador. La app se puede añadir a la pantalla de inicio. Después de la primera carga, el service worker guarda los archivos necesarios para abrirla sin conexión. El mapa usa Leaflet y OpenStreetMap, las rutas usan OSRM y el tiempo usa Open-Meteo. Los localizadores reales se consultan en las confirmaciones privadas.
