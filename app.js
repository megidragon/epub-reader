let currentBook = null;
let currentFontSize = 18;
let chapters = [];
let lastScrollTop = 0;
let chapterObserver = null;
let RENDER_RANGE = 2; // Número de capítulos a mantener cargados antes y después del actual

document.addEventListener('DOMContentLoaded', function() {
    const epubInput = document.getElementById('epub-input');
    const bookContent = document.getElementById('book-content');
    const loading = document.getElementById('loading');
    const fontDecrease = document.getElementById('font-decrease');
    const fontIncrease = document.getElementById('font-increase');
    const darkModeToggle = document.getElementById('dark-mode-toggle');
    const ttsPlay = document.getElementById('tts-play');
    const ttsPause = document.getElementById('tts-pause');
    const ttsStop = document.getElementById('tts-stop');
    const renderRangeSelect = document.getElementById('render-range');
    const header = document.querySelector('header');
    const catalog = document.getElementById('catalog');
    const catalogItems = document.getElementById('catalog-items');
    const progressIndicator = document.getElementById('progress-indicator');
    const pageNumbers = document.getElementById('page-numbers');
    const chapterTitle = document.getElementById('chapter-title');

    // Variables para TTS
    let speechSynthesis = window.speechSynthesis;
    let currentUtterance = null;
    let isSpeaking = false;
    let isPaused = false;
    let paragraphs = [];
    let currentParagraphIndex = 0;
    let currentHighlightedElement = null;

    // Cargar preferencia de dark mode desde localStorage
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    if (savedDarkMode) {
        document.body.classList.add('dark-mode');
        darkModeToggle.textContent = '☀️';
    }

    // Manejar scroll para ocultar/mostrar header
    let scrollTimer;
    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

        if (scrollTop > lastScrollTop && scrollTop > 100) {
            header.classList.add('hidden');
        } else {
            header.classList.remove('hidden');
        }

        lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;

        // Actualizar capítulo actual
        if (chapters.length > 0) {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(updateCurrentChapter, 100);
        }
    });

    epubInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            loadEpub(file);
        }
    });

    fontDecrease.addEventListener('click', function() {
        currentFontSize = Math.max(12, currentFontSize - 2);
        bookContent.style.fontSize = currentFontSize + 'px';
    });

    fontIncrease.addEventListener('click', function() {
        currentFontSize = Math.min(32, currentFontSize + 2);
        bookContent.style.fontSize = currentFontSize + 'px';
    });

    darkModeToggle.addEventListener('click', function() {
        document.body.classList.toggle('dark-mode');
        const isDarkMode = document.body.classList.contains('dark-mode');

        // Cambiar icono del botón
        darkModeToggle.textContent = isDarkMode ? '☀️' : '🌙';

        // Guardar preferencia en localStorage
        localStorage.setItem('darkMode', isDarkMode);
    });

    renderRangeSelect.addEventListener('change', function() {
        const newRange = parseInt(this.value);
        RENDER_RANGE = newRange;

        // Recargar capítulos basándose en el capítulo actual
        if (chapters.length > 0) {
            updateChapterLoading();
        }
    });

    // TTS Controls
    ttsPlay.addEventListener('click', function() {
        if (!isSpeaking && !isPaused) {
            startReading();
        } else if (isPaused) {
            speechSynthesis.resume();
            isPaused = false;
        }
    });

    ttsPause.addEventListener('click', function() {
        if (isSpeaking && !isPaused) {
            speechSynthesis.pause();
            isPaused = true;
        }
    });

    ttsStop.addEventListener('click', function() {
        stopReading();
    });

    function startReading() {
        // Detectar si hay texto seleccionado
        const selection = window.getSelection();
        let startElement = null;

        if (selection && selection.toString().trim().length > 0) {
            // Hay texto seleccionado, empezar desde ahí
            startElement = selection.anchorNode;
            while (startElement && !startElement.classList) {
                startElement = startElement.parentElement;
            }
        }

        // Obtener todos los párrafos del contenido
        collectParagraphs(startElement);

        if (paragraphs.length === 0) return;

        currentParagraphIndex = 0;
        isSpeaking = true;
        isPaused = false;

        readNextParagraph();
    }

    function collectParagraphs(startElement) {
        paragraphs = [];

        // Obtener todos los elementos con texto del book-content
        const allElements = bookContent.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, div.chapter > *');
        let foundStart = startElement ? false : true;

        allElements.forEach((element) => {
            const text = element.textContent.trim();

            // Si hay startElement, solo empezar a recolectar después de encontrarlo
            if (startElement && element.contains(startElement)) {
                foundStart = true;
            }

            if (foundStart && text.length > 0) {
                paragraphs.push({
                    element: element,
                    text: text
                });
            }
        });
    }

    function readNextParagraph() {
        if (currentParagraphIndex >= paragraphs.length) {
            stopReading();
            return;
        }

        const paragraph = paragraphs[currentParagraphIndex];

        // Limpiar resaltado anterior
        if (currentHighlightedElement) {
            currentHighlightedElement.classList.remove('tts-highlight');
        }

        // Resaltar párrafo actual
        paragraph.element.classList.add('tts-highlight');
        currentHighlightedElement = paragraph.element;

        // Hacer scroll al párrafo
        paragraph.element.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });

        // Crear utterance para este párrafo
        currentUtterance = new SpeechSynthesisUtterance(paragraph.text);
        currentUtterance.lang = 'es-ES';
        currentUtterance.rate = 1.0;
        currentUtterance.pitch = 1.0;

        currentUtterance.onend = function() {
            currentParagraphIndex++;
            readNextParagraph();
        };

        currentUtterance.onerror = function(event) {
            console.error('TTS Error:', event);
            currentParagraphIndex++;
            readNextParagraph();
        };

        speechSynthesis.speak(currentUtterance);
    }

    function stopReading() {
        speechSynthesis.cancel();
        isSpeaking = false;
        isPaused = false;
        currentUtterance = null;
        paragraphs = [];
        currentParagraphIndex = 0;

        // Limpiar resaltado
        if (currentHighlightedElement) {
            currentHighlightedElement.classList.remove('tts-highlight');
            currentHighlightedElement = null;
        }
    }

    function updateChapterLoading() {
        const scrollPosition = window.pageYOffset + 200;
        let currentChapterIndex = 0;

        // Encontrar el capítulo actual
        for (let i = chapters.length - 1; i >= 0; i--) {
            const chapterElement = document.getElementById(chapters[i].id);
            if (chapterElement && chapterElement.offsetTop <= scrollPosition) {
                currentChapterIndex = i;
                break;
            }
        }

        // Cargar el rango apropiado
        const startIndex = Math.max(0, currentChapterIndex - RENDER_RANGE);
        const endIndex = Math.min(chapters.length - 1, currentChapterIndex + RENDER_RANGE);

        loadChapterRange(startIndex, endIndex);

        // Descargar capítulos lejanos
        for (let i = 0; i < chapters.length; i++) {
            if (i < startIndex || i > endIndex) {
                unloadChapter(i);
            }
        }
    }

    async function loadEpub(file) {
        try {
            loading.classList.remove('hidden');
            bookContent.innerHTML = '';
            chapters = [];

            const arrayBuffer = await file.arrayBuffer();
            currentBook = ePub(arrayBuffer);

            await currentBook.ready;

            // Extraer información de navegación
            const navigation = currentBook.navigation;
            const spine = currentBook.spine;

            // Primera pasada: extraer metadata y contenido sin renderizar todo
            for (let i = 0; i < spine.length; i++) {
                const section = spine.get(i);
                await section.load(currentBook.load.bind(currentBook));

                const doc = section.document;
                if (doc && doc.body) {
                    const chapterId = 'chapter-' + i;

                    // Buscar título del capítulo
                    let title = '';
                    const h1 = doc.querySelector('h1, h2, h3');
                    if (h1) {
                        title = h1.textContent.trim();
                    }

                    // Si no hay título en el contenido, buscar en la navegación
                    if (!title && navigation && navigation.toc && navigation.toc[i]) {
                        title = navigation.toc[i].label;
                    }

                    if (!title) {
                        title = 'Capítulo ' + (i + 1);
                    }

                    // Guardar el contenido en memoria sin renderizarlo
                    const content = doc.body.innerHTML;
                    const wordCount = content.split(/\s+/).length;
                    const estimatedHeight = Math.max(500, wordCount * 0.3); // Altura estimada basada en palabras

                    chapters.push({
                        id: chapterId,
                        title: title,
                        index: i,
                        content: content,
                        section: section,
                        loaded: false,
                        estimatedHeight: estimatedHeight
                    });
                }

                section.unload();
            }

            // Crear placeholders para todos los capítulos
            createChapterPlaceholders();

            // Cargar los primeros capítulos
            await loadChapterRange(0, Math.min(RENDER_RANGE, chapters.length - 1));

            // Configurar IntersectionObserver para lazy loading
            setupChapterObserver();

            // Crear catálogo
            createCatalog();

            // Mostrar elementos de navegación
            catalog.classList.remove('hidden');
            progressIndicator.classList.remove('hidden');
            ttsPlay.classList.remove('hidden');
            ttsPause.classList.remove('hidden');
            ttsStop.classList.remove('hidden');

            // Actualizar progreso inicial
            updateCurrentChapter();

            loading.classList.add('hidden');
            bookContent.scrollIntoView({ behavior: 'smooth', block: 'start' });

        } catch (error) {
            console.error('Error al cargar el EPUB:', error);
            loading.classList.add('hidden');
            bookContent.innerHTML = '<p style="color: red; text-align: center;">Error al cargar el archivo EPUB. Asegúrate de que el archivo sea válido.</p>';
        }
    }

    function createChapterPlaceholders() {
        bookContent.innerHTML = '';

        chapters.forEach((chapter) => {
            const placeholder = document.createElement('div');
            placeholder.id = chapter.id;
            placeholder.className = 'chapter chapter-placeholder';
            placeholder.dataset.chapter = chapter.index;
            placeholder.style.minHeight = chapter.estimatedHeight + 'px';
            bookContent.appendChild(placeholder);
        });
    }

    async function loadChapterRange(startIndex, endIndex) {
        for (let i = startIndex; i <= endIndex; i++) {
            if (i >= 0 && i < chapters.length && !chapters[i].loaded) {
                await loadChapter(i);
            }
        }
    }

    async function loadChapter(index) {
        if (index < 0 || index >= chapters.length || chapters[index].loaded) {
            return;
        }

        const chapter = chapters[index];
        const element = document.getElementById(chapter.id);

        if (element) {
            element.innerHTML = chapter.content;
            element.classList.remove('chapter-placeholder');
            element.style.minHeight = '';
            chapter.loaded = true;

            // Arreglar imágenes en este capítulo
            await fixImagesInChapter(element);
        }
    }

    function unloadChapter(index) {
        if (index < 0 || index >= chapters.length || !chapters[index].loaded) {
            return;
        }

        const chapter = chapters[index];
        const element = document.getElementById(chapter.id);

        if (element) {
            // Guardar la altura actual antes de limpiar
            const currentHeight = element.offsetHeight;
            element.innerHTML = '';
            element.classList.add('chapter-placeholder');
            element.style.minHeight = currentHeight + 'px';
            chapter.loaded = false;
        }
    }

    function setupChapterObserver() {
        if (chapterObserver) {
            chapterObserver.disconnect();
        }

        const options = {
            root: null,
            rootMargin: '1000px', // Cargar capítulos con 1000px de anticipación
            threshold: 0
        };

        chapterObserver = new IntersectionObserver(async (entries) => {
            for (let entry of entries) {
                if (entry.isIntersecting) {
                    const chapterIndex = parseInt(entry.target.dataset.chapter);

                    // Cargar el capítulo actual y los cercanos
                    const startIndex = Math.max(0, chapterIndex - RENDER_RANGE);
                    const endIndex = Math.min(chapters.length - 1, chapterIndex + RENDER_RANGE);

                    await loadChapterRange(startIndex, endIndex);

                    // Descargar capítulos lejanos
                    for (let i = 0; i < chapters.length; i++) {
                        if (i < startIndex - RENDER_RANGE || i > endIndex + RENDER_RANGE) {
                            unloadChapter(i);
                        }
                    }
                }
            }
        }, options);

        // Observar todos los placeholders
        chapters.forEach((chapter) => {
            const element = document.getElementById(chapter.id);
            if (element) {
                chapterObserver.observe(element);
            }
        });
    }

    function createCatalog() {
        catalogItems.innerHTML = '';

        chapters.forEach((chapter, index) => {
            const item = document.createElement('div');
            item.className = 'catalog-item';
            const truncatedTitle = chapter.title.length > 30 ? chapter.title.substring(0, 30) + '...' : chapter.title;
            item.textContent = truncatedTitle;
            item.title = chapter.title; // Mostrar título completo en tooltip
            item.dataset.chapterId = chapter.id;

            item.addEventListener('click', async function() {
                const chapterElement = document.getElementById(chapter.id);
                if (chapterElement) {
                    // Asegurarse de que el capítulo esté cargado antes de navegar
                    if (!chapters[index].loaded) {
                        await loadChapter(index);
                    }

                    const offset = 170; // Altura del header
                    const elementPosition = chapterElement.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - offset;

                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }
            });

            catalogItems.appendChild(item);
        });
    }

    function updateCurrentChapter() {
        if (chapters.length === 0) return;

        const scrollPosition = window.pageYOffset + 200; // Offset para el header
        let currentChapter = chapters[0];

        // Encontrar el capítulo actual basado en la posición del scroll
        for (let i = chapters.length - 1; i >= 0; i--) {
            const chapterElement = document.getElementById(chapters[i].id);
            if (chapterElement && chapterElement.offsetTop <= scrollPosition) {
                currentChapter = chapters[i];
                break;
            }
        }

        // Actualizar indicador de progreso
        const currentIndex = currentChapter.index + 1;
        const total = chapters.length;
        pageNumbers.textContent = currentIndex + '/' + total;
        chapterTitle.textContent = currentChapter.title;

        // Actualizar catálogo
        const catalogItemElements = catalogItems.querySelectorAll('.catalog-item');
        catalogItemElements.forEach((item, index) => {
            if (index === currentChapter.index) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    async function fixImagesInChapter(chapterElement) {
        if (!currentBook) return;

        const images = chapterElement.querySelectorAll('img');

        for (let img of images) {
            try {
                let src = img.getAttribute('src');
                if (!src) continue;

                if (src.startsWith('data:')) continue;

                if (src.startsWith('../')) {
                    src = src.substring(3);
                }

                const url = await currentBook.resources.createUrl(src);
                img.src = url;
            } catch (error) {
                console.error('Error al cargar imagen:', error);
            }
        }
    }
});
