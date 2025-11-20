/**
 * Main application entry point.
 */
import { CanvasEngine } from './canvas.js';

document.addEventListener('DOMContentLoaded', () => {
    const canvasElement = document.getElementById('main-canvas');
    const engine = new CanvasEngine(canvasElement);

    // Initialize the engine
    engine.start();

    // Basic UI Bindings
    document.getElementById('btn-add-node').addEventListener('click', () => {
        engine.createNodeAtCenter();
    });

    // Save & Load
    document.getElementById('btn-save').addEventListener('click', () => {
        const json = engine.exportJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'graph.json';
        a.click();
        URL.revokeObjectURL(url);
    });

    const fileInput = document.getElementById('file-input');
    document.getElementById('btn-load').addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            engine.importJSON(evt.target.result);
        };
        reader.readAsText(file);
        fileInput.value = ''; // Reset
    });

    const groupBtn = document.createElement('button');
    groupBtn.id = 'btn-group';
    groupBtn.innerText = 'Group Selection';
    groupBtn.addEventListener('click', () => {
        engine.createGroupFromSelection();
    });
    document.getElementById('toolbar').appendChild(groupBtn);

    const stressBtn = document.createElement('button');
    stressBtn.innerText = 'Stress Test (10k)';
    stressBtn.addEventListener('click', () => {
        engine.stressTest();
    });
    document.getElementById('toolbar').appendChild(stressBtn);

    // Handle Window Resize
    window.addEventListener('resize', () => {
        engine.resize();
    });

    // Global Shortcuts
    window.addEventListener('keydown', (e) => {
        // Ctrl + G: Group
        if (e.ctrlKey && (e.key === 'g' || e.key === 'G')) {
            e.preventDefault();
            engine.createGroupFromSelection();
        }
        // Ctrl + C: Copy
        if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
             engine.copySelection();
        }
        // Ctrl + V: Paste
        if (e.ctrlKey && (e.key === 'v' || e.key === 'V')) {
             engine.paste();
        }
        // Ctrl + Z: Undo
        if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) {
             engine.undo();
        }
        // Delete / Backspace
        if (e.key === 'Delete' || e.key === 'Backspace') {
            // Don't delete if editing text (target is input)
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            engine.deleteSelection();
        }
    });
});
