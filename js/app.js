import { StorageManager } from './storage.js';
import { AudioPlayer } from './audio.js';
import { ScrambleMode } from './modes/scramble.js';
import { ClozeMode } from './modes/cloze.js';
import { StructuresMode } from './modes/structures.js';
import { RoleplayMode } from './modes/roleplay.js';
import { DictationMode } from './modes/dictation.js';
import { ExamMode } from './modes/exam.js';

const State = {
    isFuriganaActive: true,
    isRomajiActive: true,
    activeIslands: [],
    sessionQueue: [],
    blindEs: false, // Persiana Ocultar Español
    blindJa: false,  // Persiana Ocultar Japonés
    sessionInitialSize: 0,
    isIslandsMenuOpen: false
};

const DOM = {
    container: document.getElementById('app-container'),
    toggleFurigana: document.getElementById('toggle-furigana'),
    toggleRomaji: document.getElementById('toggle-romaji')
};

const MACRO_GROUPS = [
    {
        id: 'movilidad',
        title: 'Movilidad, Equipaje y Alojamiento',
        islands: [
            'Tránsito y Navegación',
            'Shinkansen y Trenes',
            'Hotel y Estancia',
            'Equipaje y Envíos',
            'Tiempo y Cantidades'
        ]
    },
    {
        id: 'gastronomia',
        title: 'Gastronomía, Cafés y Compras',
        islands: [
            'Compras y Restaurantes',
            'Konbini y Comida Rápida',
            'Izakaya y Bares',
            'Cafeterías y Dulces',
            'Compras y Tax-Free'
        ]
    },
    {
        id: 'cultura',
        title: 'Cultura, Estaciones y Ocio',
        islands: [
            'Turismo y Atracciones',
            'Onsen y Tradición',
            'Otoño y Clima (Momiji)',
            'Reacciones y Opiniones'
        ]
    },
    {
        id: 'interaccion',
        title: 'Interacción, Dieta y Salud',
        islands: [
            'Lubricante Social',
            'Socialización y Amistad',
            'Cortesía y Permisos',
            'Alergias y Dieta',
            'Crisis y Emergencias',
            'Farmacia y Malestares'
        ]
    }
];

async function initApp() {
    await StorageManager.loadVocab();
    AudioPlayer.init();
    State.activeIslands = StorageManager.getIslands();
    
    setupGlobalListeners();
    renderMainMenu();
    
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(console.error);
    }
}

function setupGlobalListeners() {
    DOM.toggleFurigana.addEventListener('click', () => {
        State.isFuriganaActive = !State.isFuriganaActive;
        document.body.classList.toggle('hide-furigana', !State.isFuriganaActive);
        DOM.toggleFurigana.textContent = `Furigana: ${State.isFuriganaActive ? 'ON' : 'OFF'}`;
        DOM.toggleFurigana.classList.toggle('bg-slate-300', !State.isFuriganaActive);
    });

    DOM.toggleRomaji.addEventListener('click', () => {
        State.isRomajiActive = !State.isRomajiActive;
        document.body.classList.toggle('hide-romaji', !State.isRomajiActive);
        DOM.toggleRomaji.textContent = `Romaji: ${State.isRomajiActive ? 'ON' : 'OFF'}`;
        DOM.toggleRomaji.classList.toggle('bg-slate-300', !State.isRomajiActive);
    });
}

