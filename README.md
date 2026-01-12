# Lector EPUB

Una aplicación web simple y elegante para leer archivos EPUB en tu navegador con scroll vertical continuo.

## Características

- Lectura de archivos EPUB en formato vertical con scroll
- Vista del libro centrada ocupando el 70% del ancho de la pantalla
- Control de tamaño de fuente (A- / A+)
- Diseño responsive que se adapta a diferentes tamaños de pantalla
- Interfaz limpia y fácil de usar

## Cómo usar

1. Abre el archivo `index.html` en tu navegador web
2. Haz clic en "Seleccionar archivo EPUB"
3. Selecciona un archivo .epub de tu computadora
4. El libro se cargará y podrás leerlo haciendo scroll vertical
5. Usa los botones A- y A+ para ajustar el tamaño del texto

## Requisitos

- Navegador web moderno (Chrome, Firefox, Safari, Edge)
- Conexión a internet (para cargar la librería epub.js desde CDN)

## Tecnologías utilizadas

- HTML5
- CSS3
- JavaScript
- [epub.js](https://github.com/futurepress/epub.js/) - Librería para procesar archivos EPUB

## Características técnicas

- El contenido del libro ocupa el 70% del ancho en pantallas grandes
- Se adapta a 80% en tablets y 95% en móviles
- Tamaño de fuente ajustable entre 12px y 32px
- Diseño centrado con márgenes automáticos
- Scroll vertical continuo para una experiencia de lectura fluida

## Estructura del proyecto

```
epub-reader/
├── index.html    # Página principal
├── styles.css    # Estilos de la aplicación
├── app.js        # Lógica de la aplicación
└── README.md     # Este archivo
```

## Notas

- Los archivos EPUB se procesan completamente en el navegador, no se suben a ningún servidor
- Las imágenes dentro de los archivos EPUB se cargan y muestran correctamente
- El libro se renderiza como una página continua con scroll vertical
