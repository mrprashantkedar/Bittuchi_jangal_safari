/**
 * Vite Entry Point for "बिट्टूची जंगल सफारी" (Bittu chi Jangal Safari)
 * Imports CSS, bundled curriculum JSON, Supabase+IndexedDB DB module,
 * and initializes all game modules in deterministic order.
 */
import './styles/main.css';
import './js/curriculum-loader.js';
import './db/userDatabase.js';
import './js/storage.js';
import './js/audio.js';
import './js/speech.js';
import './js/svg-art.js';
import './js/bittu.js';
import './js/game.js';