function renderMainMenu() {
    const islands = StorageManager.getIslands();

    // Agrupar las islas existentes en los 4 macro-bloques (y capturar cualquiera nueva en "Otros")
    const assignedIslands = new Set();
    const groupedBlocks = MACRO_GROUPS.map(group => {
        const available = group.islands.filter(name => islands.includes(name));
        available.forEach(name => assignedIslands.add(name));
        return { ...group, available };
    }).filter(g => g.available.length > 0);

    const extraIslands = islands.filter(name => !assignedIslands.has(name));
    if (extraIslands.length > 0) {
        groupedBlocks.push({ id: 'otros', title: 'Otras Categorías', available: extraIslands });
    }
    
    DOM.container.innerHTML = `
        <div class="fade-in max-w-md mx-auto space-y-6">
            <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h2 class="text-xl font-bold text-slate-800 mb-4">Configurar Sesión</h2>
                
                <div class="mb-4">
                    <label class="block text-sm font-semibold text-slate-600 mb-2">Islas Lingüísticas</label>
                    <details id="details-islands" class="group bg-slate-50 rounded-xl border border-slate-200" ${State.isIslandsMenuOpen ? 'open' : ''}>
                        <summary class="p-3 font-medium text-slate-700 cursor-pointer list-none flex justify-between items-center">
                            <span>${State.activeIslands.length} de ${islands.length} seleccionadas</span>
                            <i data-lucide="chevron-down" class="text-slate-400 group-open:rotate-180 transition-transform"></i>
                        </summary>
                        
                        <div class="border-t border-slate-200">
                            <!-- Barra Global: Todas / Ninguna -->
                            <div class="px-3 py-2 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
                                <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Selección global</span>
                                <div class="flex gap-2">
                                    <button type="button" id="btn-islands-all" class="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-2.5 py-1 rounded-lg transition-colors">
                                        Todas
                                    </button>
                                    <button type="button" id="btn-islands-none" class="text-xs font-bold text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors">
                                        Ninguna
                                    </button>
                                </div>
                            </div>

                            <!-- Lista de Macro-Bloques -->
                            <div class="p-3 space-y-4 max-h-80 overflow-y-auto">
                                ${groupedBlocks.map(block => {
                                    const allBlockSelected = block.available.every(i => State.activeIslands.includes(i));
                                    return `
                                        <div class="bg-white p-3 rounded-xl border border-slate-200/80 shadow-sm">
                                            <div class="flex justify-between items-center mb-2.5 pb-1.5 border-b border-slate-100">
                                                <span class="text-xs font-extrabold text-slate-700 tracking-tight">${block.title}</span>
                                                <button type="button" class="toggle-block-btn text-[11px] font-bold px-2 py-0.5 rounded-md transition-colors ${allBlockSelected ? 'text-rose-600 bg-rose-50 hover:bg-rose-100' : 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'}" data-block="${block.id}">
                                                    ${allBlockSelected ? 'Quitar bloque' : 'Marcar bloque'}
                                                </button>
                                            </div>
                                            <div class="flex flex-wrap gap-1.5">
                                                ${block.available.map(isla => {
                                                    const isSelected = State.activeIslands.includes(isla);
                                                    const medal = StorageManager.getMedal(isla);
                                                    const medalBadge = medal ? `
                                                        <span class="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${medal.bg} ${medal.text} ml-1">
                                                            <i data-lucide="${medal.icon}" class="w-2.5 h-2.5"></i> ${medal.name}
                                                        </span>
                                                    ` : '';

                                                    return `
                                                        <button type="button" class="isla-btn px-2.5 py-1.5 rounded-full text-xs font-semibold ${isSelected ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-slate-50 text-slate-500 border-slate-200'} border transition-colors flex items-center" data-isla="${isla}">
                                                            <span>${isla}</span>
                                                            ${medalBadge}
                                                        </button>
                                                    `;
                                                }).join('')}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </details>
                </div>

                <div class="mb-6">
                    <label class="block text-sm font-semibold text-slate-600 mb-2">Frases por sesión</label>
                    <select id="session-size" class="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl p-3 outline-none focus:border-indigo-500">
                        <option value="5">5 frases</option>
                        <option value="10" selected>10 frases</option>
                        <option value="20">20 frases</option>
                    </select>
                </div>

                <button id="btn-weakness" class="w-full mb-6 bg-rose-500 hover:bg-rose-600 text-white py-3.5 rounded-xl font-bold shadow-md active:scale-95 transition-transform flex justify-center items-center gap-2">
                    <i data-lucide="dumbbell"></i> Entrenar Debilidades
                </button>

                <div class="grid grid-cols-2 gap-2.5 mb-3">
                    <button id="btn-start-guided" class="bg-teal-500 hover:bg-teal-600 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2 text-sm">
                        <i data-lucide="book-open" class="w-4 h-4"></i> Guiado
                    </button>
                    <button id="btn-start-cards" class="bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2 text-sm">
                        <i data-lucide="layers" class="w-4 h-4"></i> Tarjetas
                    </button>
                    <button id="btn-start-scramble" class="bg-sky-500 hover:bg-sky-600 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2 text-sm">
                        <i data-lucide="puzzle" class="w-4 h-4"></i> Ordenar
                    </button>
                    <button id="btn-start-cloze" class="bg-fuchsia-500 hover:bg-fuchsia-600 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2 text-sm">
                        <i data-lucide="target" class="w-4 h-4"></i> Partículas
                    </button>
                    <button id="btn-start-structures" class="bg-amber-500 hover:bg-amber-600 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2 text-sm">
                        <i data-lucide="blocks" class="w-4 h-4"></i> Estructuras
                    </button>
                    <button id="btn-start-roleplay" class="bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2 text-sm">
                        <i data-lucide="messages-square" class="w-4 h-4"></i> Diálogos
                    </button>
                </div>
                <button id="btn-start-dictation" class="w-full mb-3 bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2 text-sm">
                    <i data-lucide="headphones" class="w-4 h-4"></i> Dictado Auditivo
                </button>
                <button id="btn-start-exam" class="w-full mb-3 bg-rose-600 hover:bg-rose-700 text-white py-4 rounded-xl font-black shadow-md active:scale-95 transition-all flex justify-center items-center gap-2 tracking-wide uppercase text-sm border-b-4 border-rose-800">
                     <i data-lucide="shield-alert" class="w-5 h-5"></i> Examen de Medalla
                </button>
                <button id="btn-open-manager" class="w-full bg-slate-800 hover:bg-slate-900 text-white py-3 rounded-xl font-bold shadow-sm transition-colors flex justify-center items-center gap-2">
                    <i data-lucide="database"></i> Gestor de Frases
                </button>

                <!-- BOTONES DE EXPORTAR E IMPORTAR PROGRESO -->
                <div class="grid grid-cols-2 gap-2.5 mt-3">
                    <button id="btn-export-backup" class="py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs shadow-sm flex justify-center items-center gap-1.5 active:scale-95 transition-all">
                        <i data-lucide="download" class="w-4 h-4 text-indigo-600"></i> Exportar Progreso
                    </button>
                    <button id="btn-import-backup" class="py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs shadow-sm flex justify-center items-center gap-1.5 active:scale-95 transition-all">
                        <i data-lucide="upload" class="w-4 h-4 text-emerald-600"></i> Importar Progreso
                    </button>
                </div>
                <input type="file" id="file-import-input" accept=".json" class="hidden" />
            </div>
        </div>
    `;
    lucide.createIcons();

    // ASIGNAR EVENTOS A LAS ISLAS
    document.querySelectorAll('.isla-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // currentTarget obliga a leer el atributo del botón, ignorando clics en iconos o spans internos
            const isla = e.currentTarget.dataset.isla;
            if (!isla) return; // Salvaguarda anti-errores

            if (State.activeIslands.includes(isla)) {
                // Si ya está, la quitamos
                State.activeIslands = State.activeIslands.filter(i => i !== isla);
            } else {
                // Si no está, la añadimos
                State.activeIslands.push(isla);
            }
            renderMainMenu();
        });
    });

// Selección global: Todas / Ninguna
    document.getElementById('btn-islands-all')?.addEventListener('click', () => {
        State.activeIslands = [...islands];
        State.isIslandsMenuOpen = true;
        renderMainMenu();
    });

    document.getElementById('btn-islands-none')?.addEventListener('click', () => {
        State.activeIslands = [];
        State.isIslandsMenuOpen = true;
        renderMainMenu();
    });

    // Selección rápida por Macro-Bloque
    document.querySelectorAll('.toggle-block-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const blockId = e.currentTarget.dataset.block;
            const targetBlock = groupedBlocks.find(b => b.id === blockId);
            if (!targetBlock) return;

            const allSelected = targetBlock.available.every(i => State.activeIslands.includes(i));
            if (allSelected) {
                State.activeIslands = State.activeIslands.filter(i => !targetBlock.available.includes(i));
            } else {
                const merged = new Set([...State.activeIslands, ...targetBlock.available]);
                State.activeIslands = Array.from(merged);
            }

            State.isIslandsMenuOpen = true;
            renderMainMenu();
        });
    });

    // Rastreador del estado del desplegable
    document.getElementById('details-islands')?.addEventListener('toggle', (e) => {
        State.isIslandsMenuOpen = e.target.open;
    });

    document.getElementById('btn-start-cards').addEventListener('click', () => {
        const size = parseInt(document.getElementById('session-size').value);
        State.sessionQueue = StorageManager.generateSession(State.activeIslands, size);
        State.sessionInitialSize = State.sessionQueue.length;
        if (State.sessionQueue.length > 0) renderCardMode();
        else alert('Selecciona al menos una isla con frases.');
    });

    document.getElementById('btn-start-guided').addEventListener('click', renderGuidedStudy);
    document.getElementById('btn-open-manager').addEventListener('click', renderPhraseManager);

    document.getElementById('btn-start-scramble').addEventListener('click', () => {
        const size = parseInt(document.getElementById('session-size').value);
        State.sessionQueue = StorageManager.generateSession(State.activeIslands, size);
        State.sessionInitialSize = State.sessionQueue.length;
        if (State.sessionQueue.length > 0) {
            ScrambleMode.start({
                queue: State.sessionQueue,
                storage: StorageManager,
                audio: AudioPlayer,
                container: DOM.container,
                onComplete: renderSessionSummary
            });
        } else alert('Selecciona al menos una isla con frases.');
    });

    document.getElementById('btn-start-cloze').addEventListener('click', () => {
        const size = parseInt(document.getElementById('session-size').value);
        State.sessionQueue = StorageManager.generateSession(State.activeIslands, size);
        State.sessionInitialSize = State.sessionQueue.length;
        
        if (State.sessionQueue.length > 0) {
            ClozeMode.start({
                queue: State.sessionQueue,
                storage: StorageManager,
                audio: AudioPlayer,
                container: DOM.container,
                onComplete: renderSessionSummary,
                onAbort: renderMainMenu,
                onSizeAdjusted: (newSize) => { State.sessionInitialSize = newSize; }
            });
        } else alert('Selecciona al menos una isla con frases.');
    });

    document.getElementById('btn-start-structures').addEventListener('click', () => {
        StructuresMode.start({
            container: DOM.container,
            audio: AudioPlayer,
            onComplete: renderMainMenu
        });
    });

    document.getElementById('btn-start-roleplay').addEventListener('click', () => {
        RoleplayMode.start({
            container: DOM.container,
            audio: AudioPlayer,
            onComplete: renderMainMenu
        });
    });

    document.getElementById('btn-start-dictation').addEventListener('click', () => {
        const size = parseInt(document.getElementById('session-size').value);
        State.sessionQueue = StorageManager.generateSession(State.activeIslands, size);
        State.sessionInitialSize = State.sessionQueue.length;
        if (State.sessionQueue.length > 0) {
            DictationMode.start({
                queue: State.sessionQueue,
                storage: StorageManager,
                audio: AudioPlayer,
                container: DOM.container,
                onComplete: renderSessionSummary
            });
        } else alert('Selecciona al menos una isla con frases.');
    });

    document.getElementById('btn-weakness').addEventListener('click', () => {
        const size = parseInt(document.getElementById('session-size').value);
        State.sessionQueue = StorageManager.generateWeaknessSession(size);
        State.sessionInitialSize = State.sessionQueue.length;
        if (State.sessionQueue.length > 0) {
            // Lanzamos el modo Tarjetas Interactivas porque es el más eficiente 
            // para consolidar memoria cuando hay una debilidad detectada.
            renderCardMode(); 
        } else {
            alert('¡Felicidades! No tienes frases con fallos acumulados en tu registro. ¡Tu memoria está al 100%!');
        }
    });

    document.getElementById('btn-start-exam').addEventListener('click', () => {
     if (State.activeIslands.length === 0) return alert('Selecciona al menos una isla para examinarte.');
     ExamMode.start({
         activeIslands: State.activeIslands,
         storage: StorageManager,
         audio: AudioPlayer,
         container: DOM.container,
         onComplete: renderMainMenu
     });
 });

 // Exportación de datos
    document.getElementById('btn-export-backup')?.addEventListener('click', () => {
        StorageManager.exportProgress();
    });

    // Importación de datos
    const fileInput = document.getElementById('file-import-input');
    document.getElementById('btn-import-backup')?.addEventListener('click', () => {
        fileInput?.click();
    });

    fileInput?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (confirm('¿Restaurar esta copia de seguridad? Se actualizarán tus medallas, estadísticas y pesos acumulados.')) {
            StorageManager.importProgress(file, () => {
                alert('¡Progreso y medallas restaurados correctamente!');
                renderMainMenu();
            }, () => {
                alert('El archivo seleccionado no corresponde a un respaldo válido de Nihongo Flow.');
            });
        }
        e.target.value = '';
    });

}

// ====== MÓDULO 1: ESTUDIO GUIADO ======
function renderGuidedStudy() {
    const pool = StorageManager.vocabData.filter(item => State.activeIslands.includes(item.isla));
    
    if (pool.length === 0) return alert('No hay frases en las islas seleccionadas.');

    DOM.container.innerHTML = `
        <div class="fade-in max-w-2xl mx-auto flex flex-col h-[85vh]">
            <div class="flex justify-between items-center mb-4 bg-white p-3 rounded-xl shadow-sm border border-slate-200">
                <button id="btn-back-guided" class="p-2 text-slate-500 hover:text-slate-800"><i data-lucide="arrow-left"></i></button>
                <div class="flex gap-2">
                    <button id="btn-blind-es" class="px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${State.blindEs ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'}">Ocultar ES</button>
                    <button id="btn-blind-ja" class="px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${State.blindJa ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'}">Ocultar JP</button>
                </div>
            </div>
            
            <div class="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-10">
                ${pool.map(item => `
                    <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 relative group">
                        <button class="btn-play-audio absolute top-4 right-4 p-3 text-indigo-500 bg-indigo-50 rounded-full active:scale-90 transition-transform" data-text="${item.ja}">
                            <i data-lucide="volume-2" class="w-5 h-5"></i>
                        </button>
                        <div class="mb-3 pr-12">
                            <p class="text-[10px] text-indigo-400 font-bold tracking-wider uppercase mb-1">${item.isla}</p>
                            <h4 class="text-lg font-medium text-slate-800 transition-opacity ${State.blindEs ? 'opacity-0 select-none active:opacity-100' : ''}">${item.es}</h4>
                        </div>
                        <div class="bg-slate-50 p-4 rounded-xl border border-slate-100 transition-opacity ${State.blindJa ? 'opacity-0 select-none active:opacity-100' : ''}">
                            <div class="text-3xl text-slate-800 mb-3 leading-tight">${item.furigana}</div>
                            <div class="romaji-text text-slate-500 font-mono text-sm">${item.romaji}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    lucide.createIcons();

    document.getElementById('btn-back-guided').addEventListener('click', renderMainMenu);
    
    document.getElementById('btn-blind-es').addEventListener('click', () => {
        State.blindEs = !State.blindEs;
        renderGuidedStudy();
    });
    
    document.getElementById('btn-blind-ja').addEventListener('click', () => {
        State.blindJa = !State.blindJa;
        renderGuidedStudy();
    });

    document.querySelectorAll('.btn-play-audio').forEach(btn => {
        btn.addEventListener('click', (e) => AudioPlayer.play(e.currentTarget.dataset.text));
    });
}

// ====== MÓDULO 2: GESTOR DE FRASES (CRUD) ======
function renderPhraseManager() {
    let searchTerm = '';
    let showOnlyFlagged = false;

    DOM.container.innerHTML = `
        <div class="fade-in max-w-2xl mx-auto flex flex-col h-[85vh]">
            <div class="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-4 flex flex-col gap-3">
                <div class="flex justify-between items-center">
                    <button id="btn-back-mgr" class="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"><i data-lucide="arrow-left"></i></button>
                    <h2 class="text-lg font-bold text-slate-800">Gestor de Frases</h2>
                </div>
                <div class="flex gap-2">
                    <div class="relative flex-1">
                        <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"></i>
                        <input type="text" id="search-input" placeholder="Buscar frase..." class="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-500">
                    </div>
                    <button id="btn-filter-flagged" class="px-3 py-2 bg-slate-50 border border-slate-200 text-slate-500 rounded-xl transition-colors" title="Solo marcadas">
                        <i data-lucide="pin" class="w-5 h-5"></i>
                    </button>
                </div>
            </div>
            <div id="phrase-list-container" class="flex-1 overflow-y-auto no-scrollbar space-y-3 pb-10"></div>
        </div>
        <!-- Modal Editor -->
        <div id="edit-modal" class="hidden fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"></div>
    `;
    lucide.createIcons();

    document.getElementById('btn-back-mgr').addEventListener('click', renderMainMenu);
    
    document.getElementById('search-input').addEventListener('input', (e) => {
        searchTerm = e.target.value.toLowerCase();
        updateListDOM();
    });

    document.getElementById('btn-filter-flagged').addEventListener('click', (e) => {
        showOnlyFlagged = !showOnlyFlagged;
        e.currentTarget.classList.toggle('bg-amber-100', showOnlyFlagged);
        e.currentTarget.classList.toggle('text-amber-600', showOnlyFlagged);
        updateListDOM();
    });

    const updateListDOM = () => {
        let filtered = StorageManager.vocabData;
        if (showOnlyFlagged) filtered = filtered.filter(item => StorageManager.flags.includes(item.id));
        if (searchTerm) {
            filtered = filtered.filter(item => 
                item.es.toLowerCase().includes(searchTerm) || 
                item.ja.includes(searchTerm) || 
                item.romaji.toLowerCase().includes(searchTerm)
            );
        }

        const container = document.getElementById('phrase-list-container');
        if (filtered.length === 0) {
            container.innerHTML = `<div class="text-center text-slate-400 mt-10 p-6 bg-slate-50 rounded-2xl border border-slate-200 border-dashed">No se encontraron frases</div>`;
            return;
        }

        container.innerHTML = filtered.map(item => `
            <div class="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center group">
                <div class="flex-1 pr-4">
                    <div class="flex items-center gap-2 mb-1">
                        <span class="text-[10px] font-bold text-indigo-400 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded">${item.isla}</span>
                        ${StorageManager.flags.includes(item.id) ? '<i data-lucide="pin" class="w-3 h-3 text-amber-500 fill-amber-500"></i>' : ''}
                    </div>
                    <p class="font-medium text-slate-800">${item.es}</p>
                    <p class="text-sm text-slate-500 mt-1 truncate">${item.ja}</p>
                </div>
                <button class="btn-edit-phrase p-2.5 bg-slate-50 text-slate-400 rounded-xl active:scale-90 transition-transform" data-id="${item.id}">
                    <i data-lucide="edit-2" class="w-4 h-4"></i>
                </button>
            </div>
        `).join('');
        
        lucide.createIcons({ root: container });

        container.querySelectorAll('.btn-edit-phrase').forEach(btn => {
            btn.addEventListener('click', (e) => openEditModal(e.currentTarget.dataset.id, updateListDOM));
        });
    };

    updateListDOM();
}

function openEditModal(id, reloadCallback) {
    const item = StorageManager.vocabData.find(i => i.id === id);
    if (!item) return;
    
    const modal = document.getElementById('edit-modal');
    modal.innerHTML = `
        <div class="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl flex flex-col gap-4 transform transition-all fade-in">
            <h3 class="font-bold text-lg text-slate-800">Editar Frase</h3>
            
            <div class="space-y-3">
                <div>
                    <label class="block text-xs font-semibold text-slate-500 mb-1">Isla Lingüística</label>
                    <input type="text" id="edit-isla" value="${item.isla}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-500 mb-1">Español</label>
                    <input type="text" id="edit-es" value="${item.es}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-500 mb-1">Japonés</label>
                    <input type="text" id="edit-ja" value="${item.ja}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-500 mb-1">Furigana (HTML)</label>
                    <input type="text" id="edit-furigana" value="${item.furigana.replace(/"/g, '&quot;')}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-sm outline-none">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-500 mb-1">Romaji</label>
                    <input type="text" id="edit-romaji" value="${item.romaji}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500">
                </div>
            </div>
            
            <div class="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
                <button id="btn-cancel-edit" class="px-5 py-2.5 text-slate-600 bg-slate-100 rounded-xl font-bold">Cancelar</button>
                <button id="btn-save-edit" class="px-5 py-2.5 text-white bg-indigo-600 rounded-xl font-bold">Guardar</button>
            </div>
        </div>
    `;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    
    document.getElementById('btn-cancel-edit').addEventListener('click', () => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    });
    
    document.getElementById('btn-save-edit').addEventListener('click', () => {
        const newData = {
            isla: document.getElementById('edit-isla').value,
            es: document.getElementById('edit-es').value,
            ja: document.getElementById('edit-ja').value,
            furigana: document.getElementById('edit-furigana').value,
            romaji: document.getElementById('edit-romaji').value
        };
        
        StorageManager.updatePhrase(id, newData);
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        reloadCallback(); // Refrescar la lista automáticamente
    });
}

// ====== MÓDULO 3: TARJETAS ======
function renderCardMode() {
    // [Nota: Aquí se mantiene todo el código de las Tarjetas Interactivas que ya teníamos en la versión anterior. 
    // Lo dejo oculto para no alargar la respuesta, pero no ha sufrido cambios].
    
    if (State.sessionQueue.length === 0) {
        renderSessionSummary();
        return;
    }

    const item = State.sessionQueue[0];
    const isFlagged = StorageManager.flags.includes(item.id);

    DOM.container.innerHTML = `
        <div class="fade-in max-w-md mx-auto flex flex-col h-[75vh]">
            <div class="flex justify-between items-center mb-4">
                <span class="text-sm font-semibold text-slate-500">${State.sessionQueue.length} restantes</span>
                <div class="flex gap-2">
                    <button id="btn-skip" class="p-2 text-slate-400 hover:text-slate-600 bg-white rounded-full shadow-sm"><i data-lucide="skip-forward"></i></button>
                    <button id="btn-flag" class="p-2 ${isFlagged ? 'text-amber-500' : 'text-slate-400 hover:text-slate-600'} bg-white rounded-full shadow-sm"><i data-lucide="pin"></i></button>
                    <button id="btn-close" class="p-2 text-slate-400 hover:text-rose-500 bg-white rounded-full shadow-sm"><i data-lucide="x"></i></button>
                </div>
            </div>

            <div class="flex-1 perspective-1000">
                <div id="flashcard" class="relative w-full h-full transition-transform duration-500 transform-style-3d cursor-pointer">
                    <div class="absolute inset-0 bg-white rounded-3xl shadow-md border border-slate-200 flex flex-col items-center justify-center p-8 backface-hidden">
                        <span class="text-xs font-bold tracking-widest text-indigo-400 uppercase mb-4">${item.isla}</span>
                        <h3 class="text-2xl font-semibold text-center text-slate-800">${item.es}</h3>
                        <p class="text-slate-400 mt-8 text-sm flex items-center gap-1"><i data-lucide="touchpad" class="w-4 h-4"></i> Toca para voltear</p>
                    </div>

                    <div class="absolute inset-0 bg-white rounded-3xl shadow-md border border-slate-200 flex flex-col items-center justify-center p-8 backface-hidden rotate-y-180">
                        <button id="btn-audio" class="absolute top-4 right-4 p-3 bg-indigo-50 text-indigo-600 rounded-full active:scale-90 transition-transform">
                            <i data-lucide="volume-2"></i>
                        </button>
                        
                        <div class="text-4xl font-medium text-slate-800 mb-6 text-center leading-relaxed">
                            ${item.furigana}
                        </div>
                        <div class="romaji-text text-lg text-slate-500 font-mono text-center mb-16">
                            ${item.romaji}
                        </div>

                        <div class="absolute bottom-6 w-full px-6 flex gap-4">
                            <button id="btn-wrong" class="flex-1 bg-rose-100 text-rose-700 py-3 rounded-xl font-bold shadow-sm active:scale-95 transition-transform flex justify-center items-center gap-2">
                                <i data-lucide="x"></i> No la sé
                            </button>
                            <button id="btn-correct" class="flex-1 bg-emerald-100 text-emerald-700 py-3 rounded-xl font-bold shadow-sm active:scale-95 transition-transform flex justify-center items-center gap-2">
                                <i data-lucide="check"></i> Me la sé
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    lucide.createIcons();

    const card = document.getElementById('flashcard');
    let isFlipped = false;

    card.addEventListener('click', (e) => {
        if (!isFlipped && !e.target.closest('button')) {
            card.style.transform = 'rotateY(180deg)';
            isFlipped = true;
            AudioPlayer.play(item.ja);
        }
    });

    document.getElementById('btn-audio').addEventListener('click', (e) => {
        e.stopPropagation();
        AudioPlayer.play(item.ja);
    });

    document.getElementById('btn-close').addEventListener('click', renderMainMenu);
    
    document.getElementById('btn-skip').addEventListener('click', () => {
        State.sessionQueue.shift(); 
        renderCardMode();
    });

    document.getElementById('btn-flag').addEventListener('click', (e) => {
        const isActive = StorageManager.toggleFlag(item.id);
        e.currentTarget.classList.toggle('text-amber-500', isActive);
        e.currentTarget.classList.toggle('text-slate-400', !isActive);
    });

    const handleFeedback = (isCorrect) => {
        StorageManager.updateWeight(item.id, isCorrect);
        const currentItem = State.sessionQueue.shift();
        if (!isCorrect) {
            const insertIndex = Math.min(3, State.sessionQueue.length);
            State.sessionQueue.splice(insertIndex, 0, currentItem);
        }
        card.style.opacity = '0';
        setTimeout(renderCardMode, 200);
    };

    document.getElementById('btn-wrong').addEventListener('click', (e) => { e.stopPropagation(); handleFeedback(false); });
    document.getElementById('btn-correct').addEventListener('click', (e) => { e.stopPropagation(); handleFeedback(true); });
}

