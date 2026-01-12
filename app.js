let currentBook = null;
let currentFontSize = 18;
let chapters = [];
let lastScrollTop = 0;

document.addEventListener('DOMContentLoaded', function() {
    const epubInput = document.getElementById('epub-input');
    const bookContent = document.getElementById('book-content');
    const loading = document.getElementById('loading');
    const fontDecrease = document.getElementById('font-decrease');
    const fontIncrease = document.getElementById('font-increase');
    const header = document.querySelector('header');
    const catalog = document.getElementById('catalog');
    const catalogItems = document.getElementById('catalog-items');
    const progressIndicator = document.getElementById('progress-indicator');
    const pageNumbers = document.getElementById('page-numbers');
    const chapterTitle = document.getElementById('chapter-title');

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

            let allContent = '';
            let chapterIndex = 0;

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
                    if (!title && navigation && navigation.toc) {
                        const navItem = navigation.toc[chapterIndex];
                        if (navItem) {
                            title = navItem.label;
                        }
                    }

                    if (!title) {
                        title = 'Capítulo ' + (i + 1);
                    }

                    chapters.push({
                        id: chapterId,
                        title: title,
                        index: i
                    });

                    const content = doc.body.innerHTML;
                    allContent += '<div class="chapter" id="' + chapterId + '" data-chapter="' + i + '">' + content + '</div>';
                    chapterIndex++;
                }

                section.unload();
            }

            bookContent.innerHTML = allContent;

            await fixImages();

            // Crear catálogo
            createCatalog();

            // Mostrar elementos de navegación
            catalog.classList.remove('hidden');
            progressIndicator.classList.remove('hidden');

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

    function createCatalog() {
        catalogItems.innerHTML = '';

        chapters.forEach((chapter, index) => {
            const item = document.createElement('div');
            item.className = 'catalog-item';
            const truncatedTitle = chapter.title.length > 30 ? chapter.title.substring(0, 30) + '...' : chapter.title;
            item.textContent = truncatedTitle;
            item.title = chapter.title; // Mostrar título completo en tooltip
            item.dataset.chapterId = chapter.id;

            item.addEventListener('click', function() {
                const chapterElement = document.getElementById(chapter.id);
                if (chapterElement) {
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

    async function fixImages() {
        if (!currentBook) return;

        const images = bookContent.querySelectorAll('img');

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