// ====== MÓDULO DE REPORTE POST-SESIÓN ======
function renderSessionSummary() {
    const failedItems = StorageManager.getSessionErrors();
    const total = State.sessionInitialSize || 0;
    const flawless = Math.max(0, total - failedItems.length);

    DOM.container.innerHTML = `
        <div class="fade-in max-w-md mx-auto flex flex-col items-center justify-center h-[85vh] text-center px-4">
            <div class="w-24 h-24 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-6 shadow-sm border border-indigo-100">
                <i data-lucide="${failedItems.length === 0 ? 'trophy' : 'activity'}" class="w-12 h-12"></i>
            </div>
            
            <h2 class="text-3xl font-bold text-slate-800 mb-2">¡Sesión Completada!</h2>
            <p class="text-slate-500 mb-8 font-medium">Has entrenado ${total} frases en esta ronda.</p>

            <div class="grid grid-cols-2 gap-4 w-full mb-10">
                <div class="bg-emerald-50 border border-emerald-100 p-5 rounded-3xl shadow-sm">
                    <div class="text-4xl font-bold text-emerald-600 mb-2">${flawless}</div>
                    <div class="text-[10px] font-bold text-emerald-800 uppercase tracking-widest">A la primera</div>
                </div>
                <div class="bg-rose-50 border border-rose-100 p-5 rounded-3xl shadow-sm">
                    <div class="text-4xl font-bold text-rose-600 mb-2">${failedItems.length}</div>
                    <div class="text-[10px] font-bold text-rose-800 uppercase tracking-widest">Fallos</div>
                </div>
            </div>

            <div class="w-full space-y-3 mt-auto">
                ${failedItems.length > 0 ? `
                    <button id="btn-retry-failed" class="w-full py-4 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl font-bold shadow-md active:scale-95 transition-all flex justify-center items-center gap-2">
                        <i data-lucide="refresh-cw" class="w-5 h-5"></i> Re-entrenar fallos ahora
                    </button>
                ` : `
                    <div class="p-4 text-sm text-emerald-700 bg-emerald-100 rounded-2xl mb-4 font-bold border border-emerald-200">
                        ¡Memoria fotográfica! 🧠 Cero fallos.
                    </div>
                `}
                <button id="btn-back-menu" class="w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold active:scale-95 transition-all">
                    Volver al Menú
                </button>
            </div>
        </div>
    `;
    lucide.createIcons();

    document.getElementById('btn-back-menu').addEventListener('click', renderMainMenu);

    const btnRetry = document.getElementById('btn-retry-failed');
    if (btnRetry) {
        btnRetry.addEventListener('click', () => {
            // Iniciar sesión de re-pesca solo con los fallos
            State.sessionQueue = [...failedItems];
            State.sessionInitialSize = State.sessionQueue.length;
            StorageManager.sessionErrors.clear(); // Limpiamos para el nuevo intento
            renderCardMode(); // Usamos tarjetas para el repaso rápido y directo
        });
    }
}

document.addEventListener('DOMContentLoaded', initApp);